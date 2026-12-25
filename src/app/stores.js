const FINISH_SOURCE = '&referrer=' + encodeURIComponent('utm_source=baresudoku.com&utm_medium=web&utm_campaign=finish');

function storesFor(userAgent, touchPoints) {
  if (/Android/i.test(userAgent)) return ['android'];
  if (/iPhone|iPad|iPod/.test(userAgent)) return ['apple'];
  if (/Macintosh/.test(userAgent)) return [touchPoints > 1 ? 'apple' : 'mac'];
  return ['apple', 'android'];
}

function labelStores() {
  const shown = storesFor(navigator.userAgent, navigator.maxTouchPoints);
  const apple = $('store-apple');
  const android = $('store-android');
  $('store-note').textContent = L.stores.note;
  $('store-note').hidden = !L.stores.note;
  apple.hidden = !shown.includes('apple') && !shown.includes('mac');
  apple.href = L.stores.appleUrl + (shown.includes('mac') ? '?platform=mac' : '');
  android.hidden = !shown.includes('android');
  android.href = L.stores.androidUrl + FINISH_SOURCE;
  setLabel(apple, L.stores.apple);
  setLabel(android, L.stores.android);
}
