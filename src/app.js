(() => {
'use strict';
const S_UNDO = 4, S_NEW = 9, S_ERRORS = 10, S_ON = 11, S_OFF = 12, S_CANCEL = 13, S_SOLVED = 14, S_PREPARING = 15;
const S_WRONG = 16, S_NAKED = 17, S_ROW = 18, S_COL = 19, S_BOX = 20, S_AGAIN = 21, S_TECH = 22, S_TITLE = 28;
const S_LANGUAGE = 29, S_ANDROID = 30, S_SOURCE = 31, S_RESTART = 32, S_TECH_EXTRA = 33;
const S_MASTER = S_TECH_EXTRA + TECH_COUNT - 7;
const S_DAILY = S_MASTER + 1, S_SHARE = S_MASTER + 2, S_COPIED = S_MASTER + 3, S_PLAY = S_MASTER + 4;
const S_STATS = S_MASTER + 5, S_PLAYED = S_MASTER + 6, S_BEST = S_MASTER + 7, S_AVERAGE = S_MASTER + 8, S_STREAK = S_MASTER + 9;
const S_EXPLAIN = S_MASTER + 10, S_SHARE_PUZZLE = S_MASTER + 11;
const S_TIMER = S_MASTER + 12, S_SHORTCUTS = S_MASTER + 13, S_ENTER = S_MASTER + 14, S_MOVE = S_MASTER + 15, S_MENU = S_MASTER + 16;
const S_ARCHIVE = S_MASTER + 17, S_SOLVERS = S_MASTER + 18, S_FASTER = S_MASTER + 19, S_WEEKLY = S_MASTER + 20;
const S_COLOR = S_MASTER + 21, S_CORNER = S_MASTER + 22, S_SHARED = S_MASTER + 23, S_SUPPORT = S_MASTER + 24;
const S_THEME = S_MASTER + 25, S_THEME_NAME = S_MASTER + 26, S_LIMIT = S_THEME_NAME + 5, S_MISTAKES = S_THEME_NAME + 6;
const S_RESUME = S_THEME_NAME + 7, S_SETTINGS = S_RESUME + 1, S_THEME_LATER = S_RESUME + 2, S_FINISH = S_RESUME + 5, S_REDO = S_RESUME + 6;
const SHORTCUTS = [['1-9', S_ENTER], ['\u2190 \u2191 \u2192 \u2193', S_MOVE], ['Backspace, 0', S_UNDO + 1], ['N', S_UNDO + 2], ['F', S_UNDO + 3], ['U, Ctrl+Z', S_UNDO], ['Shift+U, Ctrl+Y', S_REDO], ['H', S_UNDO + 4], ['C', S_COLOR], ['Esc', S_MENU], ['?', S_SHORTCUTS]];
const KEY = 'baresudoku';
const $ = id => document.getElementById(id);
const GLYPHS = {
  heart: 'M12 20.96C9.44 19.04 2.08 14.24 2.08 8.8C2.08 4.96 4.96 2.72 7.84 2.72C9.92 2.72 11.52 4 12 5.6C12.48 4 14.08 2.72 16.16 2.72C19.04 2.72 21.92 4.96 21.92 8.8C21.92 14.24 14.56 19.04 12 20.96Z',
  plus: 'M12 2.72L12 21.28M2.72 12L21.28 12',
  play: 'M6.88 3.04L20.96 12L6.88 20.96Z',
  chart: 'M2.08 21.6L21.92 21.6M6.24 17.76L6.24 12.96M12 17.76L12 3.04M17.76 17.76L17.76 8.48',
  calendar: 'M2.72 5.28L21.28 5.28L21.28 21.6L2.72 21.6ZM2.72 10.4L21.28 10.4M7.52 1.76L7.52 7.2M16.48 1.76L16.48 7.2M15.84 16.32L15.84 16.32',
  gear: 'M18.8 10.18L21.95 10.42L21.95 13.58L18.8 13.82L18.1 15.52L20.16 17.92L17.92 20.16L15.52 18.1L13.82 18.8L13.58 21.95L10.42 21.95L10.18 18.8L8.48 18.1L6.08 20.16L3.84 17.92L5.9 15.52L5.2 13.82L2.05 13.58L2.05 10.42L5.2 10.18L5.9 8.48L3.84 6.08L6.08 3.84L8.48 5.9L10.18 5.2L10.42 2.05L13.58 2.05L13.82 5.2L15.52 5.9L17.92 3.84L20.16 6.08L18.1 8.48ZM9.28 12a2.72 2.72 0 1 0 5.44 0a2.72 2.72 0 1 0 -5.44 0',
  back: 'M15.2 3.68L6.88 12L15.2 20.32',
  share: 'M8.16 9.44L4 9.44L4 21.92L20 21.92L20 9.44L15.84 9.44M12 15.52L12 1.76M8 5.6L12 1.76L16 5.6',
  close: 'M4.64 4.64L19.36 19.36M19.36 4.64L4.64 19.36',
  trophy: 'M5.92 2.72L18.08 2.72L18.08 8.8C18.08 12.8 15.2 15.2 12 15.2C8.8 15.2 5.92 12.8 5.92 8.8ZM18.08 4.64L21.6 4.64L21.6 6.88C21.6 9.44 20 10.88 17.92 11.04M5.92 4.64L2.4 4.64L2.4 6.88C2.4 9.44 4 10.88 6.08 11.04M12 15.2L12 21.6M7.2 21.6L16.8 21.6',
  star: 'M12 2.4L14.64 9.33L22.05 9.7L16.26 14.35L18.21 21.5L12 17.44L5.79 21.5L7.74 14.35L1.95 9.7L9.36 9.33Z',
  eye: 'M1.76 12C5.92 4.96 18.08 4.96 22.24 12C18.08 19.04 5.92 19.04 1.76 12ZM9.12 12a2.88 2.88 0 1 0 5.76 0a2.88 2.88 0 1 0 -5.76 0',
  clock: 'M3.68 13.12a8.32 8.32 0 1 0 16.64 0a8.32 8.32 0 1 0 -16.64 0M9.44 2.08L14.56 2.08M12 2.08L12 4.8M12 13.12L15.2 9.92',
  restore: 'M19.2 8.64C20.88 11.55 20.66 15.2 18.61 17.87C16.56 20.53 13.1 21.71 9.84 20.83C6.59 19.97 4.19 17.22 3.74 13.89C3.31 10.54 4.93 7.28 7.84 5.6M18.37 13.36L19.2 8.64L23.71 10.29'
};
const GLYPH_MARKS = { heart: '\u2665 ', star: '\u2605 ' };

function setLabel(el, text) {
  const glyph = el.dataset.glyph;
  if (!glyph) {
    el.textContent = text;
    return;
  }
  let span = el.querySelector('span');
  if (!span) {
    el.textContent = '';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('glyph');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', GLYPHS[glyph]);
    svg.appendChild(path);
    span = document.createElement('span');
    el.append(svg, span);
  }
  const mark = GLYPH_MARKS[glyph];
  span.textContent = mark && text.startsWith(mark) ? text.slice(mark.length) : text;
}

function labelOf(el) {
  const span = el.querySelector('span');
  return (span || el).textContent;
}
const now = () => Date.now();
const engine = new Sudoku();
const game = new Game();
const cells = [], noteSpans = [], keyButtons = [], toolButtons = [];
const L = JSON.parse($('i18n').textContent);
const DAILY = L.mode === 'daily';
const DAILY_PATH = L.daily || '';
const SOLVER_PATH = L.solver || '';
const WEEKS = L.weekly || null;
const ARCHIVE_FIRST = '2025-01-01';
const QUERY = new URLSearchParams(location.search);
const WEEK = DAILY ? weekParam(QUERY.get('w')) : '';
const ARCHIVE_DATE = DAILY && !WEEK ? archiveParam(QUERY.get('d')) : '';
const STATE_KEY = WEEK ? KEY + '.weekly' : ARCHIVE_DATE ? KEY + '.archive' : DAILY ? KEY + '.daily' : KEY;
const LOG_KEY = KEY + '.dailyLog';
const ARCHIVE_LOG_KEY = KEY + '.archiveLog';
const WEEKLY_LOG_KEY = KEY + '.weeklyLog';
const STATS_KEY = KEY + '.stats';
const TIMER_KEY = KEY + '.timer';
const HALF_KEY = KEY + '.half';
const halves = [];
let dailyDate = '';
let dialog = '';
let archiveMonth = '';
let weeklyPuzzle = null;
let compare = null;
let showTimer = fetchStored(TIMER_KEY) !== '0';
const THEMES = 8, PAPER = 4, FULL_THEMES = { 4: '#f3e9d2', 5: '#101a2e', 6: '#e8ecdc', 7: '#f9e9ee' }, THEME_KEY = KEY + '.theme';
let theme = Math.max(0, Math.min(THEMES - 1, parseInt(fetchStored(THEME_KEY), 10) || 0));
let colorMode = false;
let pendingShared = null;
const LANGS = Array.from($('lang').options, o => o.value);
let strings = L.s, menuOpen = false, generating = false, timer = 0, downCell = -1;
let meta = { t: 0, d: false };
let idle = false;
const ratingFormat = numberFormat(document.documentElement.lang);
const countFormat = formatter(Intl.NumberFormat, document.documentElement.lang, {});
const dateFormat = dateFormatter(document.documentElement.lang);
const monthFormat = formatter(Intl.DateTimeFormat, document.documentElement.lang, { month: 'long', year: 'numeric' });
const weekdayFormat = formatter(Intl.DateTimeFormat, document.documentElement.lang, { weekday: 'short' });

function formatter(Kind, lang, options) {
  try { return new Kind(lang, options); } catch (e) { return new Kind('en', options); }
}

function dateFormatter(lang) {
  return formatter(Intl.DateTimeFormat, lang, { dateStyle: 'long' });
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

function weeklyAvailable() {
  const week = isoWeek(new Date());
  return !!WEEKS && week >= WEEKS.first && week <= WEEKS.last;
}

function weekParam(raw) {
  if (!raw || !/^\d{4}-W\d{2}$/.test(raw) || !WEEKS) return '';
  return raw >= WEEKS.first && raw <= WEEKS.last && raw <= isoWeek(new Date()) ? raw : '';
}

function archiveParam(raw) {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw) || dateKey(parseDate(raw)) !== raw) return '';
  return raw >= ARCHIVE_FIRST && raw < localDate() ? raw : '';
}

function weekText() {
  const monday = weekStart(WEEK);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  return dateFormat.format(monday) + ' - ' + dateFormat.format(sunday);
}

function fill(text, values) {
  return String(text).replace(/\{([a-z]+)\}/g, (m, key) => (key in values ? String(values[key]) : m));
}

function dailySeed(date, level) {
  return ((+date.slice(0, 4) * 10000 + +date.slice(5, 7) * 100 + +date.slice(8, 10)) * 8 + level + 1) | 0;
}

function dateText() {
  return dateFormat.format(parseDate(dailyDate));
}

function numberFormat(lang) {
  const options = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
  try { return new Intl.NumberFormat(lang, options); } catch (e) { return new Intl.NumberFormat('en', options); }
}

function levelName(level) {
  return strings[level < 4 ? level : S_MASTER];
}

function levelText() {
  const name = levelName(game.level);
  return game.rating > 0 ? name + ' ' + ratingFormat.format(game.rating / 10) : name;
}

function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function dropStored(k) { try { localStorage.removeItem(k); } catch (e) {} }
function fetchStored(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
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

function applyTheme() {
  const root = document.documentElement;
  if (theme) root.dataset.theme = theme;
  else delete root.dataset.theme;
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => {
    if (!m.dataset.base) m.dataset.base = m.content;
    m.content = FULL_THEMES[theme] || m.dataset.base;
  });
  document.querySelectorAll('#theme-row button').forEach(b => {
    const on = +b.dataset.theme === theme;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function renderLabels() {
  toolButtons.forEach((b, i) => { b.querySelector('span').textContent = strings[i < 5 ? S_UNDO + i : S_COLOR]; });
  document.querySelectorAll('#levels [data-level]').forEach(b => {
    const name = levelName(+b.dataset.level);
    b.hidden = name === undefined || (!!WEEK && +b.dataset.level !== 4);
    b.parentNode.hidden = b.hidden;
    b.textContent = name || '';
  });
  document.querySelectorAll('#levels [data-resume]').forEach(b => {
    b.textContent = strings[S_RESUME];
    b.setAttribute('aria-label', strings[S_RESUME] + ', ' + levelName(+b.dataset.resume));
  });
  setLabel($('cancel-btn'), strings[S_CANCEL]);
  setLabel($('settings-back'), strings[S_CANCEL]);
  setLabel($('levels-back'), strings[S_CANCEL]);
  setLabel($('new-btn'), strings[S_NEW]);
  $('levels-title').textContent = strings[S_NEW];
  setLabel($('settings-btn'), strings[S_SETTINGS]);
  $('settings-title').textContent = strings[S_SETTINGS];
  setLabel($('restart-btn'), strings[S_RESTART]);
  $('lang-label').textContent = strings[S_LANGUAGE];
  $('android').textContent = strings[S_ANDROID];
  $('source').textContent = strings[S_SOURCE];
  $('menu-btn').setAttribute('aria-label', strings[S_NEW]);
  const daily = $('daily-btn');
  setLabel(daily, strings[S_DAILY]);
  daily.href = DAILY_PATH;
  daily.hidden = !DAILY_PATH || (DAILY && !ARCHIVE_DATE && !WEEK);
  const play = $('play-btn');
  setLabel(play, strings[S_PLAY]);
  play.href = pathOf($('lang').value);
  play.hidden = !DAILY;
  setLabel($('share-btn'), strings[S_SHARE]);
  setLabel($('share-puzzle-btn'), strings[S_SHARE_PUZZLE]);
  setLabel($('stats-btn'), strings[S_STATS]);
  setLabel($('archive-btn'), strings[S_ARCHIVE]);
  $('archive-btn').hidden = !DAILY;
  const weekly = $('weekly-btn');
  setLabel(weekly, strings[S_WEEKLY]);
  weekly.href = DAILY_PATH + '?w=' + isoWeek(new Date());
  weekly.hidden = !DAILY || !!WEEK || !weeklyAvailable();
  $('theme-label').textContent = strings[S_THEME] + ':';
  document.querySelectorAll('#theme-row button').forEach(b => b.setAttribute('aria-label', strings[S_THEME] + ': ' + themeName(+b.dataset.theme)));
  $('keys-btn').textContent = strings[S_SHORTCUTS];
  $('keys-btn').hidden = matchMedia('(pointer: coarse)').matches;
  setLabel($('support-btn'), strings[S_SUPPORT]);
  $('support-btn').hidden = !/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  $('shared-text').textContent = strings[S_SHARED];
  setLabel($('shared-play'), strings[S_PLAY]);
  setLabel($('shared-back'), strings[S_CANCEL]);
  fitToolLabels(true);
}

let fittedToolWidth = 0;

function fitToolLabels(force) {
  const width = toolButtons[0].clientWidth;
  if (!width || (!force && width === fittedToolWidth)) return;
  fittedToolWidth = width;
  toolButtons.forEach(b => {
    const label = b.querySelector('span');
    label.style.fontSize = '';
    label.style.overflowWrap = 'normal';
    let size = parseFloat(getComputedStyle(label).fontSize);
    const overflows = () => label.scrollWidth > label.clientWidth || b.scrollHeight > b.clientHeight;
    while (size > 9 && overflows()) {
      size -= 0.5;
      label.style.fontSize = size + 'px';
    }
    if (overflows()) label.style.overflowWrap = 'anywhere';
  });
}

function buildBoard() {
  const board = $('board');
  let row = null;
  for (let i = 0; i < 81; i++) {
    if (i % 9 === 0) {
      row = document.createElement('div');
      row.className = 'row';
      row.setAttribute('role', 'row');
      board.appendChild(row);
    }
    const cell = document.createElement('div');
    cell.dataset.i = i;
    cell.setAttribute('role', 'gridcell');
    cell.tabIndex = -1;
    const v = document.createElement('span');
    v.className = 'v';
    const n = document.createElement('div');
    n.className = 'n';
    const spans = [];
    for (let d = 1; d <= 9; d++) {
      const s = document.createElement('span');
      n.appendChild(s);
      spans.push(s);
    }
    cell.append(v, n);
    row.appendChild(cell);
    cells.push(cell);
    noteSpans.push(spans);
  }
  const keys = $('keys');
  for (let d = 1; d <= 9; d++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.digit = d;
    b.innerHTML = d + '<small></small>';
    b.setAttribute('aria-label', d);
    keys.appendChild(b);
    keyButtons.push(b);
  }
  document.querySelectorAll('#tools button').forEach(b => toolButtons.push(b));
}

function clock(ms) {
  let s = Math.floor(ms / 1000);
  let m = Math.floor(s / 60);
  s %= 60;
  const h = Math.floor(m / 60);
  m %= 60;
  return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

function noteList(notes) {
  const list = [];
  for (let d = 1; d <= 9; d++) if (notes & bit(d)) list.push(d);
  return list.join(' ');
}

function cellLabel(i, v, notes, corner, wrong) {
  const parts = [];
  if (v) parts.push(wrong ? v + ', ' + strings[S_WRONG] : '');
  else {
    if (notes) parts.push(strings[S_UNDO + 2] + ' ' + noteList(notes));
    if (corner) parts.push(strings[S_CORNER] + ' ' + noteList(corner));
  }
  if (game.color[i]) parts.push(strings[S_COLOR] + ' ' + game.color[i]);
  return parts.filter(p => p).join(', ');
}

function focusCell() {
  const i = game.selected >= 0 ? game.selected : 40;
  cells[i].focus({ preventScroll: true });
}

function themeName(k) {
  return strings[k < 5 ? S_THEME_NAME + k : S_THEME_LATER + k - 5];
}

function focusPanel() {
  const first = $('panel').querySelector('button:not([hidden])');
  if (first) first.focus();
}

function hintMessage() {
  if (game.hintKind === HINT_WRONG) return strings[S_WRONG];
  const u = game.hintUnit;
  let s = strings[u === 0 ? S_ROW : u === 1 ? S_COL : u === 2 ? S_BOX : S_NAKED].replace('#', game.hintDigit);
  const t = game.hintTech;
  if (t > 0) s += ' (' + strings[t < 7 ? S_TECH + t - 1 : S_TECH_EXTRA + t - 7] + ')';
  return s;
}

function pausedGame() {
  return game.active && !game.over() && !game.running;
}

function mistakesLine() {
  return strings[S_MISTAKES] + ': ' + game.mistakes + '/' + MISTAKE_LIMIT;
}

function renderTime() {
  $('time').textContent = game.active && !generating && showTimer ? clock(game.time(now())) : '';
  $('time').classList.toggle('paused', pausedGame() && !menuOpen && !generating);
  const lives = $('lives');
  lives.hidden = !game.active || generating || !game.limited;
  lives.textContent = Array.from({ length: MISTAKE_LIMIT }, (_, i) => i < MISTAKE_LIMIT - game.mistakes ? '\u2665\uFE0E' : '\u2661').join('');
  lives.setAttribute('aria-label', mistakesLine());
}

function tick() {
  if (game.running && Awake.expired(now())) {
    idle = true;
    game.pause(now());
    stopTimer();
    save();
  } else if (game.running) Awake.hold();
  renderTime();
}

function activity() {
  Awake.input(now());
  if (!idle && (!pausedGame() || menuOpen || generating)) return;
  idle = false;
  resumeIfAllowed();
}

function resumeIfAllowed() {
  if (pausedGame() && !menuOpen && !generating && !idle && !document.hidden && document.hasFocus()) {
    game.resume(now());
    startTimer();
  }
  renderTime();
}

const rowButton = document.createElement('button');
rowButton.type = 'button';
rowButton.id = 'row-act';
rowButton.addEventListener('click', () => act('row'));
$('msg').addEventListener('click', e => { if (e.target === e.currentTarget && rowAction()) act('row'); });

function rowAction() {
  if (!game.active || game.over() || generating || game.hintActive()) return '';
  if (game.finishable()) return 'finish';
  return game.canRedo() ? 'redo' : '';
}

function render() {
  $('level').textContent = generating ? levelName(pendingLevel) : game.active ? levelText() : '';
  renderTime();
  const sel = game.selected;
  const selValue = (sel >= 0 && game.active ? game.value[sel] : 0) || game.sticky;
  const selBit = selValue ? bit(selValue) : 0;
  const hintOn = game.active && game.hintActive();
  const crossOn = hintOn && game.hintKind === HINT_PLACE;
  const focus = crossOn && game.hintUnit <= 2 ? game.hintUnit : -1;
  for (let i = 0; i < 81; i++) {
    const cell = cells[i];
    const v = game.active && !generating ? game.value[i] : 0;
    const notes = game.active && !generating ? game.notes[i] : 0;
    const corner = game.active && !generating ? game.corner[i] : 0;
    let cls = 'c c' + COL[i] + ' r' + ROW[i];
    if (game.active && !generating) {
      if (i === sel) cls += ' sel';
      else if (selValue && (v === selValue || (!v && ((notes | corner) & selBit)))) cls += ' same';
      else if (sel >= 0 && (focus === 0 ? ROW[i] === ROW[sel] : focus === 1 ? COL[i] === COL[sel] : focus === 2 ? BOX[i] === BOX[sel] : ROW[i] === ROW[sel] || COL[i] === COL[sel] || BOX[i] === BOX[sel])) cls += ' unit';
      if (game.color[i]) cls += ' k' + game.color[i];
      if (game.given[i]) cls += ' given';
      if (v && (game.conflict(i) || game.wrong(i))) cls += ' wrong';
    }
    cell.className = cls;
    cell.setAttribute('aria-selected', i === sel ? 'true' : 'false');
    cell.tabIndex = i === (sel >= 0 ? sel : 40) ? 0 : -1;
    const label = game.active && !generating ? cellLabel(i, v, notes, corner, cls.includes(' wrong')) : '';
    if (label) cell.setAttribute('aria-label', (v ? v + ', ' : '') + label);
    else cell.removeAttribute('aria-label');
    cell.firstChild.textContent = v ? v : '';
    const spans = noteSpans[i];
    const cross = crossOn ? game.hintCross[i] : 0;
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      const on = !v && ((notes | corner | cross) & b);
      spans[d - 1].textContent = on ? d : '';
      spans[d - 1].className = !on ? '' : (cross & b) ? 'x' : ((corner & b) ? 'cn' : '') + (d === selValue ? ' same' : '');
    }
  }
  const msg = $('msg');
  msg.className = '';
  const row = rowAction();
  if (generating) msg.textContent = strings[S_PREPARING];
  else if (row) {
    if (msg.childNodes.length !== 1 || msg.firstChild !== rowButton) msg.replaceChildren(rowButton);
    rowButton.textContent = strings[row === 'finish' ? S_FINISH : S_REDO];
    rowButton.className = row;
  }
  else if (hintOn) {
    if (game.hintKind === HINT_WRONG) {
      msg.className = 'bad';
      msg.textContent = hintMessage();
    } else {
      msg.textContent = '';
      const line = document.createElement('span');
      line.append(hintMessage());
      if (SOLVER_PATH) {
        const a = document.createElement('a');
        a.href = SOLVER_PATH + '?p=' + game.value.join('');
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = strings[S_EXPLAIN];
        line.appendChild(a);
      }
      line.appendChild(document.createElement('br'));
      const small = document.createElement('small');
      small.textContent = strings[S_AGAIN];
      line.appendChild(small);
      msg.appendChild(line);
    }
  } else msg.textContent = '';
  const playable = game.active && !game.over() && !generating;
  if (!playable) colorMode = false;
  toolButtons.forEach((b, i) => {
    b.disabled = !playable || (i === 0 && !game.history.length);
    b.classList.toggle('on', playable && ((i === 2 && game.noteMode) || (i === 4 && hintOn && game.hintKind === HINT_PLACE) || (i === 5 && colorMode)));
    if (i === 2) {
      b.setAttribute('aria-pressed', playable && game.noteMode ? 'true' : 'false');
      b.classList.toggle('corner', playable && game.cornerMode);
      b.querySelector('span').textContent = strings[game.noteMode && game.cornerMode ? S_CORNER : S_UNDO + 2];
    }
    if (i === 5) b.setAttribute('aria-pressed', colorMode ? 'true' : 'false');
  });
  keyButtons.forEach((b, i) => {
    const left = game.active && !generating ? Math.max(0, game.remaining(i + 1)) : 9;
    const swatch = colorMode && i < 6;
    b.className = swatch ? 'swatch k' + (i + 1) : colorMode && i === 6 ? 'clear' : '';
    const on = colorMode ? i <= 6 && game.brush === (i < 6 ? i + 1 : 0) : i + 1 === game.sticky;
    b.disabled = !playable || (colorMode ? i > 6 : left === 0);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', swatch ? strings[S_COLOR] + ' ' + (i + 1) : colorMode && i === 6 ? strings[S_UNDO + 1] : String(i + 1));
    b.firstChild.textContent = colorMode && i === 6 ? '\u00d7' : String(i + 1);
    b.lastChild.textContent = !colorMode && left > 0 ? left : '';
  });
  const overlay = menuOpen || (game.active && game.solved);
  $('overlay').hidden = !overlay;
  $('panel').hidden = !!dialog;
  $('stats').hidden = dialog !== 'stats';
  $('keys-help').hidden = dialog !== 'keys';
  $('settings').hidden = dialog !== 'settings';
  $('levels').hidden = dialog !== 'levels';
  $('archive').hidden = dialog !== 'archive';
  $('shared').hidden = dialog !== 'shared';
  if (overlay) {
    const solved = game.active && game.solved;
    $('panel-title').textContent = game.active && game.lost() ? mistakesLine() : solved ? strings[S_SOLVED] : WEEK ? strings[S_WEEKLY] : DAILY ? strings[S_DAILY] : strings[S_TITLE];
    const lines = [];
    if (solved) lines.push(levelText() + '  ' + clock(game.time(now())));
    if (WEEK) lines.push(weekText());
    else if (DAILY) lines.push(dateText());
    const best = solved ? loadStats().levels[game.level].b : 0;
    if (best) lines.push(strings[S_BEST] + ': ' + clock(best * 1000));
    if (solved && game.limited) lines.push(mistakesLine());
    if (solved) lines.push(...compareLines());
    $('panel-sub').textContent = lines.join('\n');
    $('share-btn').hidden = !solved;
    $('panel').classList.toggle('card', solved && !menuOpen);
    setLabel($('errors-btn'), strings[S_ERRORS] + ': ' + strings[game.showErrors ? S_ON : S_OFF]);
    setLabel($('timer-btn'), strings[S_TIMER] + ': ' + strings[showTimer ? S_ON : S_OFF]);
    setLabel($('limit-btn'), strings[S_LIMIT] + ': ' + (game.limited ? MISTAKE_LIMIT : strings[S_OFF]));
    if (WEEK) $('levels').querySelector('[data-level="4"]').disabled = !weeklyPuzzle;
    document.querySelectorAll('#levels [data-resume]').forEach(b => { b.hidden = !hasHalf(+b.dataset.resume); });
    $('cancel-btn').hidden = !cancellable();
    $('restart-btn').hidden = !game.active;
    $('share-puzzle-btn').hidden = !game.active || DAILY || solved;
  }
}

let pendingLevel = 0;

function save() {
  store(STATE_KEY, JSON.stringify(Object.assign(game.save(now()), { a: meta, d: dailyDate, w: WEEK })));
}

function playingHalf() {
  return !DAILY && game.active && !game.over();
}

function halfOf(saved, level) {
  const probe = new Game();
  return !!saved && probe.load(saved) && probe.active && !probe.over() && probe.level === level;
}

function loadHalves() {
  for (let level = 0; level < LEVELS; level++) {
    const saved = DAILY ? null : readJson(HALF_KEY + level);
    halves[level] = halfOf(saved, level) && !(playingHalf() && game.level === level) ? saved : null;
  }
}

function hasHalf(level) {
  return !DAILY && (!!halves[level] || (playingHalf() && game.level === level));
}

function putHalf(level, saved) {
  halves[level] = saved;
  if (saved) store(HALF_KEY + level, JSON.stringify(saved));
  else dropStored(HALF_KEY + level);
}

function stashHalf() {
  if (playingHalf()) putHalf(game.level, Object.assign(game.save(now()), { a: meta }));
}

function resumeHalf(level) {
  if (generating || DAILY) return;
  if (playingHalf() && game.level === level) {
    dialog = '';
    closeMenu();
    return;
  }
  const saved = halves[level];
  if (!halfOf(saved, level)) {
    putHalf(level, null);
    render();
    return;
  }
  dialog = '';
  stashHalf();
  const showErrors = game.showErrors, limited = game.limited;
  game.load(saved);
  game.showErrors = showErrors;
  game.limited = limited;
  game.rating = engine.rate(game.given);
  meta = saved.a ? { t: +saved.a.t || now(), d: !!saved.a.d } : { t: now(), d: false };
  putHalf(level, null);
  menuOpen = false;
  game.resume(now());
  save();
  render();
  startTimer();
  focusCell();
}

function readJson(key) {
  try { return JSON.parse(fetchStored(key)); } catch (e) { return null; }
}

function loadStats() {
  const stats = readJson(STATS_KEY);
  const levels = stats && Array.isArray(stats.levels) ? stats.levels : [];
  while (levels.length < LEVELS) levels.push({ p: 0, s: 0, t: 0, b: 0 });
  return { levels: levels.map(l => ({ p: l.p | 0, s: l.s | 0, t: l.t | 0, b: l.b | 0 })) };
}

function recordStart(level) {
  const stats = loadStats();
  stats.levels[level].p++;
  store(STATS_KEY, JSON.stringify(stats));
}

function recordSolved(level, seconds) {
  const stats = loadStats();
  const l = stats.levels[level];
  l.s++;
  l.t += seconds;
  if (!l.b || seconds < l.b) l.b = seconds;
  store(STATS_KEY, JSON.stringify(stats));
}

function dayShift(date, days) {
  const d = parseDate(date);
  return dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
}

function readLog(key) {
  const log = readJson(key);
  return log && typeof log === 'object' && !Array.isArray(log) ? log : {};
}

function dailyStreak() {
  const log = readLog(LOG_KEY);
  let day = localDate();
  if (!log[day]) day = dayShift(day, -1);
  let n = 0;
  while (log[day]) {
    n++;
    day = dayShift(day, -1);
  }
  return n;
}

function renderStats() {
  $('stats-title').textContent = strings[S_STATS];
  $('stats-solved').textContent = strings[S_PLAYED];
  $('stats-best').textContent = strings[S_BEST];
  $('stats-average').textContent = strings[S_AVERAGE];
  setLabel($('stats-back'), strings[S_CANCEL]);
  const body = $('stats-table').querySelector('tbody');
  body.textContent = '';
  const stats = loadStats();
  for (let level = 0; level < LEVELS; level++) {
    const l = stats.levels[level];
    const name = levelName(level);
    if (name === undefined || (!l.p && !l.s)) continue;
    const tr = document.createElement('tr');
    for (const text of [name, l.s + ' / ' + l.p, l.b ? clock(l.b * 1000) : '-', l.s ? clock(Math.round(l.t / l.s) * 1000) : '-']) {
      const td = document.createElement('td');
      td.textContent = text;
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }
  $('streak').textContent = strings[S_STREAK] + ': ' + dailyStreak();
}

function renderKeys() {
  $('keys-title').textContent = strings[S_SHORTCUTS];
  setLabel($('keys-back'), strings[S_CANCEL]);
  const body = $('keys-table').querySelector('tbody');
  body.textContent = '';
  for (const [keys, label] of SHORTCUTS) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    keys.split(', ').forEach((part, k) => {
      if (k) th.append(' ');
      const kbd = document.createElement('kbd');
      kbd.textContent = part;
      th.appendChild(kbd);
    });
    const td = document.createElement('td');
    td.textContent = strings[label];
    tr.append(th, td);
    body.appendChild(tr);
  }
}

function firstWeekday() {
  try {
    const locale = new Intl.Locale(document.documentElement.lang);
    const info = locale.getWeekInfo ? locale.getWeekInfo() : locale.weekInfo;
    if (info && info.firstDay) return info.firstDay % 7;
  } catch (e) {}
  return 1;
}

function solvedLevels(date, daily, later) {
  const levels = [];
  const onDay = daily[date] || {}, afterwards = later[date] || {};
  for (let level = 0; level < LEVELS; level++) {
    const seconds = level in onDay ? onDay[level] : afterwards[level];
    if (Number.isFinite(seconds) && levelName(level) !== undefined) levels.push(levelName(level) + ' ' + clock(seconds * 1000));
  }
  return levels;
}

function renderArchive() {
  $('archive-title').textContent = strings[S_ARCHIVE];
  setLabel($('archive-back'), strings[S_CANCEL]);
  const year = +archiveMonth.slice(0, 4), month = +archiveMonth.slice(5, 7) - 1;
  const first = new Date(year, month, 1);
  const today = localDate();
  $('month-name').textContent = monthFormat.format(first);
  const prev = $('month-prev'), next = $('month-next');
  prev.disabled = archiveMonth <= ARCHIVE_FIRST.slice(0, 7);
  next.disabled = archiveMonth >= today.slice(0, 7);
  prev.setAttribute('aria-label', monthFormat.format(new Date(year, month - 1, 1)));
  next.setAttribute('aria-label', monthFormat.format(new Date(year, month + 1, 1)));
  const grid = $('calendar');
  grid.textContent = '';
  const start = firstWeekday();
  for (let k = 0; k < 7; k++) {
    const head = document.createElement('span');
    head.className = 'wd';
    head.textContent = weekdayFormat.format(new Date(2024, 0, 7 + (start + k) % 7));
    grid.appendChild(head);
  }
  for (let k = (first.getDay() - start + 7) % 7; k > 0; k--) grid.appendChild(document.createElement('span'));
  const daily = readLog(LOG_KEY), later = readLog(ARCHIVE_LOG_KEY);
  const current = WEEK ? '' : dailyDate;
  const days = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= days; day++) {
    const date = dateKey(new Date(year, month, day));
    const open = date >= ARCHIVE_FIRST && date <= today;
    const solved = solvedLevels(date, daily, later);
    const el = document.createElement(open ? 'a' : 'span');
    el.className = 'day' + (solved.length ? ' done' : '') + (date === today ? ' today' : '') + (date === current ? ' cur' : '') + (open ? '' : ' off');
    el.textContent = day;
    if (open) {
      el.href = DAILY_PATH + (date === today ? '' : '?d=' + date);
      el.setAttribute('aria-label', dateFormat.format(parseDate(date)) + (solved.length ? ': ' + solved.join(', ') : ''));
      if (solved.length) el.title = solved.join(', ');
      if (date === current) el.setAttribute('aria-current', 'date');
    }
    if (solved.length) {
      const dots = document.createElement('small');
      dots.textContent = '\u2022'.repeat(solved.length);
      el.appendChild(dots);
    }
    grid.appendChild(el);
  }
}

function shiftMonth(delta) {
  const d = new Date(+archiveMonth.slice(0, 4), +archiveMonth.slice(5, 7) - 1 + delta, 1);
  archiveMonth = dateKey(d).slice(0, 7);
  renderArchive();
}

function openDialog(name) {
  dialog = name;
  if (name === 'stats') renderStats();
  else if (name === 'keys') renderKeys();
  else if (name === 'shared') renderShared();
  else if (name === 'settings' || name === 'levels') {}
  else {
    archiveMonth = (dailyDate || localDate()).slice(0, 7);
    renderArchive();
  }
  render();
  $(name === 'stats' ? 'stats-back' : name === 'keys' ? 'keys-back' : name === 'settings' ? 'settings-back' : name === 'levels' ? 'levels-back' : name === 'shared' ? 'shared-play' : 'archive-back').focus();
}

function closeDialog() {
  if (dialog === 'shared') {
    declineShared();
    return;
  }
  dialog = dialog === 'keys' ? 'settings' : '';
  render();
  if (dialog) $('settings-back').focus();
  else focusPanel();
}

function renderShared() {
  const name = levelName(pendingShared.level);
  $('shared-title').textContent = pendingShared.rating > 0 ? name + ' ' + ratingFormat.format(pendingShared.rating / 10) : name;
}

function dropSharedQuery() {
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
}

function resumeAfterShared() {
  pendingShared = null;
  dialog = '';
  menuOpen = false;
  dropSharedQuery();
  game.resume(now());
  render();
  startTimer();
  focusCell();
}

function acceptShared() {
  if (!pendingShared) return;
  startShared(pendingShared);
  resumeAfterShared();
}

function declineShared() {
  if (!pendingShared) return;
  resumeAfterShared();
}

function logResult(seconds) {
  const key = WEEK ? WEEKLY_LOG_KEY : ARCHIVE_DATE ? ARCHIVE_LOG_KEY : LOG_KEY;
  const log = readLog(key);
  if (WEEK) {
    if (!(WEEK in log)) log[WEEK] = seconds;
  } else {
    const day = log[dailyDate] || (log[dailyDate] = {});
    if (!(game.level in day)) day[game.level] = seconds;
  }
  const keys = Object.keys(log).sort();
  while (keys.length > 800) delete log[keys.shift()];
  store(key, JSON.stringify(log));
}

function puzzleId() {
  return WEEK ? 'w' + WEEK : DAILY ? 'd' + dailyDate : '';
}

function timeBucket(s) {
  return s < 600 ? s - s % 15 : s < 3600 ? s - s % 60 : s - s % 300;
}

function compareLines() {
  if (!compare || compare.id !== puzzleId() || compare.level !== game.level) return [];
  const lines = [fill(strings[S_SOLVERS], { n: countFormat.format(compare.n) }), strings[S_AVERAGE] + ': ' + clock(compare.avg * 1000)];
  if (compare.p >= 0) lines.push(fill(strings[S_FASTER], { p: countFormat.format(compare.p) }));
  return lines;
}

function fetchCompare(delay) {
  const id = puzzleId();
  if (!id || !game.active || !game.solved || typeof fetch !== 'function') return;
  const level = game.level;
  const mine = Math.floor(game.time(now()) / 1000);
  setTimeout(() => {
    fetch('/api/p?id=' + id).then(r => (r.ok ? r.json() : null)).then(data => {
      const l = data && data.levels && data.levels[(WEEK ? 'w' : 'd') + level];
      if (!l || !(l.n > 0)) return;
      const bucket = timeBucket(mine);
      let slower = 0, same = 0;
      for (const [b, n] of Object.entries(l.h || {})) {
        if (+b > bucket) slower += n;
        else if (+b === bucket) same += n;
      }
      const others = l.n - 1;
      const p = others > 0 ? Math.min(100, Math.round(100 * (slower + Math.max(0, same - 1) / 2) / others)) : -1;
      compare = { id, level, n: l.n, avg: Math.round(l.s / l.n), p };
      render();
    }).catch(() => {});
  }, delay);
}

function loadWeekly() {
  return fetch('/weekly.json').then(r => (r.ok ? r.json() : null)).then(data => {
    const text = data && data[WEEK];
    if (typeof text !== 'string' || !/^[0-9]{81}$/.test(text)) return null;
    weeklyPuzzle = Array.from(text, Number);
    return weeklyPuzzle;
  }).catch(() => null);
}

function puzzleLink() {
  return location.origin + pathOf($('lang').value) + '?p=' + game.given.join('');
}

function copyOrShare(text, btn) {
  if (navigator.share) {
    navigator.share({ text }).catch(() => {});
    return;
  }
  const label = labelOf(btn);
  const done = () => {
    setLabel(btn, strings[S_COPIED]);
    setTimeout(() => { setLabel(btn, label); }, 2000);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => {});
}

function sharePuzzle() {
  if (!game.active) return;
  copyOrShare(puzzleLink(), $('share-puzzle-btn'));
}

function levelOf(values) {
  const clues = values.filter(v => v).length;
  const r = engine.rate(values);
  if (r < 0) return -1;
  const order = engine.rateOrder;
  return r >= MASTER_RATING ? 4 : order >= 3 ? 3 : order >= 1 ? 2 : clues >= 38 ? 0 : 1;
}

function sharedPuzzle() {
  const param = new URLSearchParams(location.search).get('p');
  if (!param) return null;
  const chars = param.replace(/[^0-9.]/g, '');
  if (chars.length !== 81) return null;
  const values = Array.from(chars, ch => ch === '.' ? 0 : +ch);
  for (let c = 0; c < 81; c++) if (values[c]) for (const p of PEERS[c]) if (values[p] === values[c]) return null;
  if (engine.countSolutions(values, 2) !== 1) return null;
  const level = levelOf(values);
  if (level < 0) return null;
  return { values, solution: Array.from(engine.found), level, rating: engine.rate(values) };
}

function startShared(shared) {
  stashHalf();
  putHalf(shared.level, null);
  game.start(shared.values, shared.solution, shared.level);
  game.rating = shared.rating;
  meta = { t: now(), d: false };
  beacon({ e: 'start', k: shared.level });
  recordStart(shared.level);
  save();
}

function shareText() {
  const result = levelText() + ' · ' + clock(game.time(now()));
  if (WEEK) return strings[S_WEEKLY] + ' ' + weekText() + ' · ' + result + '\n' + location.origin + DAILY_PATH + '?w=' + WEEK;
  if (DAILY) return strings[S_DAILY] + ' ' + dateText() + ' · ' + result + '\n' + location.origin + DAILY_PATH + (ARCHIVE_DATE ? '?d=' + dailyDate : '');
  return strings[S_TITLE] + ' · ' + result + '\n' + puzzleLink();
}

function share() {
  copyOrShare(shareText(), $('share-btn'));
}

function startTimer() {
  stopTimer();
  if (!game.running) return;
  timer = setInterval(tick, 1000);
  Awake.hold();
}

function stopTimer() {
  if (timer) clearInterval(timer);
  timer = 0;
  Awake.release();
}

function cancellable() {
  return game.active && !game.solved;
}

function openMenu() {
  if (generating) return;
  menuOpen = true;
  game.pause(now());
  stopTimer();
  render();
  focusPanel();
}

function closeMenu() {
  if (dialog) {
    closeDialog();
    return;
  }
  if (!cancellable()) return;
  menuOpen = false;
  game.resume(now());
  startTimer();
  render();
  focusCell();
}

function startGame(level) {
  if (generating || (WEEK && !weeklyPuzzle)) return;
  menuOpen = false;
  dialog = '';
  generating = true;
  pendingLevel = level;
  game.pause(now());
  stopTimer();
  render();
  setTimeout(() => {
    stashHalf();
    if (!DAILY) putHalf(level, null);
    if (WEEK) {
      const puzzle = weeklyPuzzle.slice();
      engine.countSolutions(puzzle, 2);
      game.start(puzzle, Array.from(engine.found), 4);
      game.rating = engine.rate(puzzle);
    } else {
      if (DAILY) {
        if (!ARCHIVE_DATE) dailyDate = localDate();
        engine.seed(dailySeed(dailyDate, level));
      }
      const puzzle = engine.generate(level);
      game.start(puzzle, engine.solution, level);
      game.rating = engine.rating;
    }
    meta = { t: now(), d: false };
    beacon({ e: 'start', k: level });
    recordStart(level);
    generating = false;
    game.resume(now());
    save();
    render();
    startTimer();
    focusCell();
  }, 30);
}

function restartGame() {
  if (generating || !game.active) return;
  menuOpen = false;
  dialog = '';
  if (game.solved) {
    meta = { t: now(), d: false };
    beacon({ e: 'start', k: game.level });
    recordStart(game.level);
  }
  game.restart();
  game.resume(now());
  save();
  render();
  startTimer();
  focusCell();
}

function act(kind, d) {
  if (!game.active || generating || menuOpen) return;
  let changed = false;
  if (kind === 'digit' && colorMode) changed = d <= 7 && game.paint(d <= 6 ? d : 0);
  else if (kind === 'digit') changed = game.key(d);
  else if (kind === 'undo') changed = game.undo();
  else if (kind === 'redo') changed = game.redo();
  else if (kind === 'row') {
    const row = rowAction();
    changed = row === 'finish' ? game.finish() : row === 'redo' && game.redo();
  }
  else if (kind === 'erase') changed = colorMode ? game.paint(0) : game.erase();
  else if (kind === 'notes') { game.cycleNotes(); changed = true; }
  else if (kind === 'color') {
    colorMode = !colorMode;
    game.sticky = 0;
    game.brush = NONE;
    changed = true;
  }
  else if (kind === 'fill') changed = game.fillNotes();
  else if (kind === 'hint') changed = game.hint(engine);
  finish(changed);
}

function finish(changed) {
  if (game.solved) {
    game.pause(now());
    stopTimer();
    if (!meta.d) {
      meta.d = true;
      const seconds = Math.floor(game.time(now()) / 1000);
      const ev = { e: 'done', k: game.level, t: meta.t, s: seconds };
      if (DAILY) ev.p = puzzleId();
      beacon(ev);
      recordSolved(game.level, seconds);
      if (DAILY) {
        logResult(seconds);
        fetchCompare(1500);
      }
      changed = true;
    }
  } else if (game.active && game.lost()) {
    game.pause(now());
    stopTimer();
    if (changed && !menuOpen) {
      save();
      openMenu();
      return;
    }
  }
  if (changed) save();
  render();
}

function tapCell(i) {
  if (!game.active || generating || menuOpen || game.over()) return;
  finish(game.tap(i));
  focusCell();
}

function selectCell(i) {
  if (!game.active || generating || menuOpen || game.over() || i === game.selected) return;
  game.select(i);
  render();
}

function cellAt(e) {
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const cell = el && el.closest('[data-i]');
  return cell ? +cell.dataset.i : -1;
}

function move(key) {
  let i = game.selected < 0 ? 0 : game.selected;
  if (key === 'ArrowLeft') i = ROW[i] * 9 + (COL[i] + 8) % 9;
  else if (key === 'ArrowRight') i = ROW[i] * 9 + (COL[i] + 1) % 9;
  else if (key === 'ArrowUp') i = ((ROW[i] + 8) % 9) * 9 + COL[i];
  else i = ((ROW[i] + 1) % 9) * 9 + COL[i];
  selectCell(i);
  focusCell();
}

function bind() {
  const board = $('board');
  board.addEventListener('pointerdown', e => {
    if (e.button) return;
    const i = cellAt(e);
    if (i < 0) return;
    downCell = i;
    tapCell(i);
    e.preventDefault();
  });
  board.addEventListener('pointermove', e => {
    if (downCell < 0) return;
    const i = cellAt(e);
    if (i >= 0 && i !== downCell) {
      downCell = -1;
      selectCell(i);
    }
  });
  const stopDrag = () => { downCell = -1; };
  window.addEventListener('pointerup', stopDrag);
  window.addEventListener('pointercancel', stopDrag);
  $('keys').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) act('digit', +b.dataset.digit);
  });
  $('tools').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) act(b.dataset.act);
  });
  $('menu-btn').addEventListener('click', openMenu);
  $('overlay').addEventListener('click', e => { if (e.target === $('overlay')) closeMenu(); });
  document.querySelectorAll('#levels [data-level]').forEach(b => b.addEventListener('click', () => startGame(+b.dataset.level)));
  document.querySelectorAll('#levels [data-resume]').forEach(b => b.addEventListener('click', () => resumeHalf(+b.dataset.resume)));
  $('errors-btn').addEventListener('click', () => { game.showErrors = !game.showErrors; save(); render(); });
  $('limit-btn').addEventListener('click', () => { game.limited = !game.limited; save(); render(); });
  $('timer-btn').addEventListener('click', () => {
    showTimer = !showTimer;
    store(TIMER_KEY, showTimer ? '1' : '0');
    render();
  });
  $('archive-btn').addEventListener('click', () => openDialog('archive'));
  $('keys-btn').addEventListener('click', () => openDialog('keys'));
  document.querySelectorAll('#theme-row button').forEach(b => b.addEventListener('click', () => {
    theme = +b.dataset.theme;
    store(THEME_KEY, String(theme));
    applyTheme();
  }));
  $('keys-back').addEventListener('click', closeDialog);
  $('settings-btn').addEventListener('click', () => openDialog('settings'));
  $('new-btn').addEventListener('click', () => openDialog('levels'));
  $('levels-back').addEventListener('click', closeDialog);
  $('settings-back').addEventListener('click', closeDialog);
  $('shared-play').addEventListener('click', acceptShared);
  $('shared-back').addEventListener('click', declineShared);
  $('archive-back').addEventListener('click', closeDialog);
  $('month-prev').addEventListener('click', () => shiftMonth(-1));
  $('month-next').addEventListener('click', () => shiftMonth(1));
  $('cancel-btn').addEventListener('click', closeMenu);
  $('restart-btn').addEventListener('click', restartGame);
  $('share-btn').addEventListener('click', share);
  $('share-puzzle-btn').addEventListener('click', sharePuzzle);
  $('stats-btn').addEventListener('click', () => openDialog('stats'));
  $('stats-back').addEventListener('click', closeDialog);
  $('lang').addEventListener('change', e => switchLang(e.target.value));
  document.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'SELECT') return;
    const k = e.key;
    if (e.metaKey || e.ctrlKey) {
      if (k === 'z' || k === 'Z') { act(e.shiftKey ? 'redo' : 'undo'); e.preventDefault(); }
      else if (k === 'y' || k === 'Y') { act('redo'); e.preventDefault(); }
      return;
    }
    if (menuOpen || (game.active && game.solved) || generating) {
      if (k === 'Escape') closeMenu();
      else if (k === '?' && !dialog && !generating) openDialog('keys');
      return;
    }
    if (k >= '1' && k <= '9') act('digit', +k);
    else if (k === 'Backspace' || k === 'Delete' || k === '0') act('erase');
    else if (k.startsWith('Arrow')) move(k);
    else if (k === 'n' || k === 'N') act('notes');
    else if (k === 'c' || k === 'C') act('color');
    else if (k === 'u' || k === 'U') act(e.shiftKey ? 'redo' : 'undo');
    else if (k === 'h' || k === 'H') act('hint');
    else if (k === 'f' || k === 'F') act('fill');
    else if (k === 'Escape') {
      if (colorMode) act('color');
      else if (game.sticky) act('digit', game.sticky);
      else openMenu();
    }
    else if (k === '?') {
      openMenu();
      openDialog('keys');
    }
    else if (k === 'Enter' || k === ' ') {
      const cell = document.activeElement && document.activeElement.closest('[data-i]');
      if (!cell) return;
      tapCell(+cell.dataset.i);
    }
    else return;
    e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      game.pause(now());
      stopTimer();
      save();
    } else resumeIfAllowed();
  });
  window.addEventListener('blur', () => {
    game.pause(now());
    stopTimer();
    save();
    renderTime();
  });
  window.addEventListener('focus', resumeIfAllowed);
  for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel']) document.addEventListener(type, activity, { passive: true });
  window.addEventListener('pagehide', save);
  window.addEventListener('resize', () => fitToolLabels(false));
}

