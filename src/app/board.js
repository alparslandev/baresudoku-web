const cells = [], noteSpans = [], keyButtons = [], toolButtons = [];
const SOLVER_PATH = L.solver || '';

const rowButton = document.createElement('button');
rowButton.type = 'button';
rowButton.id = 'row-act';
rowButton.addEventListener('click', () => act('row'));
$('msg').addEventListener('click', e => { if (e.target === e.currentTarget && rowAction()) act('row'); });

function buildBoard() {
  const board = $('board');
  let row = null;
  for (let i = 0; i < 81; i++) {
    if (i % 9 === 0) {
      row = document.createElement('div');
      row.className = 'row';
      row.setAttribute('role', 'row');
      board.appendChild(row);
    }
    const cell = document.createElement('div');
    cell.dataset.i = i;
    cell.setAttribute('role', 'gridcell');
    cell.tabIndex = -1;
    const v = document.createElement('span');
    v.className = 'v';
    const n = document.createElement('div');
    n.className = 'n';
    const spans = [];
    for (let d = 1; d <= 9; d++) {
      const s = document.createElement('span');
      n.appendChild(s);
      spans.push(s);
    }
    cell.append(v, n);
    row.appendChild(cell);
    cells.push(cell);
    noteSpans.push(spans);
  }
  const keys = $('keys');
  for (let d = 1; d <= 9; d++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.digit = d;
    b.innerHTML = d + '<small></small>';
    b.setAttribute('aria-label', d);
    keys.appendChild(b);
    keyButtons.push(b);
  }
  document.querySelectorAll('#tools button').forEach(b => toolButtons.push(b));
}

function noteList(notes) {
  const list = [];
  for (let d = 1; d <= 9; d++) if (notes & bit(d)) list.push(d);
  return list.join(' ');
}

function cellLabel(i, v, notes, corner, wrong) {
  const parts = [];
  if (v) parts.push(wrong ? v + ', ' + strings[S_WRONG] : '');
  else {
    if (notes) parts.push(strings[S_UNDO + 2] + ' ' + noteList(notes));
    if (corner) parts.push(strings[S_CORNER] + ' ' + noteList(corner));
  }
  if (game.color[i]) parts.push(strings[S_COLOR] + ' ' + game.color[i]);
  return parts.filter(p => p).join(', ');
}

function focusCell() {
  const i = game.selected >= 0 ? game.selected : 40;
  cells[i].focus({ preventScroll: true });
}

function hintMessage() {
  if (game.hintKind === HINT_WRONG) return strings[S_WRONG];
  const u = game.hintUnit;
  let s = strings[u === 0 ? S_ROW : u === 1 ? S_COL : u === 2 ? S_BOX : S_NAKED].replace('#', game.hintDigit);
  const t = game.hintTech;
  if (t > 0) s += ' (' + strings[t < 7 ? S_TECH + t - 1 : S_TECH_EXTRA + t - 7] + ')';
  return s;
}

function rowAction() {
  if (!game.active || game.over() || generating || game.hintActive()) return '';
  if (game.finishable()) return 'finish';
  return game.canRedo() ? 'redo' : '';
}

