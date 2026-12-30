const STATE_KEY = WEEK ? KEY + '.weekly' : ARCHIVE_DATE ? KEY + '.archive' : DAILY ? KEY + '.daily' : KEY;
const HALF_KEY = KEY + '.half';
const DAILY_HALVES = 40;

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

function halfKey(level) {
  return HALF_KEY + (DAILY ? '.' + puzzleId() + '.' : '') + level;
}

function playingHalf() {
  return game.active && !game.over();
}

function halfLevel(saved) {
  const probe = new Game();
  return saved && probe.load(saved) && probe.active && !probe.over() ? probe.level : -1;
}

function hasHalf(level) {
  return (playingHalf() && game.level === level) || halfLevel(readJson(halfKey(level))) === level;
}

function dropHalf(level) {
  dropStored(halfKey(level));
}

function dropOldestDaily(kept) {
  let keys = [];
  try { keys = Object.keys(localStorage).filter(k => k.startsWith(HALF_KEY + '.')); } catch (e) {}
  if (keys.length > DAILY_HALVES) dropStored(keys.filter(k => k !== kept).sort()[0]);
}

function putHalf(key, saved) {
  store(key, JSON.stringify(saved));
  if (key.startsWith(HALF_KEY + '.')) dropOldestDaily(key);
}

function stashHalf() {
  if (playingHalf()) putHalf(halfKey(game.level), Object.assign(game.save(now()), { a: meta }));
}

function stashOtherDay(saved) {
  const level = halfLevel(saved), id = saved && (saved.w ? 'w' + saved.w : saved.d ? 'd' + saved.d : '');
  if (level >= 0 && id) putHalf(HALF_KEY + '.' + id + '.' + level, saved);
}

function resumeHalf(level) {
  if (generating) return;
  if (playingHalf() && game.level === level) {
    dialog = '';
    closeMenu();
    return;
  }
  const saved = readJson(halfKey(level));
  if (halfLevel(saved) !== level) {
    dropHalf(level);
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
  dropHalf(level);
  menuOpen = false;
  game.resume(now());
  save();
  render();
  startTimer();
  focusCell();
}
