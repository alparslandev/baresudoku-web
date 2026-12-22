const Awake = (() => {
  const IDLE_PAUSE_MS = 3 * 60 * 1000;
  let lastInput = Date.now(), wanted = false, pending = false, lock = null;

  function request(api) {
    pending = true;
    api.request('screen').then(sentinel => {
      pending = false;
      if (!wanted) {
        sentinel.release().catch(() => {});
        return;
      }
      lock = sentinel;
      sentinel.addEventListener('release', () => {
        if (lock === sentinel) lock = null;
      });
    }, () => {
      pending = false;
    });
  }

  return {
    IDLE_PAUSE_MS,
    input(t) {
      lastInput = t;
    },
    expired(t) {
      return t - lastInput >= IDLE_PAUSE_MS;
    },
    hold() {
      wanted = true;
      const api = typeof navigator !== 'undefined' && navigator.wakeLock;
      if (api && !lock && !pending) request(api);
    },
    release() {
      wanted = false;
      if (!lock) return;
      const sentinel = lock;
      lock = null;
      sentinel.release().catch(() => {});
    },
  };
})();

if (typeof module !== 'undefined') module.exports = { Awake };
