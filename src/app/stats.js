const STATS_KEY = KEY + '.stats';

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

let priorBest = null;

function bestBefore(level, stored) {
  return priorBest && priorBest.level === level ? priorBest.b : stored;
}

function recordSolved(level, seconds) {
  const stats = loadStats();
  const l = stats.levels[level];
  l.s++;
  l.t += seconds;
  priorBest = { level, b: l.b };
  if (!l.b || seconds < l.b) l.b = seconds;
  store(STATS_KEY, JSON.stringify(stats));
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

function bindStats() {
  $('stats-btn').addEventListener('click', () => openDialog('stats'));
  $('stats-back').addEventListener('click', closeDialog);
}
