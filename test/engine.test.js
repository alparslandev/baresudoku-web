import { test, expect } from "bun:test";
const { Sudoku, Game, candidates, bit, PEERS, ROW, COL, BOX, HINT_WRONG, HINT_PLACE, NONE, TECH_BASE, TECH_COUNT, TECH_ORDER, MASTER_RATING, MASTER_STEPS, EXPERT_LIMIT, LEVELS } = require("../src/engine.js");

const LEVEL_NAMES = ["Kolay", "Orta", "Zor", "Uzman", "Usta"];
const count = values => values.filter(v => v !== 0).length;

function sameUnit(unit, a, b) {
  return unit === 0 ? ROW[a] === ROW[b] : unit === 1 ? COL[a] === COL[b] : BOX[a] === BOX[b];
}

function crossCheck(e, values, solution) {
  const c = e.stepCell;
  const b = bit(e.stepDigit);
  let any = false;
  for (let j = 0; j < 81; j++) {
    if (!e.hintCross[j]) continue;
    any = true;
    expect(values[j]).toBe(0);
    expect(e.hintCross[j] & bit(solution[j])).toBe(0);
    expect(e.hintCross[j] & ~candidates(values, j)).toBe(0);
  }
  expect(any).toBe(e.hintTech > 0);
  if (e.stepUnit <= 2) {
    for (let j = 0; j < 81; j++) {
      if (j === c || values[j] || !sameUnit(e.stepUnit, c, j) || !(candidates(values, j) & b)) continue;
      expect(e.hintCross[j] & b).toBe(b);
    }
  } else {
    expect(candidates(values, c) & ~e.hintCross[c]).toBe(b);
  }
}

function verifiedRate(e, puzzle, solution) {
  e.load(puzzle);
  let max = 0;
  while (!e.complete()) {
    expect(e.stuck()).toBe(false);
    const t = e.step();
    expect(t).toBeGreaterThanOrEqual(0);
    expect(e.stepRating).toBeGreaterThanOrEqual(TECH_BASE[t]);
    if (e.stepRating > max) max = e.stepRating;
    for (let i = 0; i < 81; i++) {
      if (e.lv[i]) expect(e.lv[i]).toBe(solution[i]);
      else expect(e.lc[i] & bit(solution[i])).not.toBe(0);
    }
  }
  return max;
}

test("teknik kaydi: kimlik sirasi, derece sirasi, uzman siniri", () => {
  expect(TECH_ORDER.length).toBe(TECH_COUNT);
  expect(new Set(TECH_ORDER).size).toBe(TECH_COUNT);
  for (let k = 0; k < 3; k++) expect(TECH_ORDER[k]).toBe(k);
  for (let k = 4; k < TECH_COUNT; k++) {
    const a = TECH_ORDER[k - 1], b = TECH_ORDER[k];
    expect(TECH_BASE[a] < TECH_BASE[b] || (TECH_BASE[a] === TECH_BASE[b] && a < b)).toBe(true);
  }
  for (let k = 0; k < TECH_COUNT; k++) expect(TECH_BASE[TECH_ORDER[k]] < MASTER_RATING).toBe(k < EXPERT_LIMIT);
  expect(LEVEL_NAMES.length).toBeGreaterThanOrEqual(LEVELS);
  const i18n = require("fs").readFileSync(require("path").join(__dirname, "..", "scripts", "i18n.py"), "utf8");
  const extra = JSON.parse(i18n.match(/^FIXED_EXTRA = (\[.*\])$/m)[1]);
  expect(extra.length).toBe(TECH_COUNT - 7);
  const app = require("fs").readFileSync(require("path").join(__dirname, "..", "src", "app", "labels.js"), "utf8");
  const constant = name => +app.match(new RegExp("\\b" + name + " = (\\d+)"))[1];
  expect(app).toContain("S_MASTER = S_TECH_EXTRA + TECH_COUNT - 7");
  const run = Bun.spawnSync(["python3", "scripts/i18n.py", "table", "en"], { cwd: require("path").join(__dirname, "..") });
  expect(run.exitCode).toBe(0);
  const table = JSON.parse(run.stdout.toString());
  expect(table[constant("S_TECH")]).toBe("Locked candidates");
  expect(table[constant("S_TECH") + 2]).toBe("X-Wing");
  expect(table[constant("S_TITLE")]).toBe("Bare Sudoku");
  expect(table[constant("S_RESTART")]).toBe("Restart");
  expect(table.slice(constant("S_TECH_EXTRA"), constant("S_TECH_EXTRA") + extra.length)).toEqual(extra);
  const master = constant("S_TECH_EXTRA") + TECH_COUNT - 7;
  expect(table[master]).toBe("Master");
  expect(app).toContain("S_DAILY = S_MASTER + 1, S_SHARE = S_MASTER + 2, S_COPIED = S_MASTER + 3, S_PLAY = S_MASTER + 4");
  expect(table.slice(master + 1, master + 5)).toEqual(["Daily Sudoku", "Share", "Copied!", "Play Sudoku"]);
});

