import { test, expect } from "bun:test";
const { Awake } = require("../src/awake.js");

class FakeSentinel extends EventTarget {
  constructor() {
    super();
    this.released = false;
  }
  release() {
    this.released = true;
    this.dispatchEvent(new Event("release"));
    return Promise.resolve();
  }
}

function fakeWakeLock() {
  const made = [];
  const api = {
    made,
    request(type) {
      expect(type).toBe("screen");
      const sentinel = new FakeSentinel();
      made.push(sentinel);
      return Promise.resolve(sentinel);
    },
  };
  Object.defineProperty(globalThis.navigator, "wakeLock", { value: api, configurable: true });
  return api;
}

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

test("hareketsizlik siniri 3 dakika, yeni giris sureyi yeniler", () => {
  expect(Awake.IDLE_PAUSE_MS).toBe(180000);
  const start = 1000000;
  Awake.input(start);
  expect(Awake.expired(start)).toBe(false);
  expect(Awake.expired(start + Awake.IDLE_PAUSE_MS - 1)).toBe(false);
  expect(Awake.expired(start + Awake.IDLE_PAUSE_MS)).toBe(true);
  Awake.input(start + 120000);
  expect(Awake.expired(start + Awake.IDLE_PAUSE_MS)).toBe(false);
  expect(Awake.expired(start + 120000 + Awake.IDLE_PAUSE_MS)).toBe(true);
});

test("ekran kilidi bir kez istenir, birakilir, sistem birakinca yeniden istenir", async () => {
  const api = fakeWakeLock();
  Awake.hold();
  Awake.hold();
  await settle();
  expect(api.made.length).toBe(1);
  Awake.hold();
  expect(api.made.length).toBe(1);
  Awake.release();
  expect(api.made[0].released).toBe(true);
  Awake.hold();
  await settle();
  expect(api.made.length).toBe(2);
  api.made[1].release();
  Awake.hold();
  await settle();
  expect(api.made.length).toBe(3);
  Awake.release();
  expect(api.made[2].released).toBe(true);
});

test("istek sonuclanmadan birakilirsa gelen kilit hemen birakilir", async () => {
  const api = fakeWakeLock();
  Awake.hold();
  Awake.release();
  await settle();
  expect(api.made.length).toBe(1);
  expect(api.made[0].released).toBe(true);
});

test("desteklenmeyen tarayicida sessizce gecer", () => {
  Object.defineProperty(globalThis.navigator, "wakeLock", { value: undefined, configurable: true });
  expect(() => {
    Awake.hold();
    Awake.release();
  }).not.toThrow();
});
