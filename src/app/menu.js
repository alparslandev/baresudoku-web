let menuOpen = false;
let dialog = '';

function focusPanel() {
  const first = $('panel').querySelector('button:not([hidden])');
  if (first) first.focus();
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

function renderMenu() {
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
    const best = solved ? bestBefore(game.level, loadStats().levels[game.level].b) : 0;
    if (best) lines.push(strings[S_BEST] + ': ' + clock(best * 1000));
    if (solved) lines.push(game.limited ? mistakesLine() : strings[S_MISTAKES] + ': ' + game.slips);
    if (solved) lines.push(...compareLines());
    $('panel-sub').textContent = lines.join('\n');
    $('share-btn').hidden = !solved;
    $('panel').classList.toggle('card', solved && !menuOpen);
    $('panel').classList.toggle('ended', game.active && game.over());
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

function bindMenu() {
  $('menu-btn').addEventListener('click', openMenu);
  $('overlay').addEventListener('click', e => { if (e.target === $('overlay')) closeMenu(); });
  document.querySelectorAll('#levels [data-level]').forEach(b => b.addEventListener('click', () => startGame(+b.dataset.level)));
  document.querySelectorAll('#levels [data-resume]').forEach(b => b.addEventListener('click', () => resumeHalf(+b.dataset.resume)));
  $('settings-btn').addEventListener('click', () => openDialog('settings'));
  $('new-btn').addEventListener('click', () => openDialog('levels'));
  $('levels-back').addEventListener('click', closeDialog);
  $('settings-back').addEventListener('click', closeDialog);
  $('cancel-btn').addEventListener('click', closeMenu);
  $('restart-btn').addEventListener('click', restartGame);
}
