const STATE_KEY = WEEK ? KEY + '.weekly' : ARCHIVE_DATE ? KEY + '.archive' : DAILY ? KEY + '.daily' : KEY;
const HALF_KEY = KEY + '.half';
const halves = [];

function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function dropStored(k) { try { localStorage.removeItem(k); } catch (e) {} }
function fetchStored(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

function readJson(key) {
  try { return JSON.parse(fetchStored(key)); } catch (e) { return null; }
}

function readLog(key) {
  const log = readJson(key);
  return log && typeof log === 'object' && !Array.isArray(log) ? log : {};
}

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