for (let level = 0; level < LEVELS; level++) {
  test(`${LEVEL_NAMES[level]}: teklik, derece, eleme dogrulugu, ipucu yuruyusu`, () => {
    const e = new Sudoku();
    const n = 25;
    const start = performance.now();
    const clues = [];
    for (let i = 0; i < n; i++) {
      const puzzle = e.generate(level);
      const solution = e.solution;
      expect(e.countSolutions(puzzle, 2)).toBe(1);
      expect(e.found).toEqual(solution);
      const r = verifiedRate(e, puzzle, solution);
      expect(e.rate(puzzle)).toBe(r);
      const order = e.rateOrder;
      if (level < 2) expect(r).toBe(TECH_BASE[0]);
      else if (level === 2) expect(order >= 1 && order <= 2).toBe(true);
      else if (level === 3) expect(order >= 3 && r < MASTER_RATING).toBe(true);
      else {
        expect(r).toBeGreaterThanOrEqual(MASTER_RATING);
        expect(e.rateHard).toBeGreaterThanOrEqual(MASTER_STEPS);
      }
      clues.push(count(puzzle));
      const values = puzzle.slice();
      let steps = 0;
      while (count(values) < 81) {
        expect(e.hint(values, puzzle)).toBe(true);
        expect(e.hintTech >= 0 && e.hintTech < TECH_COUNT).toBe(true);
        expect(values[e.stepCell]).toBe(0);
        expect(solution[e.stepCell]).toBe(e.stepDigit);
        crossCheck(e, values, solution);
        values[e.stepCell] = e.stepDigit;
        expect(++steps).toBeLessThanOrEqual(81);
      }
    }
    const ms = (performance.now() - start) / n;
    console.log(`${LEVEL_NAMES[level]}: ${n} bulmaca, ort ipucu ${(clues.reduce((a, b) => a + b, 0) / n).toFixed(1)}, ${ms.toFixed(1)} ms/bulmaca`);
  });
}

test("tohumlu uretim: ayni tohum ayni bulmaca, uc motorda ayni sabit", () => {
  const a = new Sudoku(), b = new Sudoku();
  a.seed(162088025);
  b.seed(162088025);
  const p = a.generate(1).join("");
  expect(p).toBe("000020006000004700680100009004070068003000900250040100300002087007400000100030000");
  expect(a.rating).toBe(10);
  expect(b.generate(1).join("")).toBe(p);
  const c = new Sudoku();
  c.seed(162088027);
  expect(c.generate(3).join("")).toBe("300600480000320600091000002000060007009705800500040000900000310003096000018004006");
  expect(c.rating).toBe(40);
  const d = new Sudoku();
  d.seed(1);
  expect(d.generate(1).join("")).not.toBe(p);
});

test("zorlama sirasi: Nishio once denenir, Cell ve Unit Forcing varsayilan sirada tetiklenmez", () => {
  expect(TECH_BASE[37] < TECH_BASE[38] && TECH_BASE[38] < TECH_BASE[39]).toBe(true);
  const e = new Sudoku();
  const puzzle = "030040008000000600000009170000190800026000790004027000019200000005000000600050030".split("").map(Number);
  e.load(puzzle);
  const used = new Set();
  let r1c4Lost5By = -1;
  while (!e.complete()) {
    expect(e.stuck()).toBe(false);
    const had = e.lc[3] & bit(5);
    const t = e.step();
    expect(t).toBeGreaterThanOrEqual(0);
    used.add(t);
    if (had && !e.lv[3] && !(e.lc[3] & bit(5))) r1c4Lost5By = t;
  }
  expect(r1c4Lost5By).toBe(37);
  expect(used.has(38) || used.has(39)).toBe(false);
});

test("WXYZ-Wing: dortlu kesisen iki birime sigar", () => {
  const inUnit = (c, u) => u < 9 ? ROW[c] === u : u < 18 ? COL[c] === u - 9 : BOX[c] === u - 18;
  const crossing = (u, v) => u < 9 ? (v < 18 ? v >= 9 : Math.floor(u / 3) === Math.floor((v - 18) / 3)) : u < 18 && v >= 18 && Math.floor((u - 9) / 3) === (v - 18) % 3;
  const bent = quad => {
    for (let u = 0; u < 27; u++) for (let v = u + 1; v < 27; v++) if (crossing(u, v) && quad.every(c => inUnit(c, u) || inUnit(c, v))) return true;
    return false;
  };
  const e = new Sudoku();
  let wings = 0;
  for (let level = 3; level < LEVELS; level++) {
    for (let i = 0; i < 20; i++) {
      e.load(e.generate(level));
      while (!e.complete() && !e.stuck()) {
        const t = e.step();
        if (t < 0) break;
        if (t !== 19) continue;
        wings++;
        expect(bent(Array.from(e.quad))).toBe(true);
      }
    }
  }
  expect(wings).toBeGreaterThan(0);
});

