import definitions from './tools.json';
import pool from '../src/pool.json';
import { InvalidToolInput } from './agents/mcp.js';
import { resultsMarkdown, searchPages } from './agents/search.js';
import { MASTER_RATING, PEERS, Sudoku, bit, createExplainer, singles, techniques, texts } from './generated/engine.js';

const MAX_STEPS = 400;
const FEWEST_GIVENS = 17;
const EASY_GIVENS = 37;
const LEVELS = ['Easy', 'Medium', 'Hard', 'Expert', 'Master'];

const cellName = cell => `r${Math.floor(cell / 9) + 1}c${(cell % 9) + 1}`;
const textResult = text => ({ content: [{ type: 'text', text }] });

function gridOf(input) {
  if (typeof input !== 'string') throw new InvalidToolInput('puzzle must be a string of 81 characters.');
  const characters = input.replace(/[^0-9.]/g, '');
  if (characters.length !== 81) throw new InvalidToolInput(`puzzle must have 81 digits or dots, this one has ${characters.length}. Write 0 or . for an empty cell.`);
  return Array.from(characters, character => Number(character === '.' ? 0 : character));
}

function clashOf(grid) {
  for (let cell = 0; cell < 81; cell++) {
    if (!grid[cell]) continue;
    for (const peer of PEERS[cell]) if (grid[peer] === grid[cell]) return [cell, peer];
  }
  return null;
}

function requireOneSolution(engine, grid) {
  const clash = clashOf(grid);
  if (clash) throw new InvalidToolInput(`The grid has the digit ${grid[clash[0]]} twice in one row, column or box: ${clash.map(cellName).join(' and ')}. Check the digits.`);
  const givens = grid.filter(Boolean).length;
  if (givens < FEWEST_GIVENS) throw new InvalidToolInput(`The grid has ${givens} digits. A Sudoku needs at least ${FEWEST_GIVENS} to have one solution.`);
  const solutions = engine.countSolutions(grid, 2);
  if (solutions === 0) throw new InvalidToolInput('The grid has no solution. At least one digit is wrong.');
  if (solutions > 1) throw new InvalidToolInput('The grid has more than one solution, so logic alone cannot finish it. Check the digits.');
}

function removedCandidates(engine, values, candidates) {
  const removed = [];
  for (let cell = 0; cell < 81; cell++) {
    if (values[cell] || engine.lv[cell]) continue;
    const gone = candidates[cell] & ~engine.lc[cell];
    for (let digit = 1; digit <= 9; digit++) if (gone & bit(digit)) removed.push([cell, digit]);
  }
  return removed;
}

function techniqueOf(engine, technique) {
  const { name, family = name, guide } = technique === 0 ? singles[engine.stepUnit] : techniques[technique];
  return { name: name.replace('#', engine.stepDigit), family, guide };
}

function* stepsOf(engine, grid) {
  const explainer = createExplainer(texts, 'en');
  const removedAt = new Uint16Array(729);
  engine.tracing = true;
  engine.load(grid);
  for (let number = 1; number <= MAX_STEPS && !engine.complete(); number++) {
    const values = Array.from(engine.lv);
    const candidates = Array.from(engine.lc);
    const technique = engine.step();
    if (technique < 0) return;
    const cell = values.findIndex((value, i) => !value && engine.lv[i]);
    const digit = cell < 0 ? 0 : engine.lv[cell];
    const removed = cell < 0 ? removedCandidates(engine, values, candidates) : [];
    const explained = explainer.explain({ t: technique, engine, unit: engine.stepUnit, cell, d: digit, values, cands: candidates, elim: removed, removedAt, rating: engine.stepRating });
    for (const [at, d] of removed) removedAt[at * 9 + d - 1] ||= number;
    yield { number, technique, ...techniqueOf(engine, technique), rating: engine.stepRating / 10, cell, digit, removed, reasons: explained ? explained.lines.filter(Boolean) : [] };
  }
}

function outcomeOf({ cell, digit, removed }) {
  if (cell >= 0) return `${cellName(cell)} is ${digit}`;
  const cells = new Map();
  for (const [at, d] of removed) cells.set(at, [...(cells.get(at) ?? []), d]);
  return `remove ${[...cells].map(([at, digits]) => `${digits.join(', ')} from ${cellName(at)}`).join('; ')}`;
}

function levelOf(engine, grid) {
  const rating = engine.rate(grid);
  const order = engine.rateOrder;
  const givens = grid.filter(Boolean).length;
  const level = rating >= MASTER_RATING ? 4 : order >= 3 ? 3 : order >= 1 ? 2 : givens >= EASY_GIVENS ? 0 : 1;
  return { name: LEVELS[level], rating: rating / 10 };
}

