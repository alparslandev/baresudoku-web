function labelGames() {
  $('games-title').textContent = strings[S_MORE_GAMES];
  if (document.documentElement.lang === 'tr') $('game-cat').querySelector('strong').textContent = 'Kedi Yapmadı';
}