function registerWorker() {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  let controlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controlled) location.reload();
    controlled = true;
  });
  navigator.serviceWorker.register('/sw.js');
}

function playLink(href, label) {
  const a = document.createElement('a');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = label;
  return a;
}

function showPlay() {
  const b = L.play;
  if (!b || !/Android/i.test(navigator.userAgent) || fetchStored(KEY + '.play')) return;
  const box = document.createElement('div');
  box.id = 'beta';
  const text = document.createElement('p');
  text.textContent = b.text;
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label', b.close);
  close.addEventListener('click', () => {
    store(KEY + '.play', '1');
    box.remove();
  });
  box.append(text, close, playLink(b.url, b.get));
  $('app').prepend(box);
}

function init() {
  const pageLang = document.documentElement.lang;
  if (location.pathname === '/') {
    const target = pickLang();
    if (target !== 'en' && LANGS.includes(target)) {
      try { if (document.referrer) sessionStorage.setItem(KEY + '.ref', document.referrer); } catch (e) {}
      location.replace(pathOf(target) + location.search);
      return;
    }
  }
  applyTheme();
  buildBoard();
  bind();
  const lang = LANGS.includes(pageLang) ? pageLang : 'en';
  applyLang(lang);
  showPlay();
  let saved = null;
  try { saved = JSON.parse(fetchStored(STATE_KEY)); } catch (e) {}
  if (WEEK) {
    if (saved && saved.w !== WEEK) saved = null;
  } else if (DAILY) {
    dailyDate = ARCHIVE_DATE || localDate();
    if (saved && saved.d !== dailyDate) saved = null;
  }
  game.load(saved);
  meta = saved && saved.a ? { t: +saved.a.t || now(), d: !!saved.a.d } : { t: now(), d: game.solved };
  loadHalves();
  const shared = DAILY ? null : sharedPuzzle();
  if (shared && game.active && !game.solved && game.history.length) pendingShared = shared;
  else if (shared) {
    startShared(shared);
    dropSharedQuery();
  }
  if (game.active) game.rating = engine.rate(game.given);
  menuOpen = !game.active || !!pendingShared;
  if (game.active && !game.solved && !pendingShared && !document.hidden && document.hasFocus()) game.resume(now());
  render();
  startTimer();
  if (pendingShared) openDialog('shared');
  if (DAILY && game.active && game.solved) fetchCompare(0);
  if (WEEK) loadWeekly().then(puzzle => {
    if (!puzzle) location.replace(DAILY_PATH);
    else render();
  });
  registerWorker();
  openEvent(lang);
}

init();
})();
