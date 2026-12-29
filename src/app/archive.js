let archiveMonth = '';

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
  const daily = readLog(LOG_KEY), later = readLog(ARCHIVE_LOG_KEY), clean = readLog(CLEAN_LOG_KEY);
  let done = 0;
  const current = WEEK ? '' : dailyDate;
  const days = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= days; day++) {
    const date = dateKey(new Date(year, month, day));
    const open = date >= ARCHIVE_FIRST && date <= today;
    const solved = solvedLevels(date, daily, later);
    if (solved.length) done++;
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
      dots.textContent = clean[date] ? '\u2605' : '\u2713';
      el.appendChild(dots);
    }
    grid.appendChild(el);
  }
  $('month-name').textContent += ' \u00b7 ' + done + '/' + days;
}

function shiftMonth(delta) {
  const d = new Date(+archiveMonth.slice(0, 4), +archiveMonth.slice(5, 7) - 1 + delta, 1);
  archiveMonth = dateKey(d).slice(0, 7);
  renderArchive();
}

function bindArchive() {
  $('archive-btn').addEventListener('click', () => openDialog('archive'));
  $('archive-back').addEventListener('click', closeDialog);
  $('month-prev').addEventListener('click', () => shiftMonth(-1));
  $('month-next').addEventListener('click', () => shiftMonth(1));
}
