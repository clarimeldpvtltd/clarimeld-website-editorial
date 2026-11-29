<?php
declare(strict_types=1);
ini_set('display_errors', '0');
ini_set('log_errors', '0');
require __DIR__ . '/contact-lib.php';
$home = getenv('HOME');
$configPath = $home ? $home . '/clarimeld-config/contact-mail.php' : '';
$config = is_file($configPath) ? (static function ($path) { try { return require $path; } catch (Throwable $e) { return null; } })($configPath) : null;
$config = is_array($config) ? $config : null;
[$status, $message] = contact_handle($_SERVER['REQUEST_METHOD'] ?? '', $_SERVER, $_POST, $config,
    static fn($ip) => $home && contact_rate_limit($ip, $home . '/clarimeld-config/contact-rate'),
    static function ($config, $v) {
        foreach (['host', 'port', 'encryption', 'username', 'password', 'from', 'to'] as $key) if (empty($config[$key])) return false;
        if ($config['host'] !== 'smtp.gmail.com' || (int)$config['port'] !== 587 || $config['encryption'] !== 'tls' || $config['from'] !== 'contact@clarimeld.com' || $config['to'] !== 'info@clarimeld.com') return false;
        require_once __DIR__ . '/vendor/phpmailer/src/Exception.php';
        require_once __DIR__ . '/vendor/phpmailer/src/PHPMailer.php';
        require_once __DIR__ . '/vendor/phpmailer/src/SMTP.php';
        $mail = new PHPMailer\PHPMailer\PHPMailer(true);
        $mail->isSMTP(); $mail->Host = $config['host']; $mail->Port = 587; $mail->SMTPSecure = 'tls'; $mail->SMTPAuth = true;
        $mail->Username = $config['username']; $mail->Password = $config['password']; $mail->Timeout = 15;
        $mail->CharSet = 'UTF-8'; $mail->setFrom($config['from'], 'Clarimeld Website'); $mail->addAddress($config['to']); $mail->addReplyTo($v['email'], $v['name']);
        $mail->Subject = 'Website contact';
        $mail->Body = "Name: {$v['name']}\nEmail: {$v['email']}\nCompany: {$v['company']}\nRole: {$v['role']}\nInterest: {$v['interest']}\n\nMessage:\n{$v['message']}";
        return $mail->send();
    });
http_response_code($status);
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
if (str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json')) {
    header('Content-Type: application/json; charset=utf-8'); echo json_encode(['message' => $message]);
} else {
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contact Clarimeld</title><main><h1>Contact Clarimeld</h1><p>' . htmlspecialchars($message, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '</p><p><a href="/#contact">Back to contact</a></p></main></html>';
}