function renderBoard() {
  $('level').textContent = generating ? levelName(pendingLevel) : game.active ? levelText() : '';
  renderTime();
  const sel = game.selected;
  const selValue = (sel >= 0 && game.active ? game.value[sel] : 0) || game.sticky;
  const selBit = selValue ? bit(selValue) : 0;
  const hintOn = game.active && game.hintActive();
  const crossOn = hintOn && game.hintKind === HINT_PLACE;
  const focus = crossOn && game.hintUnit <= 2 ? game.hintUnit : -1;
  for (let i = 0; i < 81; i++) {
    const cell = cells[i];
    const v = game.active && !generating ? game.value[i] : 0;
    const notes = game.active && !generating ? game.notes[i] : 0;
    const corner = game.active && !generating ? game.corner[i] : 0;
    let cls = 'c c' + COL[i] + ' r' + ROW[i];
    if (game.active && !generating) {
      if (i === sel) cls += ' sel';
      else if (selValue && (v === selValue || (!v && ((notes | corner) & selBit)))) cls += ' same';
      else if (sel >= 0 && (focus === 0 ? ROW[i] === ROW[sel] : focus === 1 ? COL[i] === COL[sel] : focus === 2 ? BOX[i] === BOX[sel] : ROW[i] === ROW[sel] || COL[i] === COL[sel] || BOX[i] === BOX[sel])) cls += ' unit';
      if (game.color[i]) cls += ' k' + game.color[i];
      if (game.given[i]) cls += ' given';
      if (v && (game.conflict(i) || game.wrong(i))) cls += ' wrong';
    }
    cell.className = cls;
    cell.setAttribute('aria-selected', i === sel ? 'true' : 'false');
    cell.tabIndex = i === (sel >= 0 ? sel : 40) ? 0 : -1;
    const label = game.active && !generating ? cellLabel(i, v, notes, corner, cls.includes(' wrong')) : '';
    if (label) cell.setAttribute('aria-label', (v ? v + ', ' : '') + label);
    else cell.removeAttribute('aria-label');
    cell.firstChild.textContent = v ? v : '';
    const spans = noteSpans[i];
    const cross = crossOn ? game.hintCross[i] : 0;
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      const on = !v && ((notes | corner | cross) & b);
      spans[d - 1].textContent = on ? d : '';
      spans[d - 1].className = !on ? '' : (cross & b) ? 'x' : ((corner & b) ? 'cn' : '') + (d === selValue ? ' same' : '');
    }
  }
  const msg = $('msg');
  msg.className = '';
  const row = rowAction();
  if (generating) msg.textContent = strings[S_PREPARING];
  else if (row) {
    if (msg.childNodes.length !== 1 || msg.firstChild !== rowButton) msg.replaceChildren(rowButton);
    rowButton.textContent = strings[row === 'finish' ? S_FINISH : S_REDO];
    rowButton.className = row;
  }
  else if (hintOn) {
    if (game.hintKind === HINT_WRONG) {
      msg.className = 'bad';
      msg.textContent = hintMessage();
    } else {
      msg.textContent = '';
      const line = document.createElement('span');
      line.append(hintMessage());
      if (SOLVER_PATH) {
        const a = document.createElement('a');
        a.href = SOLVER_PATH + '#p=' + game.value.join('');
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = strings[S_EXPLAIN];
        line.appendChild(a);
      }
      line.appendChild(document.createElement('br'));
      const small = document.createElement('small');
      small.textContent = strings[S_AGAIN];
      line.appendChild(small);
      msg.appendChild(line);
    }
  } else msg.textContent = '';
  const playable = game.active && !game.over() && !generating;
  if (!playable) colorMode = false;
  toolButtons.forEach((b, i) => {
    b.disabled = !playable || (i === 0 && !game.history.length);
    b.classList.toggle('on', playable && ((i === 2 && game.noteMode) || (i === 4 && hintOn && game.hintKind === HINT_PLACE) || (i === 5 && colorMode)));
    if (i === 2) {
      b.setAttribute('aria-pressed', playable && game.noteMode ? 'true' : 'false');
      b.classList.toggle('corner', playable && game.cornerMode);
      b.querySelector('span').textContent = strings[game.noteMode && game.cornerMode ? S_CORNER : S_UNDO + 2];
    }
    if (i === 5) b.setAttribute('aria-pressed', colorMode ? 'true' : 'false');
  });
  keyButtons.forEach((b, i) => {
    const left = game.active && !generating ? Math.max(0, game.remaining(i + 1)) : 9;
    const swatch = colorMode && i < 6;
    b.className = swatch ? 'swatch k' + (i + 1) : colorMode && i === 6 ? 'clear' : '';
    const on = colorMode ? i <= 6 && game.brush === (i < 6 ? i + 1 : 0) : i + 1 === game.sticky;
    b.disabled = !playable || (colorMode ? i > 6 : left === 0);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', swatch ? strings[S_COLOR] + ' ' + (i + 1) : colorMode && i === 6 ? strings[S_UNDO + 1] : String(i + 1));
    b.firstChild.textContent = colorMode && i === 6 ? '\u00d7' : String(i + 1);
    b.lastChild.textContent = !colorMode && left > 0 ? left : '';
  });
}
