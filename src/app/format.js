const ratingFormat = formatter(Intl.NumberFormat, document.documentElement.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const countFormat = formatter(Intl.NumberFormat, document.documentElement.lang, {});
const dateFormat = formatter(Intl.DateTimeFormat, document.documentElement.lang, { dateStyle: 'long' });
const monthFormat = formatter(Intl.DateTimeFormat, document.documentElement.lang, { month: 'long', year: 'numeric' });
const weekdayFormat = formatter(Intl.DateTimeFormat, document.documentElement.lang, { weekday: 'short' });

function formatter(Kind, lang, options) {
  try { return new Kind(lang, options); } catch (e) { return new Kind('en', options); }
}

function dateKey(d) {
  const pad = n => (n < 10 ? '0' : '') + n;
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function parseDate(text) {
  return new Date(+text.slice(0, 4), +text.slice(5, 7) - 1, +text.slice(8, 10));
}

function localDate() {
  return dateKey(new Date());
}

function dayShift(date, days) {
  const d = parseDate(date);
  return dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
}

function isoWeek(date) {
  const thursday = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + 3 - (date.getDay() + 6) % 7));
  const week = Math.floor((thursday - Date.UTC(thursday.getUTCFullYear(), 0, 1)) / 864e5 / 7) + 1;
  return thursday.getUTCFullYear() + '-W' + (week < 10 ? '0' : '') + week;
}

function weekStart(id) {
  const year = +id.slice(0, 4);
  const jan4 = new Date(year, 0, 4);
  return new Date(year, 0, 4 - (jan4.getDay() + 6) % 7 + (+id.slice(6) - 1) * 7);
}

function clock(ms) {
  let s = Math.floor(ms / 1000);
  let m = Math.floor(s / 60);
  s %= 60;
  const h = Math.floor(m / 60);
  m %= 60;
  return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
}
