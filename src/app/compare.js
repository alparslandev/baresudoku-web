let compare = null;

function timeBucket(s) {
  return s < 600 ? s - s % 15 : s < 3600 ? s - s % 60 : s - s % 300;
}

function compareLines() {
  if (!compare || compare.id !== puzzleId() || compare.level !== game.level) return [];
  const lines = [fill(strings[S_SOLVERS], { n: countFormat.format(compare.n) }), strings[S_AVERAGE] + ': ' + clock(compare.avg * 1000)];
  if (compare.p >= 0) lines.push(fill(strings[S_FASTER], { p: countFormat.format(compare.p) }));
  return lines;
}

function fetchCompare(delay) {
  const id = puzzleId();
  if (!id || !game.active || !game.solved || typeof fetch !== 'function') return;
  const level = game.level;
  const mine = Math.floor(game.time(now()) / 1000);
  setTimeout(() => {
    fetch('/api/p?id=' + id).then(r => (r.ok ? r.json() : null)).then(data => {
      const l = data && data.levels && data.levels[(WEEK ? 'w' : 'd') + level];
      if (!l || !(l.n > 0)) return;
      const bucket = timeBucket(mine);
      let slower = 0, same = 0;
      for (const [b, n] of Object.entries(l.h || {})) {
        if (+b > bucket) slower += n;
        else if (+b === bucket) same += n;
      }
      const others = l.n - 1;
      const p = others > 0 ? Math.min(100, Math.round(100 * (slower + Math.max(0, same - 1) / 2) / others)) : -1;
      compare = { id, level, n: l.n, avg: Math.round(l.s / l.n), p };
      render();
    }).catch(() => {});
  }, delay);
}
