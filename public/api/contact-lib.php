<?php
declare(strict_types=1);

function contact_response(int $status, string $message): array { return [$status, $message]; }
function contact_handle(string $method, array $server, array $data, ?array $config, callable $rateLimit, callable $send): array {
    if ($method !== 'POST') return contact_response(405, 'Please use the contact form.');
    $origin = $server['HTTP_ORIGIN'] ?? ($server['HTTP_REFERER'] ?? '');
    $parts = parse_url($origin);
    if (!is_array($parts) || strtolower($parts['scheme'] ?? '') !== 'https' || strtolower($parts['host'] ?? '') !== 'clarimeld.com' || isset($parts['user']) || isset($parts['pass']) || (isset($parts['port']) && $parts['port'] !== 443)) return contact_response(403, 'Please submit the form from clarimeld.com.');
    if (!empty($data['website'])) return contact_response(400, 'Unable to submit.');
    foreach (['name', 'email', 'company', 'role', 'interest', 'message'] as $field) if (isset($data[$field]) && !is_string($data[$field])) return contact_response(400, 'Please check your details.');
    $rawEmail = $data['email'] ?? '';
    $cleanEmail = str_replace(["\r", "\n"], '', $rawEmail);
    if ($cleanEmail !== $rawEmail) return contact_response(400, 'Please check your name, email and message.');
    $data['email'] = $cleanEmail;
    $values = [];
    foreach (['name'=>120, 'email'=>254, 'company'=>160, 'role'=>120, 'interest'=>20, 'message'=>5000] as $field=>$limit) {
        $values[$field] = trim($data[$field] ?? '');
        if (strlen($values[$field]) > $limit) return contact_response(400, 'Please shorten your details and try again.');
    }
    if ($values['name'] === '' || $values['message'] === '' || !filter_var($values['email'], FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n\x00-\x1f\x7f]/', $values['email']) || preg_match('/[\r\n\x00-\x1f\x7f]/', $values['name']) || !in_array($values['interest'], ['', 'Pilot', 'Partnership', 'Other'], true)) return contact_response(400, 'Please check your name, email and message.');
    if (!$config || empty($config['password'])) return contact_response(503, 'The form is unavailable. Please email info@clarimeld.com directly.');
    if (!$rateLimit($server['REMOTE_ADDR'] ?? '')) return contact_response(429, 'Too many requests. Please try again later or email info@clarimeld.com.');
    try { if (!$send($config, $values)) throw new RuntimeException(); }
    catch (Throwable $e) { return contact_response(503, 'The form could not send. Please email info@clarimeld.com directly.'); }
    return contact_response(200, 'Thank you. Your message has been sent.');
}

/**
 * SMTP app password: the CLARIMELD_SMTP_APP_PASSWORD environment variable first; only when that is
 * unset or empty, the 'smtp_app_password' key of the out-of-webroot config file. Returns '' when
 * neither is set (the caller then answers 503). The value is never logged or echoed.
 */
function contact_resolve_password(array $config, $envValue): string {
    if (is_string($envValue) && $envValue !== '') return $envValue;
    $fileValue = $config['smtp_app_password'] ?? null;
    return is_string($fileValue) && $fileValue !== '' ? $fileValue : '';
}

function contact_valid_smtp_config(array $config): bool {
    foreach (['host', 'port', 'encryption', 'username', 'password', 'from', 'to'] as $key) {
        if (empty($config[$key]) || !is_string($config[$key])) return false;
    }
    foreach (['username', 'from', 'to'] as $key) {
        if (preg_match('/[\r\n\x00-\x1f\x7f]/', $config[$key]) || !filter_var($config[$key], FILTER_VALIDATE_EMAIL)) return false;
    }
    return $config['host'] === 'smtp.gmail.com' && $config['port'] === '587' && $config['encryption'] === 'tls'
        && $config['username'] === 'info@clarimeld.com' && $config['from'] === 'info@clarimeld.com' && $config['to'] === 'info@clarimeld.com';
}

function contact_rate_limit(string $ip, string $directory): bool {
    if (!filter_var($ip, FILTER_VALIDATE_IP) || !is_dir($directory) || !is_writable($directory)) return false;
    $file = @fopen($directory . '/' . hash('sha256', $ip) . '.json', 'c+');
    if (!$file) return false;
    if (!flock($file, LOCK_EX)) { fclose($file); return false; }
    $raw = stream_get_contents($file);
    $times = json_decode($raw ?: '[]', true);
    if (!is_array($times)) { flock($file, LOCK_UN); fclose($file); return false; }
    $now = time();
    $times = array_values(array_filter($times, static fn($t) => is_int($t) && $t > $now - 3600 && $t <= $now));
    $allowed = count($times) < 5;
    if ($allowed) $times[] = $now;
    rewind($file); $ok = ftruncate($file, 0) && fwrite($file, json_encode($times)) !== false && fflush($file);
    flock($file, LOCK_UN); fclose($file);
    return $allowed && $ok;
}
