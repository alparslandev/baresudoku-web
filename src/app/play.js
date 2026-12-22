let generating = false;
let pendingLevel = 0;
let meta = { t: 0, d: false };
let colorMode = false;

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
