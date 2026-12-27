(function () {
  var p = new URLSearchParams(window.location.search);
  if (p.get('hosted') !== '1' && p.get('flutter') !== '1' && !window._flutterNative) {
    window.location.replace('/tg/slot/');
  }
})();
document.getElementById('ae-btn').addEventListener('click', function () {
  window.history.back();
  window.parent.postMessage({ type: 'NAV_BACK' }, location.origin);
});
