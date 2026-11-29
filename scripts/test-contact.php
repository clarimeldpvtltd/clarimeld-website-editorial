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
$capturedReplyTo = null;
$capture = static function ($c, $v) use (&$capturedReplyTo) { $capturedReplyTo = $v['email']; return true; };
expect(contact_handle('POST', $server, array_replace($input, ['email'=>'  person@example.com  ']), $config, $allow, $capture)[0] === 200 && $capturedReplyTo === 'person@example.com', 'validated Reply-To passed to transport');
$capturedReplyTo = null;
expect(contact_handle('POST', $server, array_replace($input, ['email'=>"person@example.com\r\nBcc:attacker@example.com"]), $config, $allow, $capture)[0] === 400 && $capturedReplyTo === null, 'Reply-To injection refused before transport');
expect(contact_handle('POST', $server, array_replace($input, ['email'=>"person@example.com\r\n"]), $config, $allow, $capture)[0] === 400 && $capturedReplyTo === null, 'trailing CRLF refused before transport');
$smtp = require __DIR__ . '/../contact-mail.example.php';
expect($smtp['username'] === 'superadmin@clarimeld.com' && $smtp['from'] === 'superadmin@clarimeld.com' && $smtp['to'] === 'info@clarimeld.com', 'SMTP address defaults');
putenv('CONTACT_SMTP_USERNAME=sender@example.com');
putenv('CONTACT_SMTP_FROM=sender@example.com');
putenv('CONTACT_SMTP_TO=recipient@example.com');
$override = require __DIR__ . '/../contact-mail.example.php';
expect($override['username'] === 'sender@example.com' && $override['from'] === 'sender@example.com' && $override['to'] === 'recipient@example.com', 'SMTP address environment overrides');
putenv('CONTACT_SMTP_USERNAME'); putenv('CONTACT_SMTP_FROM'); putenv('CONTACT_SMTP_TO');
$smtp['password'] = 'test-placeholder';
expect(contact_valid_smtp_config($smtp), 'SMTP default configuration accepted');
foreach (['username', 'from', 'to'] as $key) {
    expect(contact_valid_smtp_config(array_replace($smtp, [$key=>'other@example.com'])), "configurable $key accepted");
    expect(!contact_valid_smtp_config(array_replace($smtp, [$key=>"other@example.com\r\nBcc:attacker@example.com"])), "invalid $key rejected");
}
expect(!contact_valid_smtp_config(array_replace($smtp, ['password'=>''])), 'empty SMTP password rejected');
$dir = sys_get_temp_dir() . '/contact-test-' . bin2hex(random_bytes(8)); mkdir($dir, 0700);
for ($i=0; $i<5; $i++) expect(contact_rate_limit('127.0.0.1', $dir), 'rate allows');
expect(!contact_rate_limit('127.0.0.1', $dir), 'rate rejects sixth');
expect(contact_handle('POST', $server, $input, $config, static fn($ip) => contact_rate_limit($ip, $dir), $send)[0] === 429, 'rate returns 429');
unlink($dir . '/' . hash('sha256', '127.0.0.1') . '.json'); rmdir($dir);
