"""Check generated FAQ targets and sitemap dates after a web build."""
import html
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit

DIST = Path(__file__).resolve().parents[1] / "dist"


def questions(data):
    if isinstance(data, list):
        for item in data:
            yield from questions(item)
    elif isinstance(data, dict):
        if data.get("@type") == "Question":
            yield data
        else:
            for item in data.values():
                yield from questions(item)


def check_page(path):
    source = path.read_text()
    canonical = re.search(r'rel="canonical" href="([^"]+)"', source)[1]
    count = 0
    assert '"Question"' not in source or '<script type="application/ld+json">' in source, path
    for script in re.findall(r'<script type="application/ld\+json">(.*?)</script>', source, re.S):
        for question in questions(json.loads(script)):
            count += 1
            target = canonical + "#q%d" % count
            assert question.get("url") == target, (path, question.get("url"), target)
            anchor = 'id="q%d"' % count
            assert source.count(anchor) == 1, (path, anchor)
            if "<h2 " + anchor in source:
                q, a = source.split(anchor + ">", 1)[1].split("</h2>", 1)
                a = a.split("<p>", 1)[1].split("</p>", 1)[0]
            else:
                before, after = source.split("<p " + anchor + ">", 1)
                q = before.rsplit("<summary>", 1)[1].split("</summary>", 1)[0]
                a = after.split("</p>", 1)[0]
            assert html.unescape(q) == question["name"], (path, target)
            assert html.unescape(re.sub(r"<[^>]*>", "", a)) == question["acceptedAnswer"]["text"], (path, target)
    return count


def check_puzzle_links(path):
    crawlable = re.search(r'href="[^"]*[?&]p=[^"]*"', path.read_text())
    assert crawlable is None, (path, crawlable and crawlable[0])


def check_apk_absent():
    for path in DIST.rglob("*"):
        if path.suffix in {".html", ".md", ".txt", ".json", ".xml"}:
            assert not re.search(r"\bAPK|\.apk\b|/releases\b", path.read_text()), path


def check_google_scope():
    def hidden(path):
        return (DIST / path / "index.html").read_text().count('<meta name="googlebot" content="noindex, follow">')

    for path in ("", "tr", "es", "sah", "zh-hans", "solver", "tr/solver", "de/solver", "no-ads", "tr/no-ads", "iphone", "faq", "tr/faq", "faq/app", "ja/techniques/x-wing"):
        assert hidden(path) == 0, path
    for path in ("es/solver", "sah/techniques", "zh-hant/daily", "de/faq", "de/faq/app", "sah/privacy"):
        assert hidden(path) == 1, path


def main():
    check_apk_absent()
    check_google_scope()
    index = ET.parse(DIST / "sitemap.xml").getroot()
    pages = answers = 0
    for entry in index:
        path = urlsplit(entry.findtext("{*}loc")).path.lstrip("/")
        sitemap = ET.parse(DIST / path).getroot()
        assert entry.findtext("{*}lastmod") == max(item.findtext("{*}lastmod") for item in sitemap), path
        for item in sitemap:
            page = urlsplit(item.findtext("{*}loc")).path.lstrip("/")
            answers += check_page(DIST / page / "index.html")
            check_puzzle_links(DIST / page / "index.html")
            pages += 1
    assert answers > 0
    print(f"{len(index)} maps, {pages} pages, {answers} answer links")


if __name__ == "__main__":
    main()
