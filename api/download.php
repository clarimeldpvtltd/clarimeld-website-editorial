<?php
$f=basename($_GET['f']??'');$path=__DIR__.'/../resources/files/'.$f.'.b64';
if(!preg_match('/^[A-Za-z0-9._-]+$/',$f)||!is_file($path)){http_response_code(404);exit;}
$types=['pdf'=>'application/pdf','docx'=>'application/vnd.openxmlformats-officedocument.wordprocessingml.document','md'=>'text/markdown','html'=>'text/html','xlsx'=>'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','png'=>'image/png'];
$ext=strtolower(pathinfo($f,PATHINFO_EXTENSION));$data=base64_decode(file_get_contents($path),true);
header('Content-Type: '.($types[$ext]??'application/octet-stream'));header('Content-Disposition: attachment; filename="'.$f.'"');header('Content-Length: '.strlen($data));header('X-Content-Type-Options: nosniff');echo $data;
