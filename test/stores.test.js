import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/app/stores.js", import.meta.url), "utf8");
const { storesFor, FINISH_SOURCE } = new Function(source + "\nreturn { storesFor, FINISH_SOURCE };")();
const site = JSON.parse(readFileSync(new URL("../i18n/site.json", import.meta.url), "utf8")).languages;

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const LINUX = "Mozilla/5.0 (X11; Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0";

test("oyun bitince her cihaza kendi mağazası gösterilir", () => {
  expect(storesFor(IPHONE, 5)).toEqual(["apple"]);
  expect(storesFor(ANDROID, 5)).toEqual(["android"]);
  expect(storesFor(MAC, 0)).toEqual(["mac"]);
  expect(storesFor(MAC, 5)).toEqual(["apple"]);
  expect(storesFor(WINDOWS, 0)).toEqual(["apple", "android"]);
  expect(storesFor(LINUX, 0)).toEqual(["apple", "android"]);
});

test("Google Play bağlantısı kaynağı tek değer olarak taşır", () => {
  const url = new URL("https://play.google.com/store/apps/details?id=com.baresudoku" + FINISH_SOURCE);
  expect(url.searchParams.get("id")).toBe("com.baresudoku");
  expect(new URLSearchParams(url.searchParams.get("referrer")).get("utm_campaign")).toBe("finish");
});

test("her dilde mağaza düğmesi metni var", () => {
  for (const [code, entry] of Object.entries(site)) {
    expect(entry.appleLink, code).toBeTruthy();
    expect(entry.androidPlayLink, code).toBeTruthy();
  }
  expect(site.en.appNote).toBeTruthy();
  expect(site.tr.appNote).toBeTruthy();
});
