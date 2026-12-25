import { test, expect } from "bun:test";
import { createHash } from "crypto";
import { agentResponse } from "../worker/agents/index.js";
import { prefersMarkdown } from "../worker/agents/pages.js";
import { rankPages, words } from "../worker/agents/search.js";
import site from "../worker/site.json";
import { tools } from "../worker/tools.js";

const PUZZLE = "000074900800001320000002060000030076460000032170020000050700000016800005009250000";
const PAGE = '<!doctype html><html lang="en"><head><title>Rules</title><meta name="description" content="How to play"></head><body><main id="about" class="guide"><h1>Rules</h1><details><summary>Can I guess?</summary><p>No.</p></details><p>One digit per <b>cell</b>. <a href="/techniques/">Techniques</a></p></main><script src="/c.js"></script></body></html>';
const GAME = '<!doctype html><html lang="en"><head><title>Play</title><meta name="description" content="Free"></head><body><main id="app"><header>Easy</header></main><section id="about"><h1>Free Sudoku</h1><p>No ads.</p></section></body></html>';
const INDEX = [
  { p: "/techniques/x-wing/", t: "X-Wing in Sudoku", d: "How the X-Wing works", q: "X-Wing" },
  { p: "/how-to-play/", t: "How to Play Sudoku", d: "Rules for beginners", q: "How to play Sudoku" },
];
const FILES = { "/": GAME, "/how-to-play/": PAGE, "/search/en.json": JSON.stringify(INDEX) };

const assets = {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (!(pathname in FILES)) return new Response("<html><body>404</body></html>", { status: 404, headers: { "Content-Type": "text/html" } });
    const type = pathname.endsWith(".json") ? "application/json" : "text/html";
    return new Response(request.method === "HEAD" ? null : FILES[pathname], { headers: { "Content-Type": type, "X-Frame-Options": "DENY", ETag: '"1"' } });
  },
};

