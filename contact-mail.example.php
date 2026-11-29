<?php
// Copy outside public_html; supply optional overrides to the PHP worker, not to the browser.
return [
    'host' => getenv('CONTACT_SMTP_HOST') ?: 'smtp.gmail.com',
    'port' => getenv('CONTACT_SMTP_PORT') ?: '587',
    'encryption' => getenv('CONTACT_SMTP_ENCRYPTION') ?: 'tls',
    'username' => getenv('CONTACT_SMTP_USERNAME') ?: 'info@clarimeld.com',
    'from' => getenv('CONTACT_SMTP_FROM') ?: 'info@clarimeld.com',
    'to' => getenv('CONTACT_SMTP_TO') ?: 'info@clarimeld.com',
    // Used only when the CLARIMELD_SMTP_APP_PASSWORD environment variable is unset or empty.
    // Keep this file at ~/clarimeld-config/contact-mail.php with mode 600. Never commit a real value.
    'smtp_app_password' => '',
];
