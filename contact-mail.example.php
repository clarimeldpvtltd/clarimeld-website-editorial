<?php
// Copy outside public_html; never commit credentials.
return [
    'host' => 'smtp.gmail.com',
    'port' => 587,
    'encryption' => 'tls',
    'username' => 'YOUR_WORKSPACE_USERNAME',
    'password' => '',
    'from' => 'contact@clarimeld.com',
    'to' => 'info@clarimeld.com',
];
