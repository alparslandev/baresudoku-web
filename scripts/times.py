import json
import os
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE = "https://baresudoku.com/stats/?days=all&format=json"
KEYS = ("started", "finished", "timed", "seconds")


def main():
    request = urllib.request.Request(SOURCE, headers={"User-Agent": "baresudoku-build"})
    with urllib.request.urlopen(request, timeout=30) as response:
        stats = json.load(response)
    levels = [{k: int(level[k]) for k in KEYS} for level in stats["levels"]]
    if len(levels) != 5 or any(level["timed"] < 100 for level in levels):
        raise SystemExit("sayac verisi eksik: %s" % levels)
    out = {"from": stats["first"], "to": stats["today"], "levels": levels}
    with open(os.path.join(ROOT, "src", "times.json"), "w", encoding="utf-8") as f:
        f.write(json.dumps(out, separators=(",", ":")) + "\n")
    print("src/times.json:", out["from"], out["to"], sum(level["finished"] for level in levels), "biten oyun")


if __name__ == "__main__":
    main()
