<?php
declare(strict_types=1);
require __DIR__ . '/../public/api/contact-lib.php';
function expect($condition, $label) { if (!$condition) { fwrite(STDERR, "FAIL $label\n"); exit(1); } echo "PASS $label\n"; }
$server = ['HTTP_ORIGIN'=>'https://clarimeld.com', 'REMOTE_ADDR'=>'127.0.0.1'];
$input = ['name'=>'A User', 'email'=>'person@example.com', 'message'=>'Hello', 'interest'=>'Pilot'];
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
$smtp = ['host'=>'smtp.gmail.com', 'port'=>'587', 'encryption'=>'tls', 'username'=>'info@clarimeld.com', 'password'=>'test-placeholder', 'from'=>'info@clarimeld.com', 'to'=>'info@clarimeld.com'];
expect(contact_valid_smtp_config($smtp), 'SMTP mailbox configuration accepted');
foreach (['username', 'from', 'to'] as $key) expect(!contact_valid_smtp_config(array_replace($smtp, [$key=>'other@example.com'])), "wrong $key rejected");
expect(!contact_valid_smtp_config(array_replace($smtp, ['password'=>''])), 'empty SMTP password rejected');
$dir = sys_get_temp_dir() . '/contact-test-' . bin2hex(random_bytes(8)); mkdir($dir, 0700);
for ($i=0; $i<5; $i++) expect(contact_rate_limit('127.0.0.1', $dir), 'rate allows');
expect(!contact_rate_limit('127.0.0.1', $dir), 'rate rejects sixth');
expect(contact_handle('POST', $server, $input, $config, static fn($ip) => contact_rate_limit($ip, $dir), $send)[0] === 429, 'rate returns 429');
unlink($dir . '/' . hash('sha256', '127.0.0.1') . '.json'); rmdir($dir);
