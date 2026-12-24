<?php
declare(strict_types=1);

function contact_response(int $status, string $message): array { return [$status, $message]; }
/**
 * Documented frontend/server agreement (staging):
 * - Trim only this explicit set at both ends: U+0009–U+000D, U+0020, U+00A0, U+1680,
 *   U+2000–U+200A, U+2028, U+2029, U+202F, U+205F, U+3000, U+FEFF (the JS trim set).
 * - Length means Unicode code points after trimming, not UTF-16 units, bytes, or grapheme clusters.
 *   Combining marks and each ZWJ/emoji component therefore count separately.
 * - Invalid UTF-8 is rejected; there is deliberately no strlen()/byte-count fallback.
 */
function contact_trim_unicode(string $value): ?string {
    $ws = '\x{0009}-\x{000D}\x{0020}\x{00A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}';
    $trimmed = preg_replace('/^[' . $ws . ']+|[' . $ws . ']+$/u', '', $value);
    return is_string($trimmed) ? $trimmed : null;
}
function contact_codepoint_length(string $value): ?int {
    $count = preg_match_all('/./us', $value);
    return is_int($count) ? $count : null;
}
function contact_handle(string $method, array $server, array $data, #[\SensitiveParameter] ?array $config, callable $rateLimit, callable $send): array {
    if ($method !== 'POST') return contact_response(405, 'Please use the contact form.');
    $contentLength = $server['CONTENT_LENGTH'] ?? null;
    if (is_string($contentLength) && ctype_digit($contentLength) && (int)$contentLength > 32768) return contact_response(413, 'Please shorten your details and try again.');
    $contentType = strtolower(trim(explode(';', (string)($server['CONTENT_TYPE'] ?? ''))[0]));
    if (!in_array($contentType, ['multipart/form-data', 'application/x-www-form-urlencoded'], true)) return contact_response(415, 'Please use the contact form.');
    $origin = $server['HTTP_ORIGIN'] ?? ($server['HTTP_REFERER'] ?? '');
    $parts = parse_url($origin);
    if (!is_array($parts) || strtolower($parts['scheme'] ?? '') !== 'https' || strtolower($parts['host'] ?? '') !== 'clarimeld.com' || isset($parts['user']) || isset($parts['pass']) || (isset($parts['port']) && $parts['port'] !== 443)) return contact_response(403, 'Please submit the form from clarimeld.com.');
    if (!$rateLimit(contact_client_ip($server))) return contact_response(429, 'Too many requests. Please try again later or email info@clarimeld.com.');
    if (!empty($data['website'])) return contact_response(400, 'Unable to submit.');
    if (($data['consent'] ?? null) !== 'yes') return contact_response(400, 'Please tick the box so we can reply to you.');
    foreach (['name', 'email', 'company', 'role', 'team_size', 'interest', 'tools', 'message'] as $field) if (isset($data[$field]) && !is_string($data[$field])) return contact_response(400, 'Please check your details.');
    foreach (['name','email','company','role','team_size','interest','tools'] as $field) {
        if (isset($data[$field]) && is_string($data[$field]) && preg_match('/[\r\n\x00-\x1f\x7f]/', $data[$field])) return contact_response(400, 'Please check your details.');
    }
    if (isset($data['message']) && is_string($data['message']) && preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/', $data['message'])) return contact_response(400, 'Please check your details.');
    $values = [];
    foreach (['name'=>120, 'email'=>254, 'company'=>160, 'role'=>120, 'team_size'=>40, 'interest'=>60, 'tools'=>240, 'message'=>4000] as $field=>$limit) {
        $trimmed = contact_trim_unicode($data[$field] ?? '');
        if ($trimmed === null) return contact_response(400, 'Please check your details.');
        $values[$field] = $trimmed;
        if (strlen($values[$field]) > $limit) return contact_response(400, 'Please shorten your details and try again.');
    }
    // Legacy: 'Pilot' was removed from the form (Sensei's no-outreach hold); old cached pages may still send it, so it's accepted as a blank interest. Remove after 30 Dec 2026 (cleanup card).
    if ($values['interest'] === 'Pilot') $values['interest'] = '';
    $isWaitlist = str_contains($values['interest'], 'waitlist') || str_starts_with($values['interest'], 'Suite');
    if ($isWaitlist) { if ($values['name'] === '') $values['name'] = 'Waitlist sign-up'; if ($values['message'] === '') $values['message'] = 'Please add me to the waitlist.'; }
    // STAGING (legal v2, not deployed): interest always required; company required except waitlist short form.
    // Align with frontend: non-waitlist message >=10 Unicode code points after the documented trim; waitlist unchanged.
    $messageLength = contact_codepoint_length($values['message']);
    if ($messageLength === null) return contact_response(400, 'Please check your details.');
    if ($values['interest'] === '' || (!$isWaitlist && $values['company'] === '') || (!$isWaitlist && $messageLength < 10) || $values['name'] === '' || $values['message'] === '' || !filter_var($values['email'], FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n\x00-\x1f\x7f]/', $values['email']) || preg_match('/[\r\n\x00-\x1f\x7f]/', $values['name']) || !in_array($values['interest'], ['', 'Request a demo', 'Book a demo', 'PM OS pricing', 'PM OS (demos now open)', 'PM OS (available now)', 'Writer OS waitlist (coming soon)', 'Public OS waitlist (coming soon)', 'Suite (coming soon)', 'Connector waitlist (coming soon)', 'PM OS', 'Partnership', 'Other'], true) || !in_array($values['team_size'], ['', '1 PM', '2 PMs', '3–5 PMs', '6–10 PMs', '10+ PMs', 'No PMs yet / other team'], true) || contact_personal_email($values['email'])) return contact_response(400, 'Please check your name, email and message.');
    if (!$config || empty($config['password'])) return contact_response(503, 'The form is unavailable. Please email info@clarimeld.com directly.');
    try { if (!$send($config, $values)) throw new RuntimeException(); }
    catch (Throwable $e) { return contact_response(503, 'The form could not send. Please email info@clarimeld.com directly.'); }
    return contact_response(200, 'Thank you. Your message has been sent.');
}


/** Personal/free/disposable mailbox domains may not submit; company/workspace domains only. */
function contact_personal_email(string $email): bool {
    $domain = strtolower(substr(strrchr($email, '@') ?: '', 1));
    if ($domain === '') return true;
    $blocked = ['gmail.com','googlemail.com','yahoo.com','yahoo.in','ymail.com','outlook.com','hotmail.com','live.com','msn.com','icloud.com','me.com','mac.com','proton.me','protonmail.com','aol.com','zoho.com','rediffmail.com','gmx.com','yandex.com','mail.com','mailinator.com','guerrillamail.com','10minutemail.com','tempmail.com','temp-mail.org','yopmail.com','throwaway.email','sharklasers.com','getnada.com','dispostable.com','fakeinbox.com','trashmail.com','mintemail.com','mytemp.email','tempinbox.com','emailondeck.com','moakt.com','inboxkitten.com'];
    foreach ($blocked as $b) { if ($domain === $b || str_ends_with($domain, '.' . $b)) return true; }
    return (bool) preg_match('/(^|[.-])(tempmail|temp-mail|disposable|throwaway|mailinator|yopmail|guerrilla)/', $domain);
}

/**
 * SMTP app password: the CLARIMELD_SMTP_APP_PASSWORD environment variable first; only when that is
 * unset, empty or whitespace-only, the 'smtp_app_password' key of the out-of-webroot config file.
 * The chosen value is trimmed. Returns '' when neither is usable (the caller then answers 503).
 * The value is never logged or echoed.
 */
function contact_resolve_password(#[\SensitiveParameter] array $config, #[\SensitiveParameter] $envValue): string {
    foreach ([$envValue, $config['smtp_app_password'] ?? null] as $value) {
        if (is_string($value) && trim($value) !== '') return trim($value);
    }
    return '';
}

/** Sets $config['password'] from the resolver and drops the raw file key before the config is used. */
function contact_apply_password(#[\SensitiveParameter] array $config, #[\SensitiveParameter] $envValue): array {
    $config['password'] = contact_resolve_password($config, $envValue);
    unset($config['smtp_app_password']);
    return $config;
}

/** Home directory: HOME, or the effective user's home from posix when HOME is empty. */
function contact_home(): string {
    $home = getenv('HOME');
    if (is_string($home) && $home !== '') return $home;
    if (function_exists('posix_getpwuid') && function_exists('posix_geteuid')) {
        $entry = posix_getpwuid(posix_geteuid());
        if (is_array($entry) && is_string($entry['dir'] ?? null) && $entry['dir'] !== '') return $entry['dir'];
    }
    return '';
}

/** Response body for the handler message (JSON or a minimal HTML page). */
function contact_render_body(string $message, bool $json): string {
    if ($json) return (string) json_encode(['message' => $message]);
    return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contact Clarimeld</title><main><h1>Contact Clarimeld</h1><p>' . htmlspecialchars($message, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '</p><p><a href="/#contact">Back to contact</a></p></main></html>';
}

/**
 * Deletes the rate limiter's hashed-IP files older than $maxAge seconds, at most once per $interval
 * (tracked by the mtime of a marker file in the same folder). Only regular files named like the
 * limiter's own files (64 hex chars + .json) directly in $directory are touched; symlinks are never
 * followed or removed. Fails quietly and returns the number of files removed.
 */
function contact_rate_purge(string $directory, int $now, int $maxAge = 86400, int $interval = 86400): int {
    try {
        if ($directory === '' || is_link($directory) || !is_dir($directory) || !is_writable($directory)) return 0;
        $marker = $directory . '/.purge-marker';
        if (is_link($marker)) return 0;
        clearstatcache(true, $marker);
        $last = @filemtime($marker);
        if ($last !== false && $last > $now - $interval) return 0;
        if (!@touch($marker, $now)) return 0;
        $entries = @scandir($directory);
        if (!is_array($entries)) return 0;
        $removed = 0;
        foreach ($entries as $name) {
            if (!preg_match('/^[0-9a-f]{64}\.json$/D', $name)) continue;
            $path = $directory . '/' . $name;
            if (is_link($path) || !is_file($path)) continue;
            $mtime = @filemtime($path);
            if ($mtime !== false && $mtime < $now - $maxAge && @unlink($path)) $removed++;
        }
        return $removed;
    } catch (Throwable $e) {
        return 0;
    }
}

function contact_valid_smtp_config(#[\SensitiveParameter] array $config): bool {
    foreach (['host', 'port', 'encryption', 'username', 'password', 'from', 'to'] as $key) {
        if (empty($config[$key]) || !is_string($config[$key])) return false;
    }
    foreach (['username', 'from', 'to'] as $key) {
        if (preg_match('/[\r\n\x00-\x1f\x7f]/', $config[$key]) || !filter_var($config[$key], FILTER_VALIDATE_EMAIL)) return false;
    }
    return $config['host'] === 'smtp.gmail.com' && $config['port'] === '587' && $config['encryption'] === 'tls'
        && $config['username'] === 'info@clarimeld.com' && $config['from'] === 'info@clarimeld.com' && $config['to'] === 'info@clarimeld.com';
}

/** Hostinger hcdn sets X-Real-IP to the connecting visitor and overwrites any client-sent value;
 *  REMOTE_ADDR is the fallback. Never trust the first X-Forwarded-For entry (client-spoofable). */
function contact_client_ip(array $server): string {
    $real = trim((string)($server['HTTP_X_REAL_IP'] ?? ''));
    if (filter_var($real, FILTER_VALIDATE_IP)) return $real;
    return trim((string)($server['REMOTE_ADDR'] ?? ''));
}

function contact_rate_limit(string $ip, string $directory, string $secret = ''): bool {
    if (!filter_var($ip, FILTER_VALIDATE_IP) || !is_dir($directory) || !is_writable($directory)) return false;
    $key = $secret !== '' ? hash_hmac('sha256', $ip, $secret) : hash('sha256', $ip);
    $file = @fopen($directory . '/' . $key . '.json', 'c+');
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
