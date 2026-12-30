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
const S_RESUME = S_THEME_NAME + 7, S_SETTINGS = S_RESUME + 1, S_THEME_LATER = S_RESUME + 2, S_FINISH = S_RESUME + 5, S_REDO = S_RESUME + 6, S_MORE_GAMES = S_RESUME + 7;

const GLYPHS = {
  heart: 'M12 20.96C9.44 19.04 2.08 14.24 2.08 8.8C2.08 4.96 4.96 2.72 7.84 2.72C9.92 2.72 11.52 4 12 5.6C12.48 4 14.08 2.72 16.16 2.72C19.04 2.72 21.92 4.96 21.92 8.8C21.92 14.24 14.56 19.04 12 20.96Z',
  plus: 'M12 2.72L12 21.28M2.72 12L21.28 12',
  play: 'M6.88 3.04L20.96 12L6.88 20.96Z',
  chart: 'M2.08 21.6L21.92 21.6M6.24 17.76L6.24 12.96M12 17.76L12 3.04M17.76 17.76L17.76 8.48',
  calendar: 'M2.72 5.28L21.28 5.28L21.28 21.6L2.72 21.6ZM2.72 10.4L21.28 10.4M7.52 1.76L7.52 7.2M16.48 1.76L16.48 7.2M15.84 16.32L15.84 16.32',
  gear: 'M18.8 10.18L21.95 10.42L21.95 13.58L18.8 13.82L18.1 15.52L20.16 17.92L17.92 20.16L15.52 18.1L13.82 18.8L13.58 21.95L10.42 21.95L10.18 18.8L8.48 18.1L6.08 20.16L3.84 17.92L5.9 15.52L5.2 13.82L2.05 13.58L2.05 10.42L5.2 10.18L5.9 8.48L3.84 6.08L6.08 3.84L8.48 5.9L10.18 5.2L10.42 2.05L13.58 2.05L13.82 5.2L15.52 5.9L17.92 3.84L20.16 6.08L18.1 8.48ZM9.28 12a2.72 2.72 0 1 0 5.44 0a2.72 2.72 0 1 0 -5.44 0',
  back: 'M15.2 3.68L6.88 12L15.2 20.32',
  share: 'M8.16 9.44L4 9.44L4 21.92L20 21.92L20 9.44L15.84 9.44M12 15.52L12 1.76M8 5.6L12 1.76L16 5.6',
  download: 'M12 2.08L12 15.2M6.4 9.6L12 15.2L17.6 9.6M3.2 21.6L20.8 21.6',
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

function fill(text, values) {
  return String(text).replace(/\{([a-z]+)\}/g, (m, key) => (key in values ? String(values[key]) : m));
}

function levelName(level) {
  return strings[level < 4 ? level : S_MASTER];
}

function levelText() {
  const name = levelName(game.level);
  return game.rating > 0 ? name + ' ' + ratingFormat.format(game.rating / 10) : name;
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
