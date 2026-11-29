<?php
// Copy outside public_html; supply optional overrides to the PHP worker, not to the browser.
return [
    'host' => getenv('CONTACT_SMTP_HOST') ?: 'smtp.gmail.com',
    'port' => getenv('CONTACT_SMTP_PORT') ?: '587',
    'encryption' => getenv('CONTACT_SMTP_ENCRYPTION') ?: 'tls',
    'username' => getenv('CONTACT_SMTP_USERNAME') ?: 'superadmin@clarimeld.com',
    'from' => getenv('CONTACT_SMTP_FROM') ?: 'superadmin@clarimeld.com',
    'to' => getenv('CONTACT_SMTP_TO') ?: 'info@clarimeld.com',
];