test("oyun durumu: hamle, not, geri al, not doldurma, ipucu, sure, kayit", () => {
  const e = new Sudoku();
  const puzzle = e.generate(1);
  const g = new Game();
  g.start(puzzle, e.solution, 1);
  const cell = puzzle.indexOf(0);
  const right = e.solution[cell];
  const wrong = right === 9 ? 1 : right + 1;
  g.select(cell);
  expect(g.enter(wrong)).toBe(true);
  expect(g.value[cell]).toBe(wrong);
  expect(g.wrong(cell)).toBe(true);
  expect(g.hint(e)).toBe(true);
  expect(g.hintKind).toBe(HINT_WRONG);
  expect(g.hintCell).toBe(cell);
  expect(g.undo()).toBe(true);
  expect(g.value[cell]).toBe(0);
  expect(g.selected).toBe(cell);
  g.noteMode = true;
  expect(g.enter(right)).toBe(true);
  expect(g.notes[cell]).toBe(bit(right));
  expect(g.enter(right)).toBe(true);
  expect(g.notes[cell]).toBe(0);
  g.noteMode = false;
  expect(g.fillNotes()).toBe(true);
  for (let i = 0; i < 81; i++) if (!g.value[i]) expect(g.notes[i]).toBe(candidates(g.value, i));
  expect(g.fillNotes()).toBe(true);
  for (let i = 0; i < 81; i++) expect(g.notes[i]).toBe(0);
  expect(g.undo()).toBe(true);
  for (let i = 0; i < 81; i++) if (!g.value[i]) expect(g.notes[i]).toBe(candidates(g.value, i));
  expect(g.fillNotes()).toBe(true);
  expect(g.fillNotes()).toBe(true);
  const restartHistory = g.history.length;
  expect(restartHistory).toBeGreaterThan(0);
  expect(g.restart()).toBe(true);
  for (let i = 0; i < 81; i++) {
    expect(g.value[i]).toBe(g.given[i]);
    expect(g.notes[i]).toBe(0);
  }
  expect(g.history.length).toBe(0);
  expect(g.time(9999)).toBe(0);
  expect(g.solved).toBe(false);
  expect(g.fillNotes()).toBe(true);
  expect(g.hint(e)).toBe(true);
  expect(g.hintActive()).toBe(true);
  expect(g.hintKind).toBe(HINT_PLACE);
  const hc = g.hintCell, hd = g.hintDigit;
  expect(hd).toBe(e.solution[hc]);
  expect(g.hint(e)).toBe(true);
  expect(g.value[hc]).toBe(hd);
  for (const p of PEERS[hc]) expect(g.notes[p] & bit(hd)).toBe(0);
  expect(g.undo()).toBe(true);
  expect(g.value[hc]).toBe(0);
  g.resume(0);
  g.pause(500);
  expect(g.time(9999)).toBe(500);
  const saved = JSON.parse(JSON.stringify(g.save(1000)));
  const h = new Game();
  expect(h.load(saved)).toBe(true);
  expect(JSON.stringify(h.save(0))).toBe(JSON.stringify(saved));
  expect(h.history.length).toBe(g.history.length);
  expect(h.undo()).toBe(true);
  expect(new Game().load({ v: 1, active: true, given: "bozuk" })).toBe(false);
  expect(new Game().load(null)).toBe(false);
  const empty = new Game();
  expect(empty.load({ v: 1, active: false, showErrors: false })).toBe(true);
  expect(empty.active).toBe(false);
  expect(empty.showErrors).toBe(false);
  for (let i = 0; i < 81; i++) {
    if (g.value[i]) continue;
    g.select(i);
    expect(g.enter(e.solution[i])).toBe(true);
  }
  expect(g.solved).toBe(true);
  expect(g.selected).toBe(NONE);
  expect(g.enter(1)).toBe(false);
  expect(g.undo()).toBe(false);
});

