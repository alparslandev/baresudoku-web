const KEY = 'baresudoku';
const $ = id => document.getElementById(id);
const now = () => Date.now();
const engine = new Sudoku();
const game = new Game();
const L = JSON.parse($('i18n').textContent);
const QUERY = new URLSearchParams(location.search);
const PUZZLE_QUERY = QUERY.has('p') ? QUERY : new URLSearchParams(location.hash.slice(1));
let strings = L.s;