const ask = (path, init) => agentResponse(new Request(site.url + path, init), assets, site, tools);
const rpc = (method, params, headers = {}) => ask("/mcp", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
const callTool = async (name, input) => (await (await rpc("tools/call", { name, arguments: input })).json()).result;

test("only clients that prefer Markdown get it", () => {
  expect(prefersMarkdown("text/markdown")).toBe(true);
  expect(prefersMarkdown("text/markdown, text/html;q=0.8")).toBe(true);
  expect(prefersMarkdown("text/html, text/markdown;q=0.5")).toBe(false);
  expect(prefersMarkdown("text/html,application/xhtml+xml,*/*;q=0.8")).toBe(false);
  expect(prefersMarkdown("text/markdown;q=0")).toBe(false);
  expect(prefersMarkdown(null)).toBe(false);
});

test("pages keep their HTML and gain discovery links", async () => {
  const response = await ask("/how-to-play/", { headers: { Accept: "text/html" } });
  expect(await response.text()).toBe(PAGE);
  expect(response.headers.get("vary")).toBe("Accept");
  expect(response.headers.get("x-frame-options")).toBe("DENY");
  for (const rel of ["api-catalog", "ai-catalog", "describedby"]) expect(response.headers.get("link")).toContain(`rel="${rel}"`);
});

test("pages are available as Markdown", async () => {
  const response = await ask("/how-to-play/", { headers: { Accept: "text/markdown" } });
  const text = await response.text();
  expect(response.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
  expect(response.headers.get("link")).toContain(`<${site.url}/how-to-play/>; rel="canonical"`);
  expect(response.headers.get("etag")).toBeNull();
  expect(text).toContain('title: "Rules"');
  expect(text).toContain("# Rules");
  expect(text).toContain("### Can I guess?\n\nNo.");
  expect(text).toContain(`[Techniques](${site.url}/techniques/)`);
  const home = await (await ask("/", { headers: { Accept: "text/markdown" } })).text();
  expect(home).toContain("# Free Sudoku");
  expect(home).not.toContain("Easy");
  const head = await ask("/", { method: "HEAD", headers: { Accept: "text/markdown" } });
  expect(head.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
  expect(await head.text()).toBe("");
});

test("missing pages stay missing", async () => {
  expect((await ask("/nope/", { headers: { Accept: "text/markdown" } })).status).toBe(404);
});

test("discovery documents point at each other", async () => {
  const card = await (await ask("/mcp/server-card")).json();
  expect(card.name).toBe("com.baresudoku/sudoku");
  expect(card.remotes[0].url).toBe(site.url + "/mcp");
  const catalog = await ask("/.well-known/ai-catalog.json");
  expect(catalog.headers.get("content-type")).toBe("application/ai-catalog+json");
  expect((await catalog.json()).entries[0].url).toBe(site.url + "/mcp/server-card");
  const linkset = await (await ask("/.well-known/api-catalog")).json();
  expect(linkset.linkset.map(item => item.anchor)).toContain(site.url + "/data/levels.json");
  const [skill] = (await (await ask("/.well-known/agent-skills/index.json")).json()).skills;
  const text = await (await ask(skill.url)).text();
  expect(skill.digest).toBe("sha256:" + createHash("sha256").update(text).digest("hex"));
  expect(text.startsWith(`---\nname: ${skill.name}\n`)).toBe(true);
});

test("search ranks titles first and folds letters", async () => {
  expect(words("İpucu Çözücü")).toEqual(["ipucu", "cozucu"]);
  expect(rankPages(INDEX, "how to play").map(page => page.p)[0]).toBe("/how-to-play/");
  expect(rankPages(INDEX, "!!")).toEqual([]);
  const response = await ask("/.well-known/search?q=x-wing");
  expect(response.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
  expect(await response.text()).toContain(`[X-Wing in Sudoku](${site.url}/techniques/x-wing/)`);
  expect(await (await ask("/.well-known/search?q=zzzz&lang=../x")).text()).toContain("No page matches");
});

test("MCP handshake and stateless requests work", async () => {
  const hello = await (await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {} })).json();
  expect(hello.result.protocolVersion).toBe("2025-06-18");
  expect((await (await rpc("tools/list", {})).json()).result.tools.map(tool => tool.name)).toEqual(["solve_sudoku", "sudoku_hint", "get_sudoku", "search_sudoku_guides"]);
  const meta = { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} };
  const discover = await rpc("server/discover", { _meta: meta }, { "MCP-Protocol-Version": "2026-07-28", "Mcp-Method": "server/discover" });
  expect((await discover.json()).result.supportedVersions[0]).toBe("2026-07-28");
  expect((await rpc("nope", {})).status).toBe(200);
  expect((await ask("/mcp")).status).toBe(405);
  expect((await ask("/mcp", { method: "POST", body: "{" })).status).toBe(400);
});

test("solve_sudoku returns the solution, the level and named steps", async () => {
  const { content: [{ text }], isError } = await callTool("solve_sudoku", { puzzle: PUZZLE });
  expect(isError).toBeUndefined();
  const solution = /Solution: (\d{81})/.exec(text)[1];
  for (let i = 0; i < 81; i++) if (PUZZLE[i] !== "0") expect(solution[i]).toBe(PUZZLE[i]);
  for (let row = 0; row < 9; row++) expect(new Set(solution.slice(row * 9, row * 9 + 9)).size).toBe(9);
  expect(text).toMatch(/Level: (Easy|Medium|Hard|Expert|Master)/);
  expect(text).toContain(`${site.url}/techniques/hidden-single/`);
  expect(text).toContain(`${site.url}/solver/?p=${PUZZLE}`);
});

test("every pool puzzle is solved at its own level", async () => {
  const pool = (await import("../src/pool.json")).default;
  for (const [level, puzzles] of Object.entries(pool)) {
    for (const { puzzle, rating } of puzzles.slice(0, 6)) {
      const { content: [{ text }] } = await callTool("solve_sudoku", { puzzle });
      expect(text).toContain(`Level: ${level[0].toUpperCase()}${level.slice(1)}`);
      expect(text).toContain(`Difficulty rating: ${rating.toFixed(1)}`);
    }
  }
});

test("sudoku_hint explains one step and wrong grids are refused", async () => {
  const { content: [{ text }] } = await callTool("sudoku_hint", { puzzle: PUZZLE.replaceAll("0", ".") });
  expect(text).toMatch(/Result: r\dc\d is \d/);
  expect(text).toContain("## Why");
  expect((await callTool("sudoku_hint", { puzzle: "123" })).isError).toBe(true);
  expect((await callTool("sudoku_hint", { puzzle: "44" + PUZZLE.slice(2) })).content[0].text).toContain("r1c1");
  expect((await callTool("solve_sudoku", { puzzle: "1" + "0".repeat(80) })).isError).toBe(true);
  expect((await callTool("solve_sudoku", {})).isError).toBe(true);
  const solved = /Solution: (\d{81})/.exec((await callTool("solve_sudoku", { puzzle: PUZZLE })).content[0].text)[1];
  expect((await callTool("sudoku_hint", { puzzle: solved })).content[0].text).toContain("complete");
});

test("get_sudoku and the guide search answer with links", async () => {
  const { content: [{ text }] } = await callTool("get_sudoku", { level: "hard" });
  const puzzle = /Puzzle: (\d{81})/.exec(text)[1];
  expect(text).toContain(`${site.url}/?p=${puzzle}`);
  expect((await callTool("get_sudoku", { level: "nope" })).isError).toBe(true);
  expect((await callTool("search_sudoku_guides", { query: "x-wing" })).content[0].text).toContain("/techniques/x-wing/");
  expect((await callTool("search_sudoku_guides", { query: "" })).isError).toBe(true);
});