test("hata hakki: yanlis sayilir, geri al dusurmez, ucuncude oyun biter, kapatinca devam eder, kayit", () => {
  const e = new Sudoku();
  const puzzle = e.generate(1);
  const g = new Game();
  g.start(puzzle, e.solution, 1);
  g.limited = true;
  g.showErrors = false;
  const cell = puzzle.indexOf(0);
  const right = e.solution[cell];
  const wrong = right === 9 ? 1 : right + 1;
  g.select(cell);
  expect(g.enter(wrong) && g.mistakes === 1 && g.wrong(cell) && !g.lost()).toBe(true);
  expect(g.enter(wrong) && g.value[cell] === 0 && g.mistakes === 1).toBe(true);
  expect(g.enter(wrong) && g.mistakes === 2).toBe(true);
  expect(g.undo() && g.value[cell] === 0 && g.mistakes === 2).toBe(true);
  const saved = JSON.parse(JSON.stringify(g.save(0)));
  const h = new Game();
  expect(g.slips).toBe(2);
  expect(h.load(saved) && h.limited && h.mistakes === 2 && h.slips === 2).toBe(true);
  expect(JSON.stringify(h.save(0))).toBe(JSON.stringify(saved));
  const legacy = { ...saved };
  delete legacy.limited;
  delete legacy.mistakes;
  const old = new Game();
  expect(old.load(legacy) && old.active && !old.limited && old.mistakes === 0).toBe(true);
  g.select(cell);
  expect(g.enter(right) && g.mistakes === 2).toBe(true);
  let other = NONE;
  for (let i = cell + 1; i < 81 && other < 0; i++) if (!g.value[i]) other = i;
  const miss = e.solution[other] === 9 ? 1 : e.solution[other] + 1;
  g.select(other);
  expect(g.enter(miss) && g.mistakes === 3 && g.lost() && g.over() && !g.solved && g.selected === NONE).toBe(true);
  g.select(other);
  expect(g.enter(right) || g.erase() || g.undo() || g.hint(e) || g.fillNotes() || g.tap(other) || g.paint(1)).toBe(false);
  g.resume(0);
  expect(g.running).toBe(false);
  const lostCopy = new Game();
  expect(lostCopy.load(JSON.parse(JSON.stringify(g.save(0)))) && lostCopy.lost()).toBe(true);
  g.limited = false;
  expect(!g.lost() && g.undo() && g.value[other] === 0).toBe(true);
  g.limited = true;
  expect(g.lost()).toBe(true);
  g.restart();
  expect(g.mistakes === 0 && g.slips === 0 && !g.lost() && g.limited).toBe(true);
  const loose = new Game();
  loose.start(puzzle, e.solution, 1);
  loose.select(cell);
  expect(loose.enter(wrong) && loose.enter(wrong) && loose.enter(wrong) && loose.slips === 2 && loose.mistakes === 0 && !loose.lost()).toBe(true);
  loose.limited = true;
  expect(loose.lost()).toBe(false);
  loose.limited = false;
  const looseSave = JSON.parse(JSON.stringify(loose.save(0)));
  const looseCopy = new Game();
  expect(looseCopy.load(looseSave) && looseCopy.slips === 2 && looseCopy.mistakes === 0).toBe(true);
  delete looseSave.slips;
  expect(looseCopy.load(looseSave) && looseCopy.active && looseCopy.slips === 0).toBe(true);
  const idle = new Game();
  idle.limited = true;
  const idleCopy = new Game();
  expect(idleCopy.load(JSON.parse(JSON.stringify(idle.save(0)))) && !idleCopy.active && idleCopy.limited).toBe(true);
});

test("ipucu isareti: ipucu kullanilan oyun isaretlenir, kayitta kalir, yeni oyunda sifirlanir", () => {
  const e = new Sudoku();
  const puzzle = e.generate(2);
  const g = new Game();
  g.start(puzzle, e.solution, 2);
  expect(g.assisted).toBe(false);
  const cell = puzzle.indexOf(0);
  const wrong = e.solution[cell] === 9 ? 1 : e.solution[cell] + 1;
  g.select(cell);
  expect(g.enter(wrong) && g.undo() && g.fillNotes() && !g.assisted).toBe(true);
  expect(g.hint(e) && g.assisted).toBe(true);
  const saved = JSON.parse(JSON.stringify(g.save(0)));
  const h = new Game();
  expect(h.load(saved) && h.assisted).toBe(true);
  const legacy = { ...saved };
  delete legacy.assisted;
  const old = new Game();
  expect(old.load(legacy) && old.active && !old.assisted).toBe(true);
  g.restart();
  expect(g.assisted).toBe(true);
  g.start(puzzle, e.solution, 2);
  expect(g.assisted).toBe(false);
  const w = new Game();
  w.start(puzzle, e.solution, 2);
  w.select(cell);
  expect(w.enter(wrong) && w.hint(e) && w.hintKind === HINT_WRONG && w.assisted).toBe(true);
});

test("yanlislar gorunurken dogru rakam degistirilemez ve silinemez, geri alinabilir", () => {
  const e = new Sudoku();
  const puzzle = e.generate(0);
  const s = new Game();
  s.start(puzzle, e.solution, 0);
  const a = puzzle.findIndex(v => !v);
  const d = e.solution[a];
  const other = d === 9 ? 1 : d + 1;
  s.showErrors = true;
  s.select(a);
  expect(s.key(d) && s.settled(a)).toBe(true);
  expect(!s.key(other) && s.value[a] === d && s.selected === NONE && s.sticky === other).toBe(true);
  s.sticky = 0;
  s.select(a);
  expect(!s.erase() && s.value[a] === d).toBe(true);
  s.sticky = other;
  expect(!s.tap(a) && s.value[a] === d && s.sticky === d).toBe(true);
  s.sticky = 0;
  expect(s.undo() && s.value[a] === 0).toBe(true);
  s.showErrors = false;
  s.select(a);
  expect(s.key(d) && !s.settled(a) && s.key(other) && s.value[a] === other).toBe(true);
  const n = new Game();
  n.start(puzzle, e.solution, 0);
  n.noteMode = true;
  n.sticky = d;
  expect(n.tap(a) && n.notes[a] !== 0 && n.erase() && n.notes[a] === 0 && n.sticky === d).toBe(true);
  n.sticky = 0;
  n.select(a);
  expect(n.key(d) && n.notes[a] !== 0 && !n.tap(a) && n.selected === NONE && n.erase() && n.notes[a] === 0 && n.undo() && n.notes[a] !== 0).toBe(true);
});

