import hashlib
import json
import os
import sys
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import i18n

KEY = "7f33bd9e0dc8c5e8bb6f0a533e5bf5be"
HOST = "baresudoku.com"
ENDPOINT = "https://api.indexnow.org/indexnow"
BASE = "https://" + HOST
PAGES = "pages.json"
PREVIOUS = os.path.join(ROOT, ".indexnow-previous.json")
AGENT = "baresudoku-indexnow"


def url_list(languages, guide_languages, daily_languages=(), solver_languages=(), print_languages=(), app_languages=(), topic_languages={}, about_languages=()):
    base = BASE
    pages = [base + i18n.path(code) for code in languages]
    pages += [base + i18n.path(code) + "daily/" for code in daily_languages]
    pages += [base + i18n.path(code) + "solver/" for code in solver_languages]
    pages += [base + i18n.path(code) + "print/" for code in print_languages]
    pages += [base + i18n.path(code) + slug + "/" for slug in i18n.APP_SLUGS for code in app_languages]
    pages += [base + i18n.path(code) + slug + "/" for slug in i18n.TOPIC_SLUGS for code in topic_languages.get(slug, ())]
    pages += [base + i18n.path(code) + "privacy/" for code in languages]
    pages += [base + i18n.path(code) + "about/" for code in about_languages]
    for code in guide_languages:
        pages.append(base + i18n.path(code) + "how-to-play/")
        pages.append(base + i18n.path(code) + "techniques/")
        slugs = i18n.techniques_of(guide_languages[code]) if isinstance(guide_languages, dict) else i18n.TECHNIQUES
        pages += [base + i18n.path(code) + "techniques/" + slug + "/" for slug in slugs]
    return pages + [base + "/sitemap.xml", base + "/llms.txt", base + "/llms-full.txt"] + removed_pages(base)


def removed_pages(base):
    path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "i18n", "removed.json")
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return [base + i18n.path(code) for code in json.load(f)["codes"]]


def fingerprints(dist, urls, volatile):
    marks = {}
    for url in urls:
        rel = url[len(BASE):]
        target = os.path.join(dist, rel.lstrip("/") + ("index.html" if rel.endswith("/") else ""))
        if not os.path.isfile(target):
            marks[rel] = "-"
            continue
        with open(target, encoding="utf-8") as f:
            text = f.read()
        for token in volatile:
            text = text.replace(token, "")
        marks[rel] = hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]
    return marks


def live_fingerprints():
    try:
        request = urllib.request.Request("%s/%s" % (BASE, PAGES), headers={"User-Agent": AGENT})
        with urllib.request.urlopen(request, timeout=20) as response:
            marks = json.loads(response.read().decode("utf-8"))
            return marks if isinstance(marks, dict) else None
    except Exception:
        return None


def changed_pages(previous, current):
    if previous is None:
        return sorted(current)
    return sorted([rel for rel in current if previous.get(rel) != current[rel]] + [rel for rel in previous if rel not in current])


def ping(urls):
    body = json.dumps({"host": HOST, "key": KEY, "keyLocation": "https://%s/%s.txt" % (HOST, KEY), "urlList": urls}).encode("utf-8")
    request = urllib.request.Request(ENDPOINT, data=body, headers={"Content-Type": "application/json; charset=utf-8"}, method="POST")
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code
    except Exception as error:
        return str(error)


def snapshot():
    marks = live_fingerprints()
    with open(PREVIOUS, "w", encoding="utf-8") as f:
        json.dump(marks, f)
    print("IndexNow: yayindaki sayfa izleri %s" % ("alindi (%d sayfa)" % len(marks) if marks is not None else "yok, tum sayfalar bildirilecek"))


def submit():
    with open(os.path.join(ROOT, "dist", PAGES), encoding="utf-8") as f:
        current = json.load(f)
    previous = None
    if os.path.exists(PREVIOUS):
        with open(PREVIOUS, encoding="utf-8") as f:
            previous = json.load(f)
        os.remove(PREVIOUS)
    pages = changed_pages(previous, current)
    if not pages:
        print("IndexNow: degisen sayfa yok (%d sayfa ayni)" % len(current))
        return
    print("IndexNow: %s (%d / %d URL)" % (ping([BASE + rel for rel in pages]), len(pages), len(current)))


if __name__ == "__main__":
    if "--snapshot" in sys.argv:
        snapshot()
    else:
        submit()
