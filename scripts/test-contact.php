<?php
declare(strict_types=1);
require __DIR__ . '/../public/api/contact-lib.php';
function expect($condition, $label) { if (!$condition) { fwrite(STDERR, "FAIL $label\n"); exit(1); } echo "PASS $label\n"; }
$server = ['HTTP_ORIGIN'=>'https://clarimeld.com', 'REMOTE_ADDR'=>'127.0.0.1'];
$input = ['name'=>'A User', 'email'=>'person@example.com', 'message'=>'Hello', 'interest'=>'Pilot', 'consent'=>'yes'];
$config = ['password'=>'placeholder'];
$allow = static fn($ip) => true; $send = static fn($c, $v) => true;
expect(contact_handle('GET', $server, $input, $config, $allow, $send)[0] === 405, 'non-POST');
expect(contact_handle('POST', $server, $input + ['website'=>'spam'], $config, $allow, $send)[0] === 400, 'honeypot');
expect(contact_handle('POST', $server, array_replace($input, ['email'=>"a@example.com\r\nBcc:x@example.com"]), $config, $allow, $send)[0] === 400, 'header injection');
expect(contact_handle('POST', $server, array_replace($input, ['email'=>'bad']), $config, $allow, $send)[0] === 400, 'bad email');
expect(contact_handle('POST', $server, $input, null, $allow, $send)[0] === 503, 'missing config');
expect(contact_handle('POST', $server, $input, $config, $allow, static function () { throw new RuntimeException('secret'); })[0] === 503, 'SMTP failure');
expect(contact_handle('POST', ['HTTP_ORIGIN'=>'https://evil.test'], $input, $config, $allow, $send)[0] === 403, 'origin');
expect(contact_handle('POST', $server, $input, $config, $allow, $send)[0] === 200, 'valid submission');
foreach (['PM OS'=>'PM OS', 'Pilot'=>'', 'Partnership'=>'Partnership', 'Other'=>'Other', ''=>''] as $submitted=>$expected) {
    $received = null;
    $result = contact_handle('POST', $server, array_replace($input, ['interest'=>$submitted]), $config, $allow, static function ($c, $v) use (&$received) { $received = $v['interest']; return true; });
    expect($result[0] === 200 && $received === $expected, "interest: $submitted reaches send as $expected");
}
$withoutConsent = $input; unset($withoutConsent['consent']);
expect(contact_handle('POST', $server, $withoutConsent, $config, $allow, $send) === [400, 'Please tick the box so we can reply to you.'], 'consent required');
foreach (['', 'no', ['yes']] as $consent) expect(contact_handle('POST', $server, array_replace($input, ['consent'=>$consent]), $config, $allow, $send)[0] === 400, 'invalid consent rejected');
$sentValues = null;
expect(contact_handle('POST', $server, array_replace($input, ['role'=>'Product Lead']), $config, $allow, static function ($c, $v) use (&$sentValues) { $sentValues = $v; return true; })[0] === 200 && ($sentValues['role'] ?? null) === 'Product Lead', 'role captured');
expect(contact_handle('POST', $server, array_replace($input, ['role'=>['ignored']]), $config, $allow, $send)[0] === 400, 'non-string role rejected');
foreach (['person@gmail.com', 'person@yahoo.com', 'person@outlook.com', 'person@mailinator.com', 'person@sub.gmail.com'] as $personal) {
    $calledPersonal = false;
    $personalResult = contact_handle('POST', $server, array_replace($input, ['email'=>$personal]), $config, $allow, static function () use (&$calledPersonal) { $calledPersonal = true; return true; });
    expect($personalResult[0] === 400 && !$calledPersonal, "personal/disposable email blocked: $personal");
}
$called = false;
$result = contact_handle('POST', $server, array_replace($input, ['interest'=>'Foo']), $config, $allow, static function () use (&$called) { $called = true; return true; });
expect($result[0] === 400 && !$called, 'unknown interest rejected before send');

