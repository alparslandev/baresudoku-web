import json
import os

import guide
import i18n
import topics
from consts import SITE

HUB = "faq"
SLUGS = ["rules", "start", "notes", "solving", "stuck", "checking", "difficulty", "daily", "math", "history", "benefits", "app"]
SOURCE = "i18n/faq.json"
PAGE_KEYS = ["link", "title", "description", "h1", "intro"]
COMPLETE = ("en", "tr")
PAGE_LINKS = {"about", "iphone", "mac", "android"}


def fail(code, message):
    raise SystemExit("faq.json %s: %s" % (code, message))


def hub_path(code):
    return i18n.path(code) + HUB + "/"


def page_path(slug):
    return lambda code: hub_path(code) + slug + "/"


def link_keys():
    return topics.TOOL_PAGES + tuple(i18n.TOPIC_SLUGS) + tuple(i18n.TECHNIQUES) + tuple(PAGE_LINKS) + ("play", "how-to-play", "techniques", HUB) + tuple(HUB + "-" + slug for slug in SLUGS)


def texts_of(entry):
    out = [entry[k] for k in PAGE_KEYS if k != "intro"] + list(entry["intro"])
    for slug in SLUGS:
        page = entry["categories"][slug]
        out += [page[k] for k in PAGE_KEYS if k != "intro"] + list(page["intro"])
        for pair in page["qa"]:
            out += list(pair)
    return out


def check_page(code, where, page, intro_count):
    for k in PAGE_KEYS:
        if not page.get(k):
            fail(code, "%s.%s eksik" % (where, k))
    if len(page["title"]) > i18n.TITLE_MAX:
        fail(code, "%s.title %d karakter, en fazla %d" % (where, len(page["title"]), i18n.TITLE_MAX))
    low = i18n.DESCRIPTION_MIN_DENSE if code in i18n.DENSE else i18n.DESCRIPTION_MIN
    if not low <= len(page["description"]) <= i18n.DESCRIPTION_MAX:
        fail(code, "%s.description %d karakter, %d-%d olmali" % (where, len(page["description"]), low, i18n.DESCRIPTION_MAX))
    if not isinstance(page["intro"], list) or len(page["intro"]) != intro_count or not all(isinstance(p, str) and p for p in page["intro"]):
        fail(code, "%s.intro %d paragraf olmali" % (where, intro_count))


def check(code, entry, reference):
    check_page(code, "hub", entry, len(reference["intro"]))
    categories = entry.get("categories") or {}
    if sorted(categories) != sorted(SLUGS):
        fail(code, "kategoriler %s olmali" % ", ".join(SLUGS))
    for slug in SLUGS:
        page, ref = categories[slug], reference["categories"][slug]
        check_page(code, slug, page, len(ref["intro"]))
        qa = page.get("qa")
        if not isinstance(qa, list) or len(qa) != len(ref["qa"]):
            fail(code, "%s.qa %d soru olmali" % (slug, len(ref["qa"])))
        for pair in qa:
            if not isinstance(pair, list) or len(pair) != 2 or not pair[0] or not pair[1]:
                fail(code, "%s.qa her ogesi soru ve cevap olmali" % slug)
    allowed = set(link_keys())
    for text in texts_of(entry):
        if any(ch in text for ch in i18n.DASHES):
            fail(code, "uzun cizgi var: " + text[:60])
        if "{" in text or "}" in text:
            fail(code, "suslu parantez var: " + text[:60])
        for label, key in guide.LINK.findall(text):
            if key not in allowed:
                fail(code, "bilinmeyen baglanti anahtari %s: %s" % (key, text[:60]))


def load(languages):
    path = os.path.join(i18n.ROOT, SOURCE)
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        data = json.load(f)["languages"]
    for code in COMPLETE:
        if code not in data:
            fail(code, "dil eksik")
    for code, entry in data.items():
        if code not in languages:
            fail(code, "strings.json'da olmayan dil")
        check(code, entry, data["en"])
    return {code: data[code] for code in languages if code in data}


def resolver(code, dist):
    def exists(href):
        return os.path.exists(os.path.join(dist, href.strip("/"), "index.html"))

    def target(key):
        if key == HUB:
            return hub_path(code)
        if key.startswith(HUB + "-"):
            return page_path(key[len(HUB) + 1:])(code)
        href = i18n.path(code) + key + "/" if key in PAGE_LINKS else topics.link_target(code, key)
        if exists(href):
            return href
        return i18n.path("en") + key + "/" if key in PAGE_LINKS else topics.link_target("en", key)
    return target


def rich(text, target):
    return guide.LINK.sub(lambda m: '<a href="%s">%s</a>' % (target(m.group(2)), m.group(1)), guide.esc(text))


