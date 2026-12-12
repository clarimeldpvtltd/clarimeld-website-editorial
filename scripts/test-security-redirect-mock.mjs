import http from 'node:http';
import https from 'node:https';
import { EventEmitter } from 'node:events';

function get(url, options, callback) {
  const req = new EventEmitter();
  req.destroy = error => req.emit('error', error);
  queueMicrotask(() => {
    const res = new EventEmitter();
    res.resume = () => {};
    const www = url.hostname === 'www.clarimeld.com';
    res.statusCode = www || url.pathname === '/privacy.html' ? 301 : url.pathname.includes('missing-page') ? 404 : url.pathname === '/api/contact.php' ? 405 : 200;
    res.rawHeaders = [
      'x-frame-options', 'DENY', 'referrer-policy', 'strict-origin-when-cross-origin',
      'permissions-policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
      'x-content-type-options', 'nosniff', 'content-security-policy', "frame-ancestors 'none'; upgrade-insecure-requests",
      'strict-transport-security', 'max-age=31536000',
    ];
    if (www) res.rawHeaders.push('location', `https://clarimeld.com/${url.search}`);
    if (url.pathname === '/privacy.html') res.rawHeaders.push('location', process.env.TEST_LOCATION);
    callback(res);
    res.emit('end');
  });
  return req;
}
http.get = get;
https.get = get;
