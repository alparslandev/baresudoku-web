const fs = require('fs');
const path = require('path');
const { Sudoku } = require('../src/engine.js');

const PER_LEVEL = 60;
const SEED = 20261225;
const NAMES = ['easy', 'medium', 'hard', 'expert', 'master'];

const pool = {};
NAMES.forEach((name, level) => {
  const engine = new Sudoku();
  engine.seed(SEED * 8 + level + 1 | 0);
  pool[name] = Array.from({ length: PER_LEVEL }, () => {
    const puzzle = Array.from(engine.generate(level)).join('');
    return { puzzle, rating: engine.rating / 10 };
  });
});
fs.writeFileSync(path.join(__dirname, '..', 'src', 'pool.json'), JSON.stringify(pool) + '\n');
console.log(NAMES.map(name => name + ' ' + pool[name].length).join(', '));