def hub_body(code, entry, site_entry, target, modified):
    parts = ["<h1>%s</h1>" % guide.esc(entry["h1"])]
    parts += ["<p>%s</p>" % rich(p, target) for p in entry["intro"]]
    for slug in SLUGS:
        page = entry["categories"][slug]
        href = page_path(slug)(code)
        parts.append('<h2><a href="%s">%s</a></h2>' % (href, guide.esc(page["h1"])))
        parts.append("<ul>%s</ul>" % "".join('<li><a href="%s#q%d">%s</a></li>' % (href, k + 1, guide.esc(question)) for k, (question, answer) in enumerate(page["qa"])))
    parts.append(guide.meta_html(site_entry, modified))
    return "\n".join(parts)


def page_body(code, slug, entry, site_entry, target, modified):
    page = entry["categories"][slug]
    parts = ["<h1>%s</h1>" % guide.esc(page["h1"])]
    parts += ["<p>%s</p>" % rich(p, target) for p in page["intro"]]
    for k, (question, answer) in enumerate(page["qa"]):
        parts.append('<h2 id="q%d">%s</h2>' % (k + 1, guide.esc(question)))
        parts.append("<p>%s</p>" % rich(answer, target))
    links = [(hub_path(code), entry["link"])] + [(page_path(other)(code), entry["categories"][other]["link"]) for other in SLUGS if other != slug]
    parts.append('<p class="pager">%s</p>' % "".join('<a href="%s">%s</a>' % (href, guide.esc(label)) for href, label in links))
    parts.append(guide.meta_html(site_entry, modified))
    return "\n".join(parts)


def hub_jsonld(code, url, entry, trail, dates, body):
    data = json.loads(guide.jsonld(code, url, entry["title"], entry["description"], entry["h1"], [], trail, dates[0], dates[1], body))
    for node in data["@graph"]:
        if node.get("@id") == url + "#webpage":
            node["@type"] = ["WebPage", "CollectionPage"]
            node.pop("mainEntity", None)
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def write_all(write, dist, template, css, faqs, site, guides, names, lastmod):
    count = 0
    dates = (topics.published(lastmod, SOURCE), lastmod)
    languages = {code: {"name": names[code]} for code in faqs}
    for code, entry in faqs.items():
        target = resolver(code, dist)
        hub_trail = [(entry["link"], hub_path(code))]
        url = SITE + hub_path(code)
        body = hub_body(code, entry, site[code], target, lastmod)
        out = guide.render(template, css, code, url, hub_path(code), entry["title"], entry["description"], guides[code], site[code], languages, body, hub_jsonld(code, url, entry, hub_trail, dates, body), hub_trail, dates, hub_path)
        write(dist, os.path.join(hub_path(code).strip("/"), "index.html"), out)
        count += 1
        for slug in SLUGS:
            page = entry["categories"][slug]
            resolve = page_path(slug)
            url = SITE + resolve(code)
            trail = hub_trail + [(page["link"], resolve(code))]
            body = page_body(code, slug, entry, site[code], target, lastmod)
            qa = [(question, guide.plain(answer)) for question, answer in page["qa"]]
            data = guide.jsonld(code, url, page["title"], page["description"], page["h1"], qa, trail, dates[0], dates[1], body)
            out = guide.render(template, css, code, url, resolve(code), page["title"], page["description"], guides[code], site[code], languages, body, data, trail, dates, resolve)
            write(dist, os.path.join(resolve(code).strip("/"), "index.html"), out)
            count += 1
    return count


def sitemap_groups(faqs):
    codes = list(faqs)
    return [(hub_path, codes)] + [(page_path(slug), codes) for slug in SLUGS]


def header_paths():
    return ["/" + HUB + "/*", "/:lang/" + HUB + "/*"]


def urls(faqs):
    return [hub_path(code) for code in faqs] + [page_path(slug)(code) for slug in SLUGS for code in faqs]


def llms_lines(faqs):
    if "en" not in faqs:
        return []
    entry = faqs["en"]
    lines = ["", "## Questions and answers", "- [%s](%s): %s" % (entry["h1"], SITE + hub_path("en"), entry["description"])]
    for slug in SLUGS:
        page = entry["categories"][slug]
        lines.append("- [%s](%s): %s" % (page["h1"], SITE + page_path(slug)("en"), page["description"]))
    return lines


def full_text_lines(faqs):
    if "en" not in faqs:
        return []
    entry = faqs["en"]
    lines = ["", "---", "", "# " + entry["h1"], ""] + [guide.plain(p) for p in entry["intro"]]
    for slug in SLUGS:
        page = entry["categories"][slug]
        lines += ["", "## " + page["h1"], "", SITE + page_path(slug)("en")]
        for i, (question, answer) in enumerate(page["qa"], 1):
            lines += ["", "### " + question, SITE + page_path(slug)("en") + "#q%d" % i, guide.plain(answer)]
    return lines
