<?php
// Copy outside public_html; supply these variables to the PHP worker, not to the browser.
return [
    'host' => getenv('CONTACT_SMTP_HOST'),
    'port' => getenv('CONTACT_SMTP_PORT'),
    'encryption' => getenv('CONTACT_SMTP_ENCRYPTION'),
    'username' => getenv('CONTACT_SMTP_USERNAME'),
    'password' => getenv('CONTACT_SMTP_PASSWORD'),
    'from' => getenv('CONTACT_SMTP_FROM'),
    'to' => getenv('CONTACT_SMTP_TO'),
];
