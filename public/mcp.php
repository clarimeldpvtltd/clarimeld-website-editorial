<?php
declare(strict_types=1);

const SITE = 'https://clarimeld.com';
const MCP_VERSION = '2025-11-25';
const MCP_VERSIONS = [MCP_VERSION, '2025-03-26'];
const SERVER_INFO = ['name' => 'com.clarimeld/public', 'version' => '1.0.0'];
const MAX_REQUEST_BYTES = 16384;

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function jsonResponse(int $status, array $body): void
{
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($body, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);
    exit;
}

function rpcError(int $status, mixed $id, int $code, string $message): void
{
    jsonResponse($status, ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $message]]);
}

function reply(string|int $id, array $result): void
{
    jsonResponse(200, ['jsonrpc' => '2.0', 'id' => $id, 'result' => (object) $result]);
}

if (isset($_SERVER['HTTP_ORIGIN']) && $_SERVER['HTTP_ORIGIN'] !== SITE) {
    rpcError(403, null, -32600, 'Origin is not allowed');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    rpcError(405, null, -32600, 'Use POST for this endpoint');
}
if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0])) !== 'application/json') {
    rpcError(415, null, -32600, 'Use application/json');
}
$raw = file_get_contents('php://input', false, null, 0, MAX_REQUEST_BYTES + 1);
if ($raw === false || strlen($raw) > MAX_REQUEST_BYTES) {
    rpcError(413, null, -32600, 'Request is too large');
}
try {
    $request = json_decode($raw, false, 32, JSON_THROW_ON_ERROR);
} catch (JsonException) {
    rpcError(400, null, -32700, 'Invalid JSON');
}
if (!is_object($request)
    || ($request->jsonrpc ?? null) !== '2.0'
    || !is_string($request->method ?? null)
    || (property_exists($request, 'params') && !is_object($request->params))
    || (property_exists($request, 'id') && !is_int($request->id) && !is_string($request->id))) {
    rpcError(400, null, -32600, 'Invalid JSON-RPC request');
}

$id = $request->id ?? null;
$receivedVersion = $_SERVER['HTTP_MCP_PROTOCOL_VERSION'] ?? null;
if ($receivedVersion !== null && !in_array($receivedVersion, MCP_VERSIONS, true)) {
    rpcError(400, $id, -32600, 'Unsupported MCP protocol version');
}
$method = $request->method;
if ($id === null) {
    if (str_starts_with($method, 'notifications/')) {
        http_response_code(202);
        exit;
    }
    rpcError(400, null, -32600, 'Request ID is required');
}

if ($method === 'initialize') {
    $requestedVersion = $request->params->protocolVersion ?? null;
    if (!is_string($requestedVersion)
        || !is_object($request->params->capabilities ?? null)
        || !is_string($request->params->clientInfo->name ?? null)
        || !is_string($request->params->clientInfo->version ?? null)) {
        rpcError(200, $id, -32602, 'Invalid initialization parameters');
    }
    reply($id, [
        'protocolVersion' => in_array($requestedVersion, MCP_VERSIONS, true) ? $requestedVersion : MCP_VERSION,
        'capabilities' => ['resources' => new stdClass()],
        'serverInfo' => SERVER_INFO,
    ]);
}

$resources = [
    'clarimeld://products' => [
        'name' => 'Clarimeld products',
        'description' => 'PM OS in development and the Writer OS, Public OS, and Suite vision.',
        'text' => "PM OS is in development: " . SITE . "/pm-os.html\n"
            . "Writer OS (Vision): " . SITE . "/writer-os.html\n"
            . "Public OS (Vision): " . SITE . "/public-os.html\n"
            . "Suite (Vision): " . SITE . "/suite.html\n",
    ],
    'clarimeld://contact' => [
        'name' => 'Clarimeld contact',
        'description' => 'The public email address and contact form.',
        'text' => "info@clarimeld.com\n" . SITE . "/#contact\n",
    ],
    'clarimeld://docs' => [
        'name' => 'Clarimeld public information',
        'description' => 'Product plans and website policies.',
        'text' => "What's next (Vision): " . SITE . "/whats-next\n"
            . "Privacy Policy: " . SITE . "/privacy\n"
            . "Terms of Use: " . SITE . "/terms\n",
    ],
];

switch ($method) {
    case 'ping':
        reply($id, []);
    case 'resources/list':
        $entries = [];
        foreach ($resources as $uri => $resource) {
            $entries[] = [
                'uri' => $uri,
                'name' => $resource['name'],
                'description' => $resource['description'],
                'mimeType' => 'text/plain',
            ];
        }
        reply($id, ['resources' => $entries]);
    case 'resources/templates/list':
        reply($id, ['resourceTemplates' => []]);
    case 'resources/read':
        $uri = $request->params->uri ?? null;
        if (!is_string($uri)) {
            rpcError(200, $id, -32602, 'A resource URI is required');
        }
        if (!isset($resources[$uri])) {
            rpcError(200, $id, -32002, 'Resource not found');
        }
        reply($id, ['contents' => [['uri' => $uri, 'mimeType' => 'text/plain', 'text' => $resources[$uri]['text']]]]);
    default:
        rpcError(200, $id, -32601, 'Method not found');
}