$capturedReplyTo = null;
$capture = static function ($c, $v) use (&$capturedReplyTo) { $capturedReplyTo = $v['email']; return true; };
expect(contact_handle('POST', $server, array_replace($input, ['email'=>'  person@example.com  ']), $config, $allow, $capture)[0] === 200 && $capturedReplyTo === 'person@example.com', 'validated Reply-To passed to transport');
$capturedReplyTo = null;
expect(contact_handle('POST', $server, array_replace($input, ['email'=>"person@example.com\r\nBcc:attacker@example.com"]), $config, $allow, $capture)[0] === 400 && $capturedReplyTo === null, 'Reply-To injection refused before transport');
expect(contact_handle('POST', $server, array_replace($input, ['email'=>"person@example.com\r\n"]), $config, $allow, $capture)[0] === 400 && $capturedReplyTo === null, 'trailing CRLF refused before transport');
$smtp = require __DIR__ . '/../contact-mail.example.php';
expect($smtp['username'] === 'info@clarimeld.com' && $smtp['from'] === 'info@clarimeld.com' && $smtp['to'] === 'info@clarimeld.com', 'SMTP address defaults');
putenv('CONTACT_SMTP_USERNAME=sender@example.com');
putenv('CONTACT_SMTP_FROM=sender@example.com');
putenv('CONTACT_SMTP_TO=recipient@example.com');
$override = require __DIR__ . '/../contact-mail.example.php';
expect($override['username'] === 'sender@example.com' && $override['from'] === 'sender@example.com' && $override['to'] === 'recipient@example.com', 'SMTP address environment overrides');
putenv('CONTACT_SMTP_USERNAME'); putenv('CONTACT_SMTP_FROM'); putenv('CONTACT_SMTP_TO');
$smtp['password'] = 'test-placeholder';
expect(contact_valid_smtp_config($smtp), 'SMTP default configuration accepted');
foreach (['username', 'from', 'to'] as $key) {
    expect(!contact_valid_smtp_config(array_replace($smtp, [$key=>'other@example.com'])), "unexpected $key rejected");
    expect(!contact_valid_smtp_config(array_replace($smtp, [$key=>"other@example.com\r\nBcc:attacker@example.com"])), "invalid $key rejected");
}
expect(!contact_valid_smtp_config(array_replace($smtp, ['password'=>''])), 'empty SMTP password rejected');
// Password source: env first, config fallback; empty/whitespace counts as unset; value trimmed.
expect(contact_resolve_password(['smtp_app_password'=>'file-placeholder'], 'env-placeholder') === 'env-placeholder', 'password: environment variable wins');
expect(contact_resolve_password([], 'env-placeholder') === 'env-placeholder', 'password: environment variable only');
expect(contact_resolve_password(['smtp_app_password'=>'file-placeholder'], false) === 'file-placeholder', 'password: config fallback when env unset');
expect(contact_resolve_password(['smtp_app_password'=>'file-placeholder'], '') === 'file-placeholder', 'password: config fallback when env empty');
expect(contact_resolve_password(['smtp_app_password'=>'file-placeholder'], '   ') === 'file-placeholder', 'password: config wins over whitespace-only env');
expect(contact_resolve_password(['smtp_app_password'=>'file-placeholder'], "\n") === 'file-placeholder', 'password: config wins over newline-only env');
expect(contact_resolve_password([], " env-placeholder\n") === 'env-placeholder', 'password: env value trimmed');
expect(contact_resolve_password(['smtp_app_password'=>" file-placeholder\r\n"], false) === 'file-placeholder', 'password: config value trimmed');
expect(contact_resolve_password([], false) === '' && contact_resolve_password(['smtp_app_password'=>''], '') === '', 'password: neither source gives empty');
expect(contact_resolve_password(['smtp_app_password'=>"  \t\n"], false) === '', 'password: whitespace-only config is unset');
expect(contact_resolve_password(['smtp_app_password'=>['x']], false) === '', 'password: non-string config value ignored');
$applied = contact_apply_password(['smtp_app_password'=>'file-placeholder', 'host'=>'smtp.gmail.com'], false);
expect($applied['password'] === 'file-placeholder' && !array_key_exists('smtp_app_password', $applied), 'password: raw config key removed after resolving');
$example = require __DIR__ . '/../contact-mail.example.php';
expect(array_key_exists('smtp_app_password', $example) && $example['smtp_app_password'] === '', 'example config has an empty password placeholder');

// Handler cases: assert the source used and that no placeholder reaches the message, JSON or HTML.
$placeholders = ['env-placeholder', 'file-placeholder'];
$noLeak = static function (string $message) use ($placeholders): bool {
    foreach ([$message, contact_render_body($message, true), contact_render_body($message, false)] as $out)
        foreach ($placeholders as $p) if (str_contains($out, $p)) return false;
    return true;
};
$cases = [
    ['label'=>'config only', 'env'=>false, 'file'=>'file-placeholder', 'status'=>200, 'used'=>'file-placeholder'],
    ['label'=>'env only', 'env'=>'env-placeholder', 'file'=>null, 'status'=>200, 'used'=>'env-placeholder'],
    ['label'=>'env and config (env wins)', 'env'=>'env-placeholder', 'file'=>'file-placeholder', 'status'=>200, 'used'=>'env-placeholder'],
    ['label'=>'whitespace env, config', 'env'=>'   ', 'file'=>'file-placeholder', 'status'=>200, 'used'=>'file-placeholder'],
    ['label'=>'newline env, config', 'env'=>"\n", 'file'=>'file-placeholder', 'status'=>200, 'used'=>'file-placeholder'],
    ['label'=>'whitespace config only', 'env'=>false, 'file'=>'   ', 'status'=>503, 'used'=>null],
    ['label'=>'neither', 'env'=>false, 'file'=>null, 'status'=>503, 'used'=>null],
];
foreach ($cases as $case) {
    $c = $example; if ($case['file'] !== null) $c['smtp_app_password'] = $case['file'];
    $c = contact_apply_password($c, $case['env']);
    $seen = null;
    $result = contact_handle('POST', $server, $input, $c, $allow, static function ($cfg, $v) use (&$seen) { $seen = $cfg['password']; return true; });
    $ok = $result[0] === $case['status'] && $seen === $case['used'] && $noLeak($result[1]);
    if ($case['status'] === 503) $ok = $ok && str_contains($result[1], 'unavailable') && str_contains($result[1], 'info@clarimeld.com');
    else $ok = $ok && contact_valid_smtp_config($c);
    expect($ok, "handler: {$case['label']} (status, source, no leak)");
    // Could-not-send path: the transport throws an exception carrying the password.
    if ($case['status'] === 200) {
        $thrown = contact_handle('POST', $server, $input, $c, $allow, static function ($cfg, $v) { throw new RuntimeException('SMTP auth failed for ' . $cfg['password'] . ' / env-placeholder / file-placeholder'); });
        expect($thrown[0] === 503 && str_contains($thrown[1], 'could not send') && $noLeak($thrown[1]), "handler: {$case['label']} send exception does not leak");
    }
}

