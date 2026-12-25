import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import facts
import i18n

GENERATED = os.path.join(ROOT, "worker", "generated", "engine.js")
SCRIPT_TAG = '<script src="/agent.js" defer></script>'
NODE_EXPORT = re.compile(r"\nif \(typeof module !== 'undefined'\)[^\n]*\n?")
EXPORTS = "Sudoku, createExplainer, bit, PEERS, MASTER_RATING"
SINGLES = [("row", "Hidden single", "hidden-single"), ("col", "Hidden single", "hidden-single"), ("box", "Hidden single", "hidden-single"), ("naked", "Naked single", "naked-single")]
SEARCH_DOCUMENTATION = "https://developers.cloudflare.com/ai-search/how-to/search-for-agents/"


def read(*parts):
    with open(os.path.join(ROOT, *parts), encoding="utf-8") as f:
        return f.read()


def lower_first(text):
    return text[:1].lower() + text[1:]


def engine_module():
    keys, languages = i18n.load()
    strings = i18n.table(keys, languages["en"])
    texts = json.loads(read("i18n", "explain.json"))["languages"]["en"]
    sources = [NODE_EXPORT.sub("\n", read("src", name)).strip() for name in ("engine.js", "explain.js")]
    singles = [{"name": "%s, %s" % (family, lower_first(strings[i18n.index_of(keys, key)])), "family": family, "guide": slug} for key, family, slug in SINGLES]
    techniques = [{"name": facts.english_technique(tech), "guide": facts.tech_slug(tech)} for tech in range(len(i18n.FIXED_EXTRA) + 7)]
    data = {"texts": texts, "singles": singles, "techniques": techniques}
    constants = "\n".join("export const %s = %s;" % (name, json.dumps(value, ensure_ascii=False)) for name, value in data.items())
    return "%s\n%s\nexport { %s };\n" % ("\n".join(sources), constants, EXPORTS)


def write_engine():
    os.makedirs(os.path.dirname(GENERATED), exist_ok=True)
    with open(GENERATED, "w", encoding="utf-8") as f:
        f.write(engine_module())


def page_script():
    return read("src", "agent.js").replace("{{TOOLS}}", json.dumps(json.loads(read("worker", "tools.json")), separators=(",", ":")))


def meta_tags():
    site = json.loads(read("worker", "site.json"))
    pairs = [
        ("agent:instructions", site["searchInstructions"]),
        ("agent:endpoint", site["url"] + "/.well-known/search?q={query}"),
        ("agent:method", "GET"),
        ("agent:documentation", SEARCH_DOCUMENTATION),
    ]
    return "".join('<meta name="%s" content="%s">\n' % (name, html.escape(value, quote=True)) for name, value in pairs)


def search_entry(text, path):
    title = re.search(r"<title>(.*?)</title>", text, re.S)[1]
    description = re.search(r'<meta name="description" content="([^"]*)"', text)[1]
    heading = re.search(r"<h1[^>]*>(.*?)</h1>", text, re.S)
    entry = {"p": path, "t": html.unescape(title), "d": html.unescape(description)}
    if heading:
        entry["q"] = html.unescape(re.sub(r"<[^>]*>", "", heading[1]))
    return entry


def stamp_pages(dist, pages):
    tags = meta_tags()
    for path in pages:
        target = os.path.join(dist, path.strip("/"), "index.html")
        with open(target, encoding="utf-8") as f:
            text = f.read()
        if text.count("</head>") != 1 or text.count("</body>") != 1:
            raise SystemExit("arac etiketleri eklenemedi: " + target)
        with open(target, "w", encoding="utf-8") as f:
            f.write(text.replace("</head>", tags + "</head>").replace("</body>", SCRIPT_TAG + "\n</body>"))


def search_indexes(dist, pages):
    indexes = {}
    for path in pages:
        with open(os.path.join(dist, path.strip("/"), "index.html"), encoding="utf-8") as f:
            text = f.read()
        language = re.search(r'<html lang="([^"]+)"', text)[1].lower()
        indexes.setdefault(language, []).append(search_entry(text, path))
    return {language: json.dumps(entries, ensure_ascii=False, separators=(",", ":")) for language, entries in indexes.items()}


if __name__ == "__main__":
    write_engine()
