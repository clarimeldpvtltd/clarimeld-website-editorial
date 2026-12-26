<?php
declare(strict_types=1);
/* Field-guide downloads and online readers. Lives outside /api/
   because the host blocks direct web access to /api/*.php except
   the contact handler.

   Production .b64 pipeline restored: exact authored bytes are
   stored base64 in files/<name>.b64 (UTF-8-only deploy pipeline)
   and decoded here; filenames/MIME match the authored files.
   Downloads (pdf/docx/md/xlsx) are attachments with exact bytes.

   HTML readers (the eight guides + kit index) are served inline
   as a styled reader view derived deterministically from the
   exact original: the embedded <style> (blocked by the site CSP
   style-src 'self'; no unsafe-inline) is replaced by a link to
   the extracted fingerprinted external stylesheet, and the
   relative logo src is rewritten to the explicit root-relative
   /assets/guides/clarimeld-symbol.png route. Reader text/content
   is otherwise byte-identical to the original. The exact
   original HTML bytes remain downloadable unchanged via
   ?download=1 (attachment). */
$f = basename($_GET['f'] ?? '');
$types = [
  'pdf'  => 'application/pdf',
  'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'md'   => 'text/markdown; charset=utf-8',
  'html' => 'text/html; charset=utf-8',
  'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
$ext = strtolower(pathinfo($f, PATHINFO_EXTENSION));
$path = __DIR__ . '/files/' . $f . '.b64';
if (!preg_match('/^(0[1-9]-[a-z0-9-]+\.(pdf|docx|md|html|xlsx)|index\.html)$/', $f)
    || !isset($types[$ext]) || !is_file($path)) {
  http_response_code(404);
  exit;
}
$data = base64_decode(file_get_contents($path), true);
if ($data === false) { http_response_code(500); exit; }

if ($ext === 'html' && ($_GET['download'] ?? '') !== '1') {
  /* Styled reader view: plumbing-only transform of exact bytes. */
  $cssPattern = ($f === 'index.html') ? 'reader-index.*.css' : 'reader.*.css';
  $cssFiles = glob(__DIR__ . '/../assets/' . $cssPattern) ?: [];
  /* reader.*.css also matches reader-index.*.css; exclude it. */
  $cssFiles = array_values(array_filter($cssFiles, function ($p) use ($f) {
    return $f === 'index.html' || strpos(basename($p), 'reader-index.') !== 0;
  }));
  if (count($cssFiles) !== 1) { http_response_code(500); exit; }
  $cssHref = '/assets/' . basename($cssFiles[0]);
  $html = preg_replace(
    '#<style>.*?</style>#s',
    '<link rel="stylesheet" href="' . $cssHref . '">',
    $data, 1);
  $html = str_replace(
    'style="text-align: right;"', 'class="reader-align-right"', $html);
  $html = str_replace(
    'src="clarimeld-symbol.png"',
    'src="/assets/guides/clarimeld-symbol.png"',
    $html);
  header('Content-Type: text/html; charset=utf-8');
  header('Content-Disposition: inline');
  header('Content-Length: ' . strlen($html));
  header('X-Content-Type-Options: nosniff');
  header('Cache-Control: public, max-age=86400');
  echo $html;
  exit;
}

header('Content-Type: ' . $types[$ext]);
header('Content-Disposition: attachment; filename="' . $f . '"');
header('Content-Length: ' . strlen($data));
header('X-Content-Type-Options: nosniff');
header('Cache-Control: public, max-age=86400');
echo $data;
