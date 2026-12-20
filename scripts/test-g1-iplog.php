<?php
declare(strict_types=1);

if (($argv[1] ?? '') === '--run') {
    require $argv[2];
    $server = ['DOCUMENT_ROOT' => $argv[3], 'HTTP_ORIGIN' => 'https://clarimeld.com', 'REMOTE_ADDR' => '192.0.2.11', 'HTTP_X_FORWARDED_FOR' => '198.51.100.22, 203.0.113.33', 'HTTP_X_REAL_IP' => '203.0.113.44'];
    $input = ['name' => 'A User', 'email' => 'person@example.com', 'message' => 'Hello', 'consent' => 'yes'];
    $allow = static fn($ip) => true;
    $send = static fn($config, $values) => true;
    $cases = [
        ['GET', $server, $input, $allow],
        ['POST', array_replace($server, ['HTTP_ORIGIN' => 'https://invalid.test']), $input, $allow],
        ['POST', array_diff_key($server, ['HTTP_X_REAL_IP' => true]), [], $allow],
        ['POST', $server, $input, static fn($ip) => false],
        ['POST', $server, $input, $allow],
    ];
    $results = [];
    foreach ($cases as [$method, $s, $data, $rate]) {
        [$status, $message] = contact_handle($method, $s, $data, ['password' => 'placeholder'], $rate, $send);
        $results[] = [$status, contact_render_body($message, true), contact_render_body($message, false)];
    }
    echo json_encode($results, JSON_THROW_ON_ERROR);
    exit;
}

function check(bool $condition, string $message): void {
    if (!$condition) { fwrite(STDERR, "FAIL $message\n"); exit(1); }
    echo "PASS $message\n";
}
function runCases(string $library, string $webroot): string {
    $proc = proc_open([PHP_BINARY, __FILE__, '--run', $library, $webroot], [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes);
    if (!is_resource($proc)) throw new RuntimeException('cannot start PHP');
    $out = stream_get_contents($pipes[1]); $err = stream_get_contents($pipes[2]);
    fclose($pipes[1]); fclose($pipes[2]);
    check(proc_close($proc) === 0 && $err === '', 'request cases execute without errors');
    return $out;
}
$baseline = $argv[1] ?? '';
check(is_file($baseline), 'baseline library supplied');
$candidate = realpath(__DIR__ . '/../public/api/contact-lib.php');
$temp = sys_get_temp_dir() . '/g1-iplog-' . bin2hex(random_bytes(8));
mkdir($temp, 0700); mkdir($temp . '/clarimeld-config', 0700); mkdir($temp . '/webroot', 0700);
putenv('HOME=' . $temp);
$expected = runCases($baseline, $temp . '/webroot');
$actual = runCases($candidate, $temp . '/webroot');
check($actual === $expected, 'status and response bytes match baseline with logging');
$results = json_decode($actual, true, 512, JSON_THROW_ON_ERROR);
check(array_column($results, 0) === [405, 403, 400, 429, 200], 'all requested status paths exercised');
foreach (['192.0.2.11', '198.51.100.22', '203.0.113.33', '203.0.113.44'] as $ip) check(!str_contains($actual, $ip), 'IP absent from responses');
$log = $temp . '/clarimeld-config/g1-iplog.txt';
$lines = file($log, FILE_IGNORE_NEW_LINES);
check(count($lines) === 4, 'one line per POST including rejected requests; GET excluded');
foreach ($lines as $i => $line) {
    [$timestamp, $json] = explode(' ', $line, 2);
    check((bool) preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+00:00$/D', $timestamp), 'UTC ISO timestamp');
    check(json_decode($json, true, 512, JSON_THROW_ON_ERROR) === ['192.0.2.11', '198.51.100.22, 203.0.113.33', $i === 1 ? null : '203.0.113.44'], 'IP fields ordered and missing value null');
}
check((fileperms($log) & 0777) === 0600, 'new log mode 0600');
unlink($log);
check(runCases($candidate, $temp) === $expected && !file_exists($log), 'webroot containment prevents logging without changing responses');
chmod($temp . '/clarimeld-config', 0500);
check(!is_writable($temp . '/clarimeld-config'), 'failure directory is unwritable');
$failed = runCases($candidate, $temp . '/webroot');
check($failed === $expected && !file_exists($log), 'write failure leaves status and response bytes unchanged');
chmod($temp . '/clarimeld-config', 0700); rmdir($temp . '/clarimeld-config'); rmdir($temp . '/webroot'); rmdir($temp);