test("rakam once: kare secili degilken tus kilitlenir, kilitliyken dolu kareye dokunus o rakama gecer, yanlis rakam duzeltilir, dokunulan hucrelere yazilir, kilitliyken hucre secimi yoktur", () => {
  const e = new Sudoku();
  const puzzle = e.generate(0);
  const g = new Game();
  g.start(puzzle, e.solution, 0);
  const a = puzzle.findIndex((v, i) => !v && g.remaining(e.solution[i]) >= 3);
  const b = puzzle.findIndex((v, i) => !v && i !== a);
  const d = e.solution[a];
  const other = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(x => x !== d && x !== e.solution[b] && g.remaining(x) >= 2);
  const c = puzzle.findIndex((v, i) => !v && i !== a && i !== b);
  const n = puzzle.findIndex((v, i) => !v && i !== a && i !== b && i !== c);
  expect(g.key(d)).toBe(false);
  expect(g.sticky).toBe(d);
  expect(g.tap(a)).toBe(true);
  expect(g.value[a]).toBe(d);
  expect(g.selected).toBe(NONE);
  expect(g.tap(a)).toBe(false);
  expect(g.value[a]).toBe(d);
  expect(g.sticky).toBe(d);
  expect(g.tap(b)).toBe(true);
  expect(g.value[b]).toBe(d);
  g.select(a);
  expect(g.selected).toBe(NONE);
  expect(g.undo()).toBe(true);
  expect(g.value[b]).toBe(0);
  expect(g.sticky).toBe(d);
  expect(g.selected).toBe(NONE);
  expect(g.tap(b)).toBe(true);
  expect(g.key(d)).toBe(false);
  expect(g.sticky).toBe(0);
  expect(g.undo()).toBe(true);
  expect(g.value[b]).toBe(0);
  expect(g.selected).toBe(b);
  expect(g.key(d)).toBe(true);
  expect(g.value[b]).toBe(d);
  expect(g.sticky).toBe(0);
  expect(g.key(d)).toBe(false);
  expect(g.sticky).toBe(d);
  expect(g.value[b]).toBe(d);
  expect(g.selected).toBe(NONE);
  g.sticky = 0;
  g.select(b);
  g.noteMode = true;
  expect(g.key(d)).toBe(false);
  expect(g.sticky).toBe(d);
  expect(g.value[b]).toBe(d);
  expect(g.selected).toBe(NONE);
  g.noteMode = false;
  g.sticky = 0;
  g.select(b);
  expect(g.key(other)).toBe(true);
  expect(g.value[b]).toBe(other);
  expect(g.sticky).toBe(0);
  expect(g.erase()).toBe(true);
  expect(g.value[b]).toBe(0);
  expect(g.tap(b)).toBe(false);
  expect(g.selected).toBe(NONE);
  expect(g.tap(b)).toBe(false);
  expect(g.selected).toBe(b);
  const given = puzzle.findIndex(v => v && v !== other);
  const givenDigit = puzzle[given];
  expect(g.tap(given)).toBe(false);
  expect(g.selected).toBe(given);
  expect(g.key(other)).toBe(false);
  expect(g.sticky).toBe(0);
  expect(g.selected).toBe(given);
  expect(g.key(givenDigit)).toBe(false);
  expect(g.selected).toBe(NONE);
  expect(g.sticky).toBe(g.remaining(givenDigit) > 0 ? givenDigit : 0);
  g.sticky = 0;
  g.select(given);
  expect(g.tap(given)).toBe(false);
  expect(g.selected).toBe(NONE);
  expect(g.key(other)).toBe(false);
  expect(g.sticky).toBe(other);
  expect(g.tap(given)).toBe(false);
  expect(g.value[given]).toBe(givenDigit);
  expect(g.selected).toBe(NONE);
  expect(g.sticky).toBe(g.remaining(givenDigit) > 0 ? givenDigit : other);
  const right = e.solution[c];
  const bad = right === 9 ? 1 : right + 1;
  g.sticky = bad;
  expect(g.tap(c)).toBe(true);
  expect(g.value[c]).toBe(bad);
  expect(g.wrong(c)).toBe(true);
  g.sticky = right;
  expect(g.tap(c)).toBe(true);
  expect(g.value[c]).toBe(right);
  expect(g.wrong(c)).toBe(false);
  g.sticky = 0;
  expect(g.key(other)).toBe(false);
  expect(g.sticky).toBe(other);
  g.noteMode = true;
  expect(g.tap(n)).toBe(true);
  expect(g.notes[n]).toBe(bit(other));
  expect(g.tap(n)).toBe(true);
  expect(g.notes[n]).toBe(0);
  expect(g.tap(a)).toBe(false);
  expect(g.sticky).toBe(d);
  expect(g.value[a]).toBe(d);
  g.noteMode = false;
  expect(g.key(d)).toBe(false);
  expect(g.sticky).toBe(0);
  expect(g.key(d)).toBe(false);
  expect(g.sticky).toBe(d);
  expect(g.hint(e)).toBe(true);
  expect(g.sticky).toBe(0);
  expect(g.selected).toBe(g.hintCell);
  g.select(NONE);
  expect(g.key(d)).toBe(false);
  expect(g.sticky).toBe(d);
  for (let i = 0; i < 81; i++) if (!g.value[i] && e.solution[i] === d) expect(g.tap(i)).toBe(true);
  expect(g.remaining(d)).toBe(0);
  expect(g.sticky).toBe(0);
  expect(g.key(d)).toBe(false);
  expect(g.sticky).toBe(0);
  for (let i = 0; i < 81; i++) if (!g.value[i]) { g.sticky = e.solution[i]; expect(g.tap(i)).toBe(true); }
  expect(g.solved).toBe(true);
  expect(g.sticky).toBe(0);
  expect(g.tap(a)).toBe(false);
  expect(g.key(d)).toBe(false);
  expect(g.sticky).toBe(0);
});

