<?php
declare(strict_types=1);
ini_set('display_errors', '0');
ini_set('log_errors', '0');
ini_set('expose_php', '0');
header_remove('X-Powered-By');
require __DIR__ . '/contact-lib.php';
$home = contact_home();
$rateDir = $home !== '' ? $home . '/clarimeld-config/contact-rate' : '';
if ($rateDir !== '') contact_rate_purge($rateDir, time());
$configPath = $home ? $home . '/clarimeld-config/contact-mail.php' : '';
$config = is_file($configPath) ? (static function ($path) { try { return require $path; } catch (Throwable $e) { return null; } })($configPath) : null;
$config = is_array($config) ? $config : null;
if ($config !== null) $config = contact_apply_password($config, getenv('CLARIMELD_SMTP_APP_PASSWORD'));
[$status, $message] = contact_handle($_SERVER['REQUEST_METHOD'] ?? '', $_SERVER, $_POST, $config,
    static function ($ip) use ($rateDir, $home) {
        if ($rateDir === '') return false;
        $secret = getenv('CLARIMELD_RATE_SECRET');
        if (!is_string($secret) || strlen($secret) < 32) {
            $secretFile = $home . '/clarimeld-config/.rate-secret';
            $secret = is_file($secretFile) ? trim((string)@file_get_contents($secretFile)) : '';
            if (strlen($secret) < 32) { $secret = bin2hex(random_bytes(32)); @file_put_contents($secretFile, $secret, LOCK_EX); @chmod($secretFile, 0600); }
        }
        return contact_rate_limit($ip, $rateDir, $secret);
    },
    static function ($config, $v) {
        if (!contact_valid_smtp_config($config)) return false;
        require_once __DIR__ . '/vendor/phpmailer/src/Exception.php';
        require_once __DIR__ . '/vendor/phpmailer/src/PHPMailer.php';
        require_once __DIR__ . '/vendor/phpmailer/src/SMTP.php';
        $mail = new PHPMailer\PHPMailer\PHPMailer(true);
        $mail->isSMTP(); $mail->Host = $config['host']; $mail->Port = 587; $mail->SMTPSecure = 'tls'; $mail->SMTPAuth = true;
        $mail->Username = $config['username']; $mail->Password = $config['password']; $mail->Timeout = 15;
        $mail->CharSet = 'UTF-8'; $mail->setFrom($config['from'], 'Clarimeld Website'); $mail->addAddress($config['to']); $mail->addReplyTo($v['email'], $v['name']);
        $mail->Subject = 'Clarimeld enquiry — ' . ($v['interest'] ?: 'Other') . ' — ' . $v['company'];
        $mail->Body = "Name: {$v['name']}\nWork email: {$v['email']}\nCompany: {$v['company']}\nRole: {$v['role']}\nTeam size: {$v['team_size']}\nInterest: {$v['interest']}\nTools/pain: {$v['tools']}\n\nMessage:\n{$v['message']}";
        return $mail->send();
    });
http_response_code($status);
if ($status === 405) header('Allow: POST');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
$wantsJson = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');
header($wantsJson ? 'Content-Type: application/json; charset=utf-8' : 'Content-Type: text/html; charset=utf-8');
echo contact_render_body($message, $wantsJson);
