const SHORTCUTS = [['1-9', S_ENTER], ['\u2190 \u2191 \u2192 \u2193', S_MOVE], ['Backspace, 0', S_UNDO + 1], ['N', S_UNDO + 2], ['F', S_UNDO + 3], ['U, Ctrl+Z', S_UNDO], ['Shift+U, Ctrl+Y', S_REDO], ['H', S_UNDO + 4], ['C', S_COLOR], ['Esc', S_MENU], ['?', S_SHORTCUTS]];
let dialog = '';
let colorMode = false;
let pendingShared = null;
let menuOpen = false;
let generating = false;
let downCell = -1;
let meta = { t: 0, d: false };

function focusPanel() {
  const first = $('panel').querySelector('button:not([hidden])');
  if (first) first.focus();
}

function render() {
  renderBoard();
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
  bindSettings();
  bindArchive();
  $('keys-btn').addEventListener('click', () => openDialog('keys'));
  $('keys-back').addEventListener('click', closeDialog);
  $('settings-btn').addEventListener('click', () => openDialog('settings'));
  $('new-btn').addEventListener('click', () => openDialog('levels'));
  $('levels-back').addEventListener('click', closeDialog);
  $('settings-back').addEventListener('click', closeDialog);
  $('shared-play').addEventListener('click', acceptShared);
  $('shared-back').addEventListener('click', declineShared);
  $('cancel-btn').addEventListener('click', closeMenu);
  $('restart-btn').addEventListener('click', restartGame);
  $('share-btn').addEventListener('click', share);
  $('share-puzzle-btn').addEventListener('click', sharePuzzle);
  bindStats();
  bindLanguage();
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
  bindTimer();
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