test("sil: rakami silince o rakamin sildirdigi notlar geri gelir (araya hamle, ustune yazma, kilitli rakam, kayit)", () => {
  const e = new Sudoku();
  e.seed(4242);
  const puzzle = e.generate(1);
  const g = new Game();
  g.start(puzzle, e.solution, 1);
  const cell = puzzle.indexOf(0);
  const right = e.solution[cell];
  const peer = PEERS[cell].find(p => !puzzle[p]);
  const guard = PEERS[peer].find(p => !puzzle[p] && p !== cell);
  const far = puzzle.findIndex((v, i) => !v && i !== cell && i !== peer && i !== guard);
  const wrong = e.solution[peer];
  let other = 1;
  while (other === wrong || other === right) other++;
  const own = candidates(g.value, cell);
  const open = () => own & candidates(g.value, cell);
  g.noteMode = true;
  g.select(cell);
  for (let d = 1; d <= 9; d++) if (own & bit(d)) g.enter(d);
  g.select(peer);
  g.enter(wrong);
  g.noteMode = false;
  expect([g.notes[cell], g.notes[peer]]).toEqual([own, bit(wrong)]);
  g.select(cell);
  expect(g.enter(wrong)).toBe(true);
  expect([g.notes[cell], g.notes[peer]]).toEqual([0, 0]);
  const h = new Game();
  expect(h.load(JSON.parse(JSON.stringify(g.save(0))))).toBe(true);
  expect(h.erase()).toBe(true);
  expect([h.value[cell], h.notes[cell], h.notes[peer]]).toEqual([0, own, bit(wrong)]);
  g.select(far);
  expect(g.enter(e.solution[far])).toBe(true);
  g.select(cell);
  expect(g.erase()).toBe(true);
  expect([g.value[cell], g.notes[cell], g.notes[peer]]).toEqual([0, open(), bit(wrong)]);
  expect(g.undo()).toBe(true);
  expect([g.value[cell], g.notes[cell], g.notes[peer]]).toEqual([wrong, 0, 0]);
  expect(g.enter(right)).toBe(true);
  expect([g.value[cell], g.notes[peer]]).toEqual([right, bit(wrong)]);
  expect(g.undo()).toBe(true);
  expect([g.value[cell], g.notes[peer]]).toEqual([wrong, 0]);
  expect(g.enter(other) && g.erase()).toBe(true);
  expect([g.value[cell], g.notes[cell], g.notes[peer]]).toEqual([0, open(), bit(wrong)]);
  expect(g.enter(wrong)).toBe(true);
  expect(g.notes[peer]).toBe(0);
  g.selected = NONE;
  g.key(wrong);
  expect(g.sticky).toBe(wrong);
  expect(g.tap(cell)).toBe(true);
  expect([g.value[cell], g.notes[peer]]).toEqual([0, bit(wrong)]);
  g.key(wrong);
  expect(g.sticky).toBe(0);
  expect(g.undo()).toBe(true);
  expect([g.value[cell], g.notes[peer]]).toEqual([wrong, 0]);
  g.select(guard);
  expect(g.enter(wrong)).toBe(true);
  g.select(cell);
  expect(g.erase()).toBe(true);
  expect([g.value[cell], g.notes[peer]]).toEqual([0, 0]);
});

