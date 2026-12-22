const LANGS = Array.from($('lang').options, o => o.value);

function matchLang(tag) {
  tag = String(tag || '').replace('_', '-');
  if (LANGS.includes(tag)) return tag;
  const lower = tag.toLowerCase();
  for (const code of LANGS) if (lower === code.toLowerCase() || lower.startsWith(code.toLowerCase() + '-')) return code;
  let base = lower.split('-')[0];
  if (base === 'zh') return /tw|hk|mo|hant/.test(lower) ? 'zh-Hant' : 'zh-Hans';
  if (base === 'no' || base === 'nn') base = 'nb';
  if (base === 'iw') base = 'he';
  if (base === 'in') base = 'id';
  if (base === 'fil') base = 'tl';
  for (const code of LANGS) if (code.split('-')[0].toLowerCase() === base) return code;
  return null;
}

function pickLang() {
  const saved = fetchStored(KEY + '.lang');
  if (saved && LANGS.includes(saved)) return saved;
  for (const tag of navigator.languages || [navigator.language]) {
    const code = matchLang(tag);
    if (code) return code;
  }
  return 'en';
}

function pathOf(code) {
  return code === 'en' ? '/' : '/' + code.toLowerCase() + '/';
}

function applyLang(code) {
  $('lang').value = code;
  renderLabels();
}

function switchLang(code) {
  store(KEY + '.lang', code);
  location.href = pathOf(code);
}

function bindLanguage() {
  $('lang').addEventListener('change', e => switchLang(e.target.value));
}
