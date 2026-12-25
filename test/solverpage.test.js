import { test, expect } from "bun:test";
const fs = require("fs");
const { Sudoku, TECH_BASE, TECH_ORDER, MASTER_RATING, bit } = require("../src/engine.js");
const sample = require("../src/sample.json");
const practice = require("../src/practice.json");
const site = require("../i18n/site.json").languages;

const EXAMPLE = fs.readFileSync("src/solver.js", "utf8").match(/EXAMPLE = '(\d{81})'/)[1];
const SKYSCRAPER = 7, TWO_STRING_KITE = 8;
const cellName = cell => `r${Math.floor(cell / 9) + 1}c${(cell % 9) + 1}`;

function walk(puzzle) {
  const e = new Sudoku();
  e.load(Array.from(puzzle, Number));
  const steps = [];
  while (!e.complete()) {
    const values = Array.from(e.lv), before = Array.from(e.lc);
    const tech = e.step();
    expect(tech).toBeGreaterThanOrEqual(0);
    const removed = [];
    if (tech > 0) for (let c = 0; c < 81; c++) if (!values[c] && before[c] !== e.lc[c]) removed.push([cellName(c), before[c] & ~e.lc[c]]);
    steps.push({ tech, rating: e.stepRating, removed });
  }
  return steps;
}

test("çözücü sayfasındaki örnek anlatımı motorun çözümüyle aynı", () => {
  const steps = walk(EXAMPLE);
  const first = steps.findIndex(s => s.tech > 0);
  expect(steps.slice(first, first + 2).map(s => s.tech)).toEqual([SKYSCRAPER, TWO_STRING_KITE]);
  expect(steps.slice(first + 2).every(s => s.tech === 0)).toBe(true);
  expect(steps[first].removed).toEqual([["r6c8", bit(8)], ["r9c7", bit(8)]]);
  expect(steps[first + 1].removed).toEqual([["r3c7", bit(5)]]);
  const hardest = Math.max(...steps.map(s => s.rating)) / 10;
  const facts = [Array.from(EXAMPLE).filter(d => d !== "0").length, steps.length, first, first + 1, first + 2, steps.length - first - 2];
  for (const [code, rating] of [["en", hardest.toFixed(1)], ["tr", hardest.toFixed(1).replace(".", ",")]]) {
    const text = site[code].solver.sections[1].p.join(" ");
    for (const number of facts) expect(text).toMatch(new RegExp(`(^|[^\\d])${number}([^\\d]|$)`));
    for (const word of ["r6c8", "r9c7", "r3c7", rating]) expect(text).toContain(word);
  }
});

test("çözücü sayfasındaki dereceler ve sıra motordan gelir", () => {
  expect(sample.base).toEqual(Array.from(TECH_BASE));
  expect(MASTER_RATING).toBe(65);
  const order = Array.from(TECH_ORDER);
  expect(order.slice(0, 3)).toEqual([0, 1, 2]);
  expect(order.slice(3)).toEqual(order.slice(3).toSorted((a, b) => TECH_BASE[a] - TECH_BASE[b] || a - b));
});

test("çözücü sayfasındaki gizli çift derecesi motorla aynı", () => {
  const shown = Number(fs.readFileSync("scripts/facts.py", "utf8").match(/HIDDEN_PAIR_RATING = (\d+)/)[1]);
  const steps = practice["hidden-pairs"].flatMap(item => walk(item.p)).filter(s => s.tech === 2);
  const ratings = [...new Set(steps.map(s => s.rating))].sort((a, b) => a - b);
  expect(ratings).toContain(shown);
  expect(shown).toBeGreaterThan(TECH_BASE[2]);
  expect(ratings.every(r => [TECH_BASE[2], shown, 36, 40].includes(r))).toBe(true);
});