test("kose notu ve renk: notlar dongusu, yerlestirince eşlerden silinir, geri al, sil, boya, kayit surumu 2 ve surum 1 uyumu", () => {
  const e = new Sudoku();
  e.seed(4242);
  const puzzle = e.generate(1);
  const g = new Game();
  g.start(puzzle, e.solution, 1);
  const cell = puzzle.indexOf(0);
  const d = e.solution[cell];
  const peer = PEERS[cell].find(p => !puzzle[p]);
  expect([g.noteMode, g.cornerMode]).toEqual([false, false]);
  g.cycleNotes();
  expect([g.noteMode, g.cornerMode]).toEqual([true, false]);
  g.cycleNotes();
  expect([g.noteMode, g.cornerMode]).toEqual([true, true]);
  g.select(peer);
  expect(g.enter(d)).toBe(true);
  expect(g.corner[peer]).toBe(bit(d));
  expect(g.notes[peer]).toBe(0);
  g.cycleNotes();
  expect([g.noteMode, g.cornerMode]).toEqual([false, false]);
  g.select(cell);
  expect(g.enter(d)).toBe(true);
  expect(g.corner[peer]).toBe(0);
  expect(g.undo()).toBe(true);
  expect(g.value[cell]).toBe(0);
  expect(g.corner[peer]).toBe(bit(d));
  g.select(peer);
  expect(g.erase()).toBe(true);
  expect(g.corner[peer]).toBe(0);
  expect(g.undo()).toBe(true);
  expect(g.corner[peer]).toBe(bit(d));
  expect(g.paint(3)).toBe(true);
  expect(g.color[peer]).toBe(3);
  expect(g.paint(3)).toBe(true);
  expect(g.color[peer]).toBe(0);
  expect(g.paint(5)).toBe(true);
  g.tap(peer);
  expect(g.selected).toBe(NONE);
  expect(g.paint(2)).toBe(false);
  expect([g.brush, g.color[peer]]).toEqual([2, 5]);
  expect(g.tap(cell)).toBe(true);
  expect([g.color[cell], g.selected]).toEqual([2, NONE]);
  expect(g.tap(cell)).toBe(true);
  expect(g.color[cell]).toBe(0);
  g.select(cell);
  expect(g.selected).toBe(NONE);
  expect(g.paint(4)).toBe(false);
  expect(g.brush).toBe(4);
  expect(g.tap(peer)).toBe(true);
  expect(g.color[peer]).toBe(4);
  expect(g.paint(0)).toBe(false);
  expect(g.brush).toBe(0);
  expect(g.tap(peer)).toBe(true);
  expect(g.color[peer]).toBe(0);
  expect(g.paint(0)).toBe(false);
  expect(g.brush).toBe(NONE);
  g.tap(peer);
  expect(g.selected).toBe(peer);
  expect(g.paint(5)).toBe(true);
  expect([g.color[peer], g.brush]).toEqual([5, NONE]);
  expect(g.paint(5)).toBe(true);
  g.tap(peer);
  expect(g.paint(3)).toBe(false);
  expect(g.hint(e)).toBe(true);
  expect(g.brush).toBe(NONE);
  g.select(puzzle.findIndex(v => v));
  expect(g.paint(5)).toBe(true);
  const painted = g.selected;
  const saved = JSON.parse(JSON.stringify(g.save(0)));
  expect(saved.v).toBe(2);
  const h = new Game();
  expect(h.load(saved)).toBe(true);
  expect(h.corner).toEqual(g.corner);
  expect(h.color[painted]).toBe(5);
  expect(h.history).toEqual(g.history);
  const old = JSON.parse(JSON.stringify(saved));
  old.v = 1;
  delete old.corner;
  delete old.color;
  old.history = [[cell, 0, 0]];
  const k = new Game();
  expect(k.load(old)).toBe(true);
  expect(k.history).toEqual([[cell, 0, 0, 0]]);
  expect(k.corner.every(m => m === 0)).toBe(true);
  expect(k.color.every(c => c === 0)).toBe(true);
  g.restart();
  expect(g.corner.every(m => m === 0) && g.color.every(c => c === 0)).toBe(true);
});

test('notlari doldur gizler ve elemeleri geri getirir', () => {
  const e = new Sudoku(7);
  const puzzle = e.generate(1);
  const g = new Game();
  g.start(puzzle, e.solution, 1);
  expect(g.fillNotes()).toBe(true);
  expect(g.noteMode).toBe(true);
  const cell = g.notes.findIndex((m, i) => !g.value[i] && (m & (m - 1)));
  let d = 1;
  while (d === g.solution[cell] || !(g.notes[cell] & bit(d))) d++;
  g.select(cell);
  expect(g.enter(d)).toBe(true);
  const kept = g.notes.slice();
  expect(g.fillNotes()).toBe(true);
  expect(g.noteMode).toBe(false);
  expect(g.notes.every(m => m === 0)).toBe(true);
  const back = new Game();
  expect(back.load(JSON.parse(JSON.stringify(g.save(0))))).toBe(true);
  expect(back.fillNotes()).toBe(true);
  expect(back.notes).toEqual(kept);
  g.select(cell);
  expect(g.enter(g.solution[cell])).toBe(true);
  expect(g.fillNotes()).toBe(true);
  for (let i = 0; i < 81; i++) if (!g.value[i]) expect(g.notes[i]).toBe(kept[i] & candidates(g.value, i));
});

const singlesLeft = g => {
  let empty = 0;
  for (let i = 0; i < 81; i++) {
    if (g.value[i]) {
      if (g.value[i] !== g.solution[i]) return false;
      continue;
    }
    const m = candidates(g.value, i);
    if (!m || (m & (m - 1))) return false;
    empty++;
  }
  return empty > 0;
};

