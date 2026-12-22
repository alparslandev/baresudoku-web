let downCell = -1;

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

function bindInput() {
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
}
