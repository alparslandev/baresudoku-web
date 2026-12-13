'use strict';
const fs = require('fs');
const path = require('path');
const { Sudoku, TECH_BASE, TECH_COUNT, LEVELS } = require('../src/engine.js');

const SEED = 20261213;
const PER_LEVEL = +(process.argv[2] || 2000);
const OUT = process.argv[3] || path.join(__dirname, '..', 'src', 'sample.json');

function quantile(sorted, p) {
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

function spread(values) {
  const sorted = values.slice().sort((a, b) => a - b);
  return { min: sorted[0], low: quantile(sorted, 0.1), median: quantile(sorted, 0.5), high: quantile(sorted, 0.9), max: sorted[sorted.length - 1] };
}

function solvePath(engine, puzzle) {
  const used = new Uint8Array(TECH_COUNT);
  let hardest = 0;
  engine.load(puzzle);
  while (!engine.complete()) {
    if (engine.stuck()) throw new Error('stuck ' + puzzle.join(''));
    const t = engine.step();
    if (t < 0) throw new Error('unsolved ' + puzzle.join(''));
    used[t] = 1;
    if (TECH_BASE[t] > TECH_BASE[hardest]) hardest = t;
  }
  return { used, hardest };
}

function weeklyRatings(engine) {
  const weekly = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'weekly.json'), 'utf8'));
  const ratings = Object.values(weekly).map(text => engine.rate(Array.from(text, Number)));
  return { min: Math.min(...ratings), max: Math.max(...ratings) };
}

const engine = new Sudoku();
const weekly = weeklyRatings(engine);
engine.seed(SEED);
const levels = [];
for (let level = 0; level < LEVELS; level++) {
  const givens = [], ratings = [];
  const used = new Array(TECH_COUNT).fill(0), hardest = new Array(TECH_COUNT).fill(0);
  for (let i = 0; i < PER_LEVEL; i++) {
    const puzzle = engine.generate(level);
    const rating = engine.rating;
    const solved = solvePath(engine, puzzle);
    givens.push(puzzle.filter(v => v > 0).length);
    ratings.push(rating);
    for (let id = 0; id < TECH_COUNT; id++) used[id] += solved.used[id];
    hardest[solved.hardest]++;
  }
  levels.push({ givens: spread(givens), rating: spread(ratings), used, hardest });
}
fs.writeFileSync(OUT, JSON.stringify({ seed: SEED, perLevel: PER_LEVEL, base: TECH_BASE, weekly, levels }) + '\n');
