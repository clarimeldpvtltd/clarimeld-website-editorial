<?php
// Field-guide downloads. Lives outside /api/ because the host blocks
// direct web access to /api/*.php except the contact handler.
// Exact authored bytes are stored base64 (UTF-8-only deploy pipeline)
// and decoded here; filenames/MIME match the authored files.
$f = basename($_GET['f'] ?? '');
$types = [
  'pdf'  => 'application/pdf',
  'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'md'   => 'text/markdown; charset=utf-8',
  'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
$ext = strtolower(pathinfo($f, PATHINFO_EXTENSION));
$path = __DIR__ . '/files/' . $f . '.b64';
if (!preg_match('/^0[1-9]-[a-z0-9-]+\.(pdf|docx|md|xlsx)$/', $f) || !isset($types[$ext]) || !is_file($path)) {
  http_response_code(404);
  exit;
}
$data = base64_decode(file_get_contents($path), true);
if ($data === false) { http_response_code(500); exit; }
header('Content-Type: ' . $types[$ext]);
header('Content-Disposition: attachment; filename="' . $f . '"');
header('Content-Length: ' . strlen($data));
header('X-Content-Type-Options: nosniff');
header('Cache-Control: public, max-age=86400');
echo $data;
