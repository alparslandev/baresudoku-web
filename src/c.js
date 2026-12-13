(function () {
  try {
    if (navigator.webdriver || !navigator.sendBeacon) return;
    var lang = document.documentElement.lang, parts = location.pathname.split('/').filter(Boolean), host = '';
    if (parts[0] === lang.toLowerCase()) parts.shift();
    var ev = { e: 'page', k: parts.join('/'), l: lang };
    try { host = new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) {}
    if (host === location.hostname.replace(/^www\./, '')) ev.i = 1;
    else if (host) ev.r = host.slice(0, 60);
    var source = new URLSearchParams(location.search).get('utm_source');
    if (source) ev.u = source.toLowerCase().slice(0, 60);
    navigator.sendBeacon('/api/e', JSON.stringify(ev));
  } catch (e) {}
})();
