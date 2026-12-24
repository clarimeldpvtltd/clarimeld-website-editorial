/* Direct hash links on legal pages: late layout (banner/fonts) can shift the
   target under the sticky header after the browser's initial jump. Re-align
   once shortly after load, only if the visitor hasn't interacted yet. */
(function () {
  if (!location.hash) return;
  var id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
  var target = document.getElementById(id);
  if (!target || !target.closest('.terms-copy')) return;
  var interacted = false;
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) {
    addEventListener(ev, function () { interacted = true; }, { passive: true, once: true });
  });
  function align() {
    if (interacted) return;
    var top = target.getBoundingClientRect().top;
    if (top < 88 || top > innerHeight) {
      target.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
  }
  addEventListener('load', function () { setTimeout(align, 60); setTimeout(align, 450); });
})();
