let timer = 0;
let idle = false;

function pausedGame() {
  return game.active && !game.over() && !game.running;
}

function mistakesLine() {
  return strings[S_MISTAKES] + ': ' + game.mistakes + '/' + MISTAKE_LIMIT;
}

function renderTime() {
  $('time').textContent = game.active && !generating && showTimer ? clock(game.time(now())) : '';
  $('time').classList.toggle('paused', pausedGame() && !menuOpen && !generating);
  const lives = $('lives');
  lives.hidden = !game.active || generating || !game.limited;
  lives.textContent = Array.from({ length: MISTAKE_LIMIT }, (_, i) => i < MISTAKE_LIMIT - game.mistakes ? '\u2665\uFE0E' : '\u2661').join('');
  lives.setAttribute('aria-label', mistakesLine());
}

function tick() {
  if (game.running && Awake.expired(now())) {
    idle = true;
    game.pause(now());
    stopTimer();
    save();
  } else if (game.running) Awake.hold();
  renderTime();
}

function activity() {
  Awake.input(now());
  if (!idle && (!pausedGame() || menuOpen || generating)) return;
  idle = false;
  resumeIfAllowed();
}

function resumeIfAllowed() {
  if (pausedGame() && !menuOpen && !generating && !idle && !document.hidden && document.hasFocus()) {
    game.resume(now());
    startTimer();
  }
  renderTime();
}

function startTimer() {
  stopTimer();
  if (!game.running) return;
  timer = setInterval(tick, 1000);
  Awake.hold();
}

function stopTimer() {
  if (timer) clearInterval(timer);
  timer = 0;
  Awake.release();
}

function bindTimer() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      game.pause(now());
      stopTimer();
      save();
    } else resumeIfAllowed();
  });
  window.addEventListener('blur', () => {
    game.pause(now());
    stopTimer();
    save();
    renderTime();
  });
  window.addEventListener('focus', resumeIfAllowed);
  for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel']) document.addEventListener(type, activity, { passive: true });
}
