function render() {
  renderBoard();
  renderMenu();
}

function bind() {
  bindInput();
  bindMenu();
  bindSettings();
  bindArchive();
  bindKeyboard();
  bindShare();
  bindStats();
  bindLanguage();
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

function init() {
  const pageLang = document.documentElement.lang;
  if (location.pathname === '/') {
    const target = pickLang();
    if (target !== 'en' && LANGS.includes(target)) {
      try { if (document.referrer) sessionStorage.setItem(KEY + '.ref', document.referrer); } catch (e) {}
      location.replace(pathOf(target) + location.search + location.hash);
      return;
    }
  }
  applyTheme();
  buildBoard();
  bind();
  const lang = LANGS.includes(pageLang) ? pageLang : 'en';
  applyLang(lang);
  showPlay();
  labelGames();
  let saved = null;
  try { saved = JSON.parse(fetchStored(STATE_KEY)); } catch (e) {}
  if (WEEK) {
    if (saved && saved.w !== WEEK) {
      stashOtherDay(saved);
      saved = null;
    }
  } else if (DAILY) {
    dailyDate = ARCHIVE_DATE || localDate();
    if (saved && saved.d !== dailyDate) {
      stashOtherDay(saved);
      saved = null;
    }
  }
  game.load(saved);
  meta = saved && saved.a ? { t: +saved.a.t || now(), d: !!saved.a.d } : { t: now(), d: game.solved };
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
