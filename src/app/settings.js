const TIMER_KEY = KEY + '.timer';
let showTimer = fetchStored(TIMER_KEY) !== '0';
const THEMES = 8, PAPER = 4, FULL_THEMES = { 4: '#f3e9d2', 5: '#101a2e', 6: '#e8ecdc', 7: '#f9e9ee' }, THEME_KEY = KEY + '.theme';
let theme = Math.max(0, Math.min(THEMES - 1, parseInt(fetchStored(THEME_KEY), 10) || 0));

function applyTheme() {
  const root = document.documentElement;
  if (theme) root.dataset.theme = theme;
  else delete root.dataset.theme;
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => {
    if (!m.dataset.base) m.dataset.base = m.content;
    m.content = FULL_THEMES[theme] || m.dataset.base;
  });
  document.querySelectorAll('#theme-row button').forEach(b => {
    const on = +b.dataset.theme === theme;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function themeName(k) {
  return strings[k < 5 ? S_THEME_NAME + k : S_THEME_LATER + k - 5];
}

function bindSettings() {
  $('errors-btn').addEventListener('click', () => { game.showErrors = !game.showErrors; save(); render(); });
  $('limit-btn').addEventListener('click', () => { game.limited = !game.limited; save(); render(); });
  $('timer-btn').addEventListener('click', () => {
    showTimer = !showTimer;
    store(TIMER_KEY, showTimer ? '1' : '0');
    render();
  });
  document.querySelectorAll('#theme-row button').forEach(b => b.addEventListener('click', () => {
    theme = +b.dataset.theme;
    store(THEME_KEY, String(theme));
    applyTheme();
  }));
}
