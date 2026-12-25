const EASY_CLUES = 37;
let pendingShared = null;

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
  return r >= MASTER_RATING ? 4 : order >= 3 ? 3 : order >= 1 ? 2 : clues >= EASY_CLUES ? 0 : 1;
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

function bindShare() {
  $('shared-play').addEventListener('click', acceptShared);
  $('shared-back').addEventListener('click', declineShared);
  $('share-btn').addEventListener('click', share);
  $('share-puzzle-btn').addEventListener('click', sharePuzzle);
}
