const DAILY = L.mode === 'daily';
const DAILY_PATH = L.daily || '';
const WEEKS = L.weekly || null;
const ARCHIVE_FIRST = '2025-01-01';
const WEEK = DAILY ? weekParam(QUERY.get('w')) : '';
const ARCHIVE_DATE = DAILY && !WEEK ? archiveParam(QUERY.get('d')) : '';
const LOG_KEY = KEY + '.dailyLog';
const ARCHIVE_LOG_KEY = KEY + '.archiveLog';
const WEEKLY_LOG_KEY = KEY + '.weeklyLog';
const CLEAN_LOG_KEY = KEY + '.cleanLog';
let dailyDate = '';
let weeklyPuzzle = null;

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

function dailySeed(date, level) {
  return ((+date.slice(0, 4) * 10000 + +date.slice(5, 7) * 100 + +date.slice(8, 10)) * 8 + level + 1) | 0;
}

function dateText() {
  return dateFormat.format(parseDate(dailyDate));
}

function dailyStreak() {
  const log = Object.assign(readLog(ARCHIVE_LOG_KEY), readLog(LOG_KEY));
  let day = localDate();
  if (!log[day]) day = dayShift(day, -1);
  let n = 0;
  while (log[day]) {
    n++;
    day = dayShift(day, -1);
  }
  return n;
}

function storeLog(key, log) {
  const keys = Object.keys(log).sort();
  while (keys.length > 800) delete log[keys.shift()];
  store(key, JSON.stringify(log));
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
  storeLog(key, log);
  if (WEEK || game.assisted || game.slips) return;
  const clean = readLog(CLEAN_LOG_KEY);
  clean[dailyDate] = 1;
  storeLog(CLEAN_LOG_KEY, clean);
}

function puzzleId() {
  return WEEK ? 'w' + WEEK : DAILY ? 'd' + dailyDate : '';
}

function loadWeekly() {
  return fetch('/weekly.json').then(r => (r.ok ? r.json() : null)).then(data => {
    const text = data && data[WEEK];
    if (typeof text !== 'string' || !/^[0-9]{81}$/.test(text)) return null;
    weeklyPuzzle = Array.from(text, Number);
    return weeklyPuzzle;
  }).catch(() => null);
}
