const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);

function beacon(ev) {
  try { return !navigator.webdriver && !!navigator.sendBeacon && navigator.sendBeacon('/api/e', JSON.stringify(ev)); } catch (e) { return false; }
}

function refHost(raw) {
  try {
    const host = new URL(raw).hostname.toLowerCase().replace(/^www\./, '');
    return host && host !== location.hostname.replace(/^www\./, '') && host.length <= 60 ? host : '';
  } catch (e) { return ''; }
}

function openEvent(lang) {
  let ref = '';
  try { ref = sessionStorage.getItem(KEY + '.ref') || ''; sessionStorage.removeItem(KEY + '.ref'); } catch (e) {}
  const ev = { e: 'open', l: lang, d: matchMedia('(pointer: coarse)').matches ? 'm' : 'd' };
  const r = refHost(ref || document.referrer);
  if (r) ev.r = r;
  else if (ref || document.referrer) ev.i = 1;
  const source = QUERY.get('utm_source');
  if (source) ev.u = source.toLowerCase().slice(0, 60);
  if (DAILY) ev.p = 'daily';
  const day = today();
  if (fetchStored(KEY + '.day') !== day) ev.v = 1;
  if (beacon(ev) && ev.v) store(KEY + '.day', day);
}