// Rate-limit file purge: only old limiter files, at most once per interval, no symlinks.
$pdir = sys_get_temp_dir() . '/contact-purge-' . bin2hex(random_bytes(8)); mkdir($pdir, 0700);
$outside = sys_get_temp_dir() . '/contact-purge-outside-' . bin2hex(random_bytes(8)); mkdir($outside, 0700);
$now = time();
$old = $pdir . '/' . hash('sha256', '192.0.2.1') . '.json'; file_put_contents($old, '[]'); touch($old, $now - 90000);
$fresh = $pdir . '/' . hash('sha256', '192.0.2.2') . '.json'; file_put_contents($fresh, '[]'); touch($fresh, $now - 3600);
$other = $pdir . '/notes.txt'; file_put_contents($other, 'x'); touch($other, $now - 900000);
$target = $outside . '/' . hash('sha256', '192.0.2.3') . '.json'; file_put_contents($target, '[]'); touch($target, $now - 900000);
$link = $pdir . '/' . hash('sha256', '192.0.2.4') . '.json'; symlink($target, $link);
expect(contact_rate_purge($pdir, $now) === 1 && !file_exists($old), 'purge: removes limiter file older than 24 h');
expect(file_exists($fresh), 'purge: keeps limiter file younger than 24 h');
expect(file_exists($other), 'purge: ignores files not named like limiter files');
expect(is_link($link) && file_exists($target), 'purge: never follows or removes symlinks');
expect(is_file($pdir . '/.purge-marker') && filemtime($pdir . '/.purge-marker') === $now, 'purge: marker mtime records the run');
touch($fresh, $now - 90000);
expect(contact_rate_purge($pdir, $now + 3600) === 0 && file_exists($fresh), 'purge: runs at most once per day');
expect(contact_rate_purge($pdir, $now + 86401) === 1 && !file_exists($fresh), 'purge: runs again after a day');
expect(contact_rate_purge($pdir . '/missing', $now) === 0 && contact_rate_purge('', $now) === 0, 'purge: missing or empty directory fails quietly');
$dirLink = sys_get_temp_dir() . '/contact-purge-link-' . bin2hex(random_bytes(8)); symlink($outside, $dirLink);
expect(contact_rate_purge($dirLink, $now) === 0 && file_exists($target), 'purge: refuses a symlinked directory');
unlink($dirLink); unlink($link); unlink($target); unlink($other); unlink($pdir . '/.purge-marker'); rmdir($pdir); rmdir($outside);

// HOME fallback: posix home when HOME is empty.
$savedHome = getenv('HOME');
putenv('HOME=');
$posixHome = function_exists('posix_getpwuid') ? (posix_getpwuid(posix_geteuid())['dir'] ?? '') : '';
expect(contact_home() === $posixHome, 'home: posix fallback when HOME is empty');
putenv('HOME=/tmp/contact-home-test');
expect(contact_home() === '/tmp/contact-home-test', 'home: HOME used when set');
if ($savedHome === false) putenv('HOME'); else putenv('HOME=' . $savedHome);

$dir = sys_get_temp_dir() . '/contact-test-' . bin2hex(random_bytes(8)); mkdir($dir, 0700);
for ($i=0; $i<5; $i++) expect(contact_rate_limit('127.0.0.1', $dir), 'rate allows');
expect(!contact_rate_limit('127.0.0.1', $dir), 'rate rejects sixth');
expect(contact_handle('POST', $server, $input, $config, static fn($ip) => contact_rate_limit($ip, $dir), $send)[0] === 429, 'rate returns 429');
unlink($dir . '/' . hash('sha256', '127.0.0.1') . '.json'); rmdir($dir);
