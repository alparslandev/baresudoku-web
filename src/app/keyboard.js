const SHORTCUTS = [['1-9', S_ENTER], ['\u2190 \u2191 \u2192 \u2193', S_MOVE], ['Backspace, 0', S_UNDO + 1], ['N', S_UNDO + 2], ['F', S_UNDO + 3], ['U, Ctrl+Z', S_UNDO], ['Shift+U, Ctrl+Y', S_REDO], ['H', S_UNDO + 4], ['C', S_COLOR], ['Esc', S_MENU], ['?', S_SHORTCUTS]];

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

function move(key) {
  let i = game.selected < 0 ? 0 : game.selected;
  if (key === 'ArrowLeft') i = ROW[i] * 9 + (COL[i] + 8) % 9;
  else if (key === 'ArrowRight') i = ROW[i] * 9 + (COL[i] + 1) % 9;
  else if (key === 'ArrowUp') i = ((ROW[i] + 8) % 9) * 9 + COL[i];
  else i = ((ROW[i] + 1) % 9) * 9 + COL[i];
  selectCell(i);
  focusCell();
}

function bindKeyboard() {
  $('keys-btn').addEventListener('click', () => openDialog('keys'));
  $('keys-back').addEventListener('click', closeDialog);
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
}
