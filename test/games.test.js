import { test, expect } from "bun:test";
import { existsSync, readFileSync } from "node:fs";

test("oyun kartlarının resmi ve çevrimdışı önbelleği var", () => {
  const page = readFileSync(new URL("../src/index.html", import.meta.url), "utf8");
  const worker = readFileSync(new URL("../src/sw.js", import.meta.url), "utf8");
  const pictures = [...page.matchAll(/src="(\/games\/[^"]+)"/g)].map(match => match[1]);
  expect(pictures.length).toBe(4);
  for (const picture of pictures) {
    expect(existsSync(new URL("../static" + picture, import.meta.url)), picture).toBe(true);
    expect(worker.includes(picture), picture).toBe(true);
  }
});

test("oyun kartları cihaza göre mağazaya yönlendiren sayfalara gider", () => {
  const page = readFileSync(new URL("../src/index.html", import.meta.url), "utf8");
  const links = [...page.matchAll(/<a id="game-[^>]*href="([^"]+)"/g)].map(match => match[1]);
  expect(links).toEqual(["baresudoku", "kediyapmadi", "baresolitaire", "nowormeow"].map(game => "https://links.devdiscipline.com/" + game + "?from=sudokuweb"));
});