test("bitir: her bos karenin tek adayi kalinca cikar, yanlis varken ve kaybedince cikmaz, tek kayitla cozer", () => {
  const e = new Sudoku(4242);
  const puzzle = e.generate(1);
  const g = new Game();
  g.start(puzzle, e.solution.slice(), 1);
  expect(g.finishable()).toBe(false);
  expect(g.finish()).toBe(false);
  let done = false;
  for (let i = 0; i < 81 && !done; i++) {
    if (g.value[i]) continue;
    const expected = singlesLeft(g);
    expect(g.finishable()).toBe(expected);
    if (expected) {
      g.select(i);
      expect(g.enter(g.solution[i] === 9 ? 1 : g.solution[i] + 1)).toBe(true);
      expect(g.finishable()).toBe(false);
      expect(g.undo()).toBe(true);
      expect(g.finishable()).toBe(true);
      g.select(NONE);
      const before = g.value.slice();
      const count = g.history.length;
      expect(g.finish()).toBe(true);
      expect(g.solved).toBe(true);
      expect(g.history.length).toBe(count + 1);
      expect(g.value).toEqual(g.solution);
      expect(g.finishable()).toBe(false);
      g.solved = false;
      expect(g.undo()).toBe(true);
      expect(g.value).toEqual(before);
      expect(g.finish()).toBe(true);
      done = true;
      continue;
    }
    g.select(i);
    expect(g.enter(g.solution[i])).toBe(true);
  }
  expect(done).toBe(true);
  g.restart();
  g.limited = true;
  const cell = puzzle.indexOf(0);
  const wrong = g.solution[cell] === 9 ? 1 : g.solution[cell] + 1;
  g.select(cell);
  for (let k = 0; k < 3; k++) {
    g.enter(wrong);
    if (!g.value[cell]) g.enter(wrong);
  }
  expect(g.lost()).toBe(true);
  for (let i = 0; i < 81; i++) if (i !== cell) g.value[i] = g.solution[i];
  expect(g.finishable()).toBe(false);
});

test("ileri al: geri alinan hamleler ileri alinir, yeni hamle ve boya yigini siler, kayda girmez", () => {
  const e = new Sudoku(4243);
  const puzzle = e.generate(1);
  const solution = e.solution.slice();
  const g = new Game();
  g.start(puzzle, solution, 1);
  expect(g.canRedo()).toBe(false);
  expect(g.redo()).toBe(false);
  const cells = [], states = [g.value.slice()];
  for (let i = 0; i < 81 && cells.length < 3; i++) {
    if (puzzle[i]) continue;
    cells.push(i);
    g.select(i);
    expect(g.enter(solution[i])).toBe(true);
    states.push(g.value.slice());
  }
  expect(g.canRedo()).toBe(false);
  expect(g.undo() && g.undo()).toBe(true);
  expect(g.value).toEqual(states[1]);
  expect(g.future.length).toBe(2);
  expect(g.redo()).toBe(true);
  expect(g.value).toEqual(states[2]);
  expect(g.selected).toBe(cells[1]);
  expect(g.redo()).toBe(true);
  expect(g.value).toEqual(states[3]);
  expect(g.redo()).toBe(false);
  expect(g.undo() && g.undo() && g.undo()).toBe(true);
  expect(g.value).toEqual(states[0]);
  expect(g.redo() && g.redo() && g.redo()).toBe(true);
  expect(g.value).toEqual(states[3]);
  expect(g.history.length).toBe(3);
  expect(g.undo()).toBe(true);
  let other = -1;
  for (let i = 0; i < 81 && other < 0; i++) if (!g.value[i] && i !== cells[2]) other = i;
  g.select(other);
  expect(g.enter(solution[other])).toBe(true);
  expect(g.canRedo()).toBe(false);
  expect(g.undo()).toBe(true);
  expect(g.canRedo()).toBe(true);
  g.select(other);
  expect(g.paint(2)).toBe(true);
  expect(g.canRedo()).toBe(false);
  g.paint(2);
  const notesBefore = g.notes.slice();
  expect(g.fillNotes()).toBe(true);
  const filled = g.notes.slice();
  expect(g.undo()).toBe(true);
  expect(g.notes).toEqual(notesBefore);
  g.noteMode = false;
  expect(g.redo()).toBe(true);
  expect(g.notes).toEqual(filled);
  expect(g.noteMode).toBe(true);
  expect(g.clearNotes()).toBe(true);
  expect(g.canRedo()).toBe(false);
  expect(g.undo() && g.redo()).toBe(true);
  for (let i = 0; i < 81; i++) if (!g.value[i]) expect(g.notes[i]).toBe(0);
  expect(g.undo()).toBe(true);
  const saved = JSON.stringify(g.save(0));
  const h = new Game();
  expect(h.load(JSON.parse(saved))).toBe(true);
  expect(h.canRedo()).toBe(false);
  expect(JSON.stringify(h.save(0))).toBe(saved);
  expect(g.canRedo()).toBe(true);
  g.restart();
  expect(g.canRedo()).toBe(false);
  let last = -1;
  for (let i = 0; i < 81; i++) if (!g.value[i]) last = i;
  for (let i = 0; i < 81; i++) {
    if (g.value[i] || i === last) continue;
    g.select(i);
    g.enter(solution[i]);
  }
  g.select(last);
  expect(g.enter(solution[last])).toBe(true);
  expect(g.solved).toBe(true);
  g.solved = false;
  expect(g.undo()).toBe(true);
  expect(g.redo()).toBe(true);
  expect(g.solved).toBe(true);
  expect(g.canRedo()).toBe(false);
});