function board(digits) {
  const rows = [];
  for (let row = 0; row < 9; row++) {
    const line = digits.slice(row * 9, row * 9 + 9).map(digit => digit || '.');
    rows.push([line.slice(0, 3), line.slice(3, 6), line.slice(6)].map(part => part.join(' ')).join(' | '));
    if (row === 2 || row === 5) rows.push('------+-------+------');
  }
  return ['```', ...rows, '```'].join('\n');
}

const techniqueLink = (site, { name, guide }) => (guide ? `[${name}](${site.url}/techniques/${guide}/)` : name);

function puzzleLinks(site, grid) {
  const puzzle = grid.join('');
  return [`- Play it: ${site.url}/?p=${puzzle}`, `- See it solved step by step: ${site.url}/solver/?p=${puzzle}`];
}

function solveSudoku({ puzzle, detail = 'summary' }, site) {
  const grid = gridOf(puzzle);
  const engine = new Sudoku();
  requireOneSolution(engine, grid);
  const steps = [...stepsOf(engine, grid)];
  const solution = Array.from(engine.lv);
  if (solution.includes(0)) return textResult(['The puzzle has one solution, but the solver found no further logical step.', '', board(solution), '', ...puzzleLinks(site, grid)].join('\n'));
  const { name, rating } = levelOf(engine, grid);
  const used = new Map();
  for (const step of steps) {
    const link = techniqueLink(site, { name: step.family, guide: step.guide });
    used.set(link, (used.get(link) ?? 0) + 1);
  }
  const lines = [
    '# Solution',
    '',
    board(solution),
    '',
    `Solution: ${solution.join('')}`,
    `Level: ${name}`,
    `Difficulty rating: ${rating.toFixed(1)}, the rating of the hardest step`,
    `Steps: ${steps.length}`,
    '',
    '## Techniques Used',
    ''
  ];
  for (const [link, count] of used) lines.push(`- ${link}: ${count}`);
  lines.push('', '## Steps', '');
  for (const step of steps) {
    lines.push(`${step.number}. ${step.name} (${step.rating.toFixed(1)}): ${outcomeOf(step)}`);
    if (detail === 'full' || step.technique > 0) for (const reason of step.reasons) lines.push(`   - ${reason}`);
  }
  lines.push('', '## Links', '', ...puzzleLinks(site, grid));
  return textResult(lines.join('\n'));
}

function sudokuHint({ puzzle }, site) {
  const grid = gridOf(puzzle);
  if (!grid.includes(0) && !clashOf(grid)) return textResult('The Sudoku is complete and correct.');
  const engine = new Sudoku();
  requireOneSolution(engine, grid);
  const { value: step } = stepsOf(engine, grid).next();
  if (!step) return textResult('The solver found no further logical step.');
  const lines = [`# Next Step: ${step.name}`, '', `Result: ${outcomeOf(step)}`, `Technique: ${techniqueLink(site, step)}, rating ${step.rating.toFixed(1)}`, '', '## Why', ''];
  for (const reason of step.reasons) lines.push(`- ${reason}`);
  lines.push('', '## Links', '', ...puzzleLinks(site, grid));
  return textResult(lines.join('\n'));
}

function getSudoku({ level = 'medium' }, site) {
  if (!Object.hasOwn(pool, level)) throw new InvalidToolInput(`level must be one of ${Object.keys(pool).join(', ')}.`);
  const { puzzle, rating } = pool[level][Math.floor(Math.random() * pool[level].length)];
  const grid = Array.from(puzzle, Number);
  return textResult(
    [
      `# ${level[0].toUpperCase()}${level.slice(1)} Sudoku`,
      '',
      board(grid),
      '',
      `Puzzle: ${puzzle}`,
      `Difficulty rating: ${rating.toFixed(1)}`,
      `Given digits: ${grid.filter(Boolean).length}`,
      '',
      '## Links',
      '',
      ...puzzleLinks(site, grid),
      `- Daily Sudoku, the same puzzle for everyone: ${site.url}/daily/`,
      `- Print puzzles with solutions: ${site.url}/print/`
    ].join('\n')
  );
}

async function searchGuides({ query, language }, assets, site) {
  if (typeof query !== 'string' || !query.trim()) throw new InvalidToolInput('query must be a text with at least one word.');
  if (language !== undefined && typeof language !== 'string') throw new InvalidToolInput('language must be a language code, for example en.');
  return textResult(resultsMarkdown(site, query, await searchPages(assets, site, query, language)));
}

export const tools = {
  definitions,
  call(name, input, assets, site) {
    if (name === 'solve_sudoku') return solveSudoku(input, site);
    if (name === 'sudoku_hint') return sudokuHint(input, site);
    if (name === 'get_sudoku') return getSudoku(input, site);
    return searchGuides(input, assets, site);
  }
};
