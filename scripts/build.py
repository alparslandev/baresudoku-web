import datetime
import hashlib
import html
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import i18n
import icons
import indexnow
import guide
import agents
import facts
import topics
import faq
from consts import SITE, NAME, AUTHOR, AUTHOR_URL, AUTHOR_LINKS, PERSON_ID, WEBSITE_ID, GAME_ID, WEB_REPO, ANDROID_REPO, ALTERNATIVETO, PLAY_URL, OG_IMAGE, SAME_AS, og_locale

TRACKED_LINKS = {"https://yarisradari.com": "https://yarisradari.com/?utm_source=baresudoku"}
ANDROID_ID = SITE + "/#android"
APK_URL = ANDROID_REPO + "/releases/latest/download/baresudoku.apk"
SCREENSHOT = "https://raw.githubusercontent.com/alparslandev/baresudoku/main/screenshot.png"
LICENSE_URL = WEB_REPO + "/blob/main/LICENSE"
ANDROID_LICENSE_URL = ANDROID_REPO + "/blob/main/LICENSE"
APPLE_SOURCE = ANDROID_REPO + "/tree/main/ios"
APK_FALLBACK = ("1.7", 53644)
APP_STORE_URL = "https://apps.apple.com/app/id6817510508"
APP_PARTS = ["core", "labels", "format", "language", "daily", "storage", "settings", "events", "stats", "archive", "compare", "timer", "board", "menu", "keyboard", "input", "play", "share", "banner", "stores", "app"]
APPLE_ID = SITE + "/#apple"
APPLE_NAME = NAME + ": No Ads"
APPLE_SYSTEMS = "iOS 15.0 or later, iPadOS 15.0 or later, macOS, tvOS, visionOS"
MICROSOFT_STORE_URL = "https://apps.microsoft.com/detail/9N6PCVLPMQ4F"
META_QUEST_URL = "https://www.meta.com/experiences/1531867130013993/"
APP_TARGETS = {"iphone": APP_STORE_URL, "mac": APP_STORE_URL + "?platform=mac", "android": PLAY_URL}
APP_SYSTEMS = {"iphone": "iOS 15.0 or later, iPadOS 15.0 or later", "mac": "macOS 12.0 or later", "android": "Android 8.0 or later"}
STORES = [("App Store", APP_STORE_URL), ("Google Play", PLAY_URL), ("Microsoft Store", MICROSOFT_STORE_URL), ("Meta Quest", META_QUEST_URL)]
AUDIENCES = [
    "iPhone and iPad: people who want a free Sudoku app with no ads, no account and no tracking that works offline",
    "Mac: people who want a free Sudoku app with no ads that can be played entirely from the keyboard",
    "Android: people who want a free, open source Sudoku app with no ads and no internet access, from Google Play or as a signed APK with no permissions",
    "Web browser, Chromebook and Linux: people who want to play free Sudoku online with no ads and no sign-up",
    "Learners: people who want hints that name the technique and explain the logic step by step, with a guide page for each technique",
    "Teachers: classrooms that need Sudoku with no ads, no accounts and no student data, plus printable puzzles with solutions",
    "Windows and Meta Quest: people who want the same game as a paid app from the Microsoft Store or the Meta Horizon Store",
]
BOTS = [
    "Googlebot", "Bingbot", "Applebot", "DuckDuckBot", "YandexBot", "Google-Extended", "GoogleOther", "GPTBot", "OAI-SearchBot",
    "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "anthropic-ai", "PerplexityBot", "Perplexity-User",
    "Applebot-Extended", "DuckAssistBot", "Amazonbot", "meta-externalagent", "meta-externalfetcher", "CCBot", "cohere-ai",
    "MistralAI-User", "YouBot", "Bytespider", "PetalBot",
]
CONTENT_SIGNAL = "Content-Signal: search=yes, ai-input=yes, ai-train=yes"
ROBOTS_DISALLOW = ["Disallow: /api/", "Disallow: /stats/"]
TOPIC_CODES = {}
FAQS = {}
ABOUT_CODES = []
JOB_TITLE = "Software Team Lead"
DAILY_FAQ_CODES = set()
CSP = "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; img-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
DISCOVERY_CACHE = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400"
PAGE_CACHE = "public, max-age=600, s-maxage=86400, stale-while-revalidate=604800"
TEXT_TYPES = (".html", ".txt", ".xml", ".webmanifest")


def read(*parts):
    with open(os.path.join(ROOT, *parts), encoding="utf-8") as f:
        return f.read()


def write(dist, rel, text):
    target = os.path.join(dist, rel)
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "w", encoding="utf-8") as f:
        f.write(text)


def url_of(code):
    return SITE + i18n.path(code)


def privacy_path(code):
    return i18n.path(code) + "privacy/"


def privacy_url(code):
    return SITE + privacy_path(code)


def about_path(code):
    return i18n.path(code) + "about/"


def about_url(code):
    return SITE + about_path(code)


def daily_path(code):
    return i18n.path(code) + "daily/"


def daily_url(code):
    return SITE + daily_path(code)


def solver_path(code):
    return i18n.path(code) + "solver/"


def solver_url(code):
    return SITE + solver_path(code)


def print_path(code):
    return i18n.path(code) + "print/"


def print_url(code):
    return SITE + print_path(code)


def app_path(slug):
    return lambda code: i18n.path(code) + slug + "/"


def app_links(code, entry, skip=None):
    return " · ".join('<a href="%s">%s</a>' % (app_path(slug)(code), esc(entry["apps"][slug]["h1"])) for slug in i18n.APP_SLUGS if slug != skip)


SIBLING_SITE = "https://baresolitaire.com/"
SIBLING_NAME = "Bare Solitaire"
SIBLING_CODES = {"ar", "az", "azb", "ba", "bg", "bn", "ca", "crh", "cs", "da", "de", "el", "es", "et", "fa", "fi", "fr", "he", "hi", "hr", "hu", "id", "it", "ja", "kaa", "kk", "ko", "kum", "ky", "lt", "lv", "ms", "nb", "nl", "pl", "pt", "qxq", "ro", "ru", "sah", "sk", "sl", "sr", "sv", "ta", "te", "th", "tk", "tl", "tr", "tt", "ug", "uk", "ur", "uz", "vi", "zh-hans", "zh-hant"}


def sibling_link(code):
    return ' · <a href="%s">%s</a>' % (SIBLING_SITE + (code + "/" if code in SIBLING_CODES else ""), SIBLING_NAME)


def store_link():
    return "".join(' · <a href="%s">%s</a>' % (url, label) for label, url in STORES)


def esc(text):
    return html.escape(text, quote=True)


def fill(text, version, size):
    return text.replace("{version}", version).replace("{size}", str(size))


def run(args, timeout):
    return subprocess.check_output(args, cwd=ROOT, stderr=subprocess.DEVNULL, timeout=timeout).decode("utf-8").strip()


def lastmod_date(*paths):
    try:
        value = run(["git", "log", "-1", "--format=%cs", "--", *(paths or ("src", "i18n", "static"))], 10)
    except Exception:
        value = ""
    return value or datetime.date.today().isoformat()


def web_version():
    try:
        return "1." + run(["git", "rev-list", "--count", "HEAD"], 10)
    except Exception:
        return "1.0"


def android_release():
    try:
        value = run(["gh", "api", "repos/alparslandev/baresudoku/releases/latest", "--jq", '.tag_name + " " + ([.assets[] | select(.name == "baresudoku.apk") | .size] | first | tostring)'], 15)
        tag, size = value.split()
        return tag.lstrip("v"), int(size)
    except Exception:
        return APK_FALLBACK


def kilobytes(size_bytes):
    return (size_bytes + 500) // 1000


def language_links(languages):
    return "".join('<a href="%s" hreflang="%s" lang="%s">%s</a>' % (i18n.path(code), code, code, esc(languages[code][0])) for code in languages)


def content(code, entry, languages, version, size, lastmod, web, learn, solver_codes, print_codes):
    def f(text):
        return esc(fill(text, version, size))
    parts = ['<section id="about">', "<h1>%s</h1>" % f(entry["h1"]), "<p>%s</p>" % f(entry["intro"])]
    parts.append("<h2>%s</h2>" % f(entry["featuresHeading"]))
    parts.append("<ul>%s</ul>" % "".join("<li>%s</li>" % f(item) for item in entry["features"]))
    parts.append("<h2>%s</h2>" % f(entry["platformsHeading"]))
    parts.append("<ul>%s</ul>" % "".join("<li>%s</li>" % f(item) for item in entry["platforms"]))
    if learn:
        extras = []
        if code in solver_codes:
            extras.append((solver_path(code), entry["solver"]["link"]))
        if code in print_codes:
            extras.append((print_path(code), entry["print"]["link"]))
        extras += topics.home_links(code, entry, TOPIC_CODES)
        if code in FAQS:
            extras.append((faq.hub_path(code), FAQS[code]["link"]))
        parts.append(guide.learn_block(code, learn, extras))
    parts.append("<h2>%s</h2>" % f(entry["appleHeading"]))
    parts.append('<p>%s <a href="%s">%s</a></p>' % (f(entry["apple"]), APP_STORE_URL, f(entry["appleLink"])))
    parts.append("<h2>%s</h2>" % f(entry["androidHeading"]))
    parts.append('<p>%s <a href="%s">%s</a> · <a href="%s">%s</a></p>' % (f(entry["android"]), PLAY_URL, f(entry["androidPlayLink"]), APK_URL, f(entry["androidLink"])))
    if entry.get("apps"):
        parts.append("<p>%s</p>" % app_links(code, entry))
    parts.append("<h2>%s</h2>" % f(entry["privacyHeading"]))
    parts.append("<p>%s</p>" % f(entry["privacy"]))
    parts.append("<h2>%s</h2>" % f(entry["faqHeading"]))
    parts += guide.answer_details([(fill(q, version, size), fill(a, version, size)) for q, a in entry["faq"]])

    author_links = "".join(' · <a href="%s" rel="me">%s</a>' % (TRACKED_LINKS.get(url, url), esc(label)) for label, url in AUTHOR_LINKS)
    about_link = '<a href="%s">%s</a> · ' % (about_path(code), f(entry["about"]["link"])) if code in ABOUT_CODES else ""
    parts.append('<p class="meta">%s%s · Web %s · Android %s%s · <a href="%s">%s</a> · <a href="%s">%s</a> · %s<a href="%s">%s</a> · %s <time datetime="%s">%s</time></p>' % (
        f(entry["madeBy"]), author_links, web, version, store_link() + sibling_link(code), WEB_REPO, f(entry["source"]), ANDROID_REPO, f(entry["androidSource"]), about_link, privacy_path(code), f(entry["privacyHeading"]), f(entry["updated"]), lastmod, lastmod))
    parts.append('<nav aria-label="%s">%s</nav>' % (f(entry["languagesLabel"]), language_links(languages)))
    parts.append("</section>")
    return "\n".join(parts)


def daily_faq(code, entry):
    return topics.filled_faq(entry["dailyFaq"], facts.values(code)) if code in DAILY_FAQ_CODES else []


def daily_content(code, entry, daily_codes, play_label):
    parts = ['<section id="about">', "<h1>%s</h1>" % esc(entry["dailyH1"]), "<p>%s</p>" % esc(entry["dailyIntro"])]
    parts.append('<p><a href="%s">%s</a></p>' % (i18n.path(code), esc(play_label)))
    faq = daily_faq(code, entry)
    if faq:
        parts += guide.faq_html(entry["faqHeading"], faq)
    parts.append(SITE_LINKS)
    parts.append('<nav aria-label="%s">%s</nav>' % (esc(entry["languagesLabel"]), "".join('<a href="%s" hreflang="%s" lang="%s">%s</a>' % (daily_path(c), c, c, esc(daily_codes[c])) for c in daily_codes)))
    parts.append("</section>")
    return "\n".join(parts)


def tool_jsonld(code, url, tool, lastmod):
    faq = guide.question_nodes(url, tool["faq"])
    graph = [
        {"@type": "WebSite", "@id": WEBSITE_ID, "url": SITE + "/", "name": NAME, "publisher": {"@id": PERSON_ID}},
        person_node(),
        {
            "@type": ["WebPage", "FAQPage"], "@id": url + "#webpage", "url": url, "name": tool["title"], "description": tool["description"],
            "inLanguage": code, "dateModified": lastmod, "isPartOf": {"@id": WEBSITE_ID}, "about": {"@id": GAME_ID}, "breadcrumb": {"@id": url + "#breadcrumb"},
            "primaryImageOfPage": {"@type": "ImageObject", "contentUrl": OG_IMAGE, "width": 1200, "height": 630}, "mainEntity": faq,
        },
        {
            "@type": "SoftwareApplication", "@id": url + "#app", "name": tool["h1"], "url": url, "applicationCategory": "UtilitiesApplication",
            "operatingSystem": "Any", "browserRequirements": "Requires JavaScript", "isAccessibleForFree": True, "offers": offer(), "author": {"@id": PERSON_ID},
        },
        {"@type": "BreadcrumbList", "@id": url + "#breadcrumb", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": NAME, "item": url_of(code)},
            {"@type": "ListItem", "position": 2, "name": tool["h1"], "item": url},
        ]},
    ]
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def solver_page(template, css, table, code, entry, guide_entry, explain, languages, solver_codes, lastmod, play_label):
    solver = entry["solver"]
    labels = guide_entry["labels"]
    alternates = ['<link rel="alternate" hreflang="%s" href="%s">' % (c, solver_url(c)) for c in solver_codes]
    alternates.append('<link rel="alternate" hreflang="x-default" href="%s">' % solver_url("en"))
    guide_links = {slug: guide.tech_path(code, slug) for slug in guide_entry["tech"]}
    local = {"name": languages[code][0], "s": table[code], "solver": {k: v for k, v in solver.items() if k in i18n.SOLVER_KEYS and k != "faq"}, "guide": guide_links, "play": i18n.path(code), "explain": explain}
    faq = "".join(guide.answer_details(solver["faq"]))
    crumbs = '<a href="%s">%s</a><span>›</span><span aria-current="page">%s</span>' % (i18n.path(code), NAME, esc(solver["h1"]))
    values = {
        "{{LANG}}": code,
        "{{DIR}}": "rtl" if code in i18n.RTL else "ltr",
        "{{TITLE}}": esc(solver["title"]),
        "{{DESCRIPTION}}": esc(solver["description"]),
        "{{URL}}": solver_url(code),
        "{{ALTERNATES}}": "\n".join(alternates),
        "{{OG_LOCALE}}": og_locale(code),
        "{{OG_ALT}}": esc(entry["ogAlt"]),
        "{{JSONLD}}": tool_jsonld(code, solver_url(code), solver, lastmod),
        "{{CSS}}": css,
        "{{CRUMBS_LABEL}}": esc(labels["breadcrumb"]),
        "{{CRUMBS}}": crumbs,
        "{{H1}}": esc(solver["h1"]),
        "{{INTRO}}": esc(solver["intro"]),
        "{{SECTIONS}}": topics.solver_html(code, solver, guide_entry, table[code]),
        "{{PASTE}}": esc(solver["paste"]),
        "{{NEXT}}": esc(solver["next"]),
        "{{SOLVE}}": esc(solver["solve"]),
        "{{PLAY_PUZZLE}}": esc(labels.get("playExample") or labels["play"]),
        "{{EXAMPLE}}": esc(solver["example"]),
        "{{CLEAR}}": esc(solver["clear"]),
        "{{EDIT}}": esc(solver["edit"]),
        "{{FAQ}}": "<h2>%s</h2>%s" % (esc(entry["faqHeading"]), faq),
        "{{PLAY_PATH}}": i18n.path(code),
        "{{PLAY}}": esc(play_label),
        "{{TECH_PATH}}": guide.index_path(code),
        "{{TECHNIQUES}}": esc(labels["techniques"]),
        "{{LANGUAGES_LABEL}}": esc(entry["languagesLabel"]),
        "{{LANGUAGE_LINKS}}": "".join('<a href="%s" hreflang="%s" lang="%s">%s</a>' % (solver_path(c), c, c, esc(languages[c][0])) for c in solver_codes),
        "{{L}}": json.dumps(local, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c"),
    }
    out = template
    for key, value in values.items():
        out = out.replace(key, value)
    return out


def print_page(template, css, table, code, entry, guide_entry, languages, print_codes, solver_codes, lastmod, play_label):
    texts = entry["print"]
    labels = guide_entry["labels"]
    alternates = ['<link rel="alternate" hreflang="%s" href="%s">' % (c, print_url(c)) for c in print_codes]
    alternates.append('<link rel="alternate" hreflang="x-default" href="%s">' % print_url("en"))
    local = {"name": languages[code][0], "s": table[code], "print": {k: v for k, v in texts.items() if k != "faq"}}
    faq = "".join(guide.answer_details(texts["faq"]))
    crumbs = '<a href="%s">%s</a><span>›</span><span aria-current="page">%s</span>' % (i18n.path(code), NAME, esc(texts["h1"]))
    second = (solver_path(code), entry["solver"]["link"]) if code in solver_codes else (guide.index_path(code), labels["techniques"])
    values = {
        "{{LANG}}": code,
        "{{DIR}}": "rtl" if code in i18n.RTL else "ltr",
        "{{TITLE}}": esc(texts["title"]),
        "{{DESCRIPTION}}": esc(texts["description"]),
        "{{URL}}": print_url(code),
        "{{ALTERNATES}}": "\n".join(alternates),
        "{{OG_LOCALE}}": og_locale(code),
        "{{OG_ALT}}": esc(entry["ogAlt"]),
        "{{JSONLD}}": tool_jsonld(code, print_url(code), texts, lastmod),
        "{{CSS}}": css,
        "{{CRUMBS_LABEL}}": esc(labels["breadcrumb"]),
        "{{CRUMBS}}": crumbs,
        "{{H1}}": esc(texts["h1"]),
        "{{INTRO}}": esc(texts["intro"]),
        "{{LEVEL}}": esc(texts["level"]),
        "{{COUNT}}": esc(texts["count"]),
        "{{SOLUTIONS}}": esc(texts["solutions"]),
        "{{PRINT}}": esc(texts["print"]),
        "{{REFRESH}}": esc(texts["refresh"]),
        "{{SOLUTIONS_HEADING}}": esc(texts["solutionsHeading"]),
        "{{FAQ}}": "<h2>%s</h2>%s" % (esc(entry["faqHeading"]), faq),
        "{{PLAY_PATH}}": i18n.path(code),
        "{{PLAY}}": esc(play_label),
        "{{SECOND_PATH}}": second[0],
        "{{SECOND}}": esc(second[1]),
        "{{LANGUAGES_LABEL}}": esc(entry["languagesLabel"]),
        "{{LANGUAGE_LINKS}}": "".join('<a href="%s" hreflang="%s" lang="%s">%s</a>' % (print_path(c), c, c, esc(languages[c][0])) for c in print_codes),
        "{{L}}": json.dumps(local, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c"),
    }
    out = template
    for key, value in values.items():
        out = out.replace(key, value)
    return out


def daily_jsonld(code, entry, lastmod):
    faq = daily_faq(code, entry)
    graph = [
        {"@type": "WebSite", "@id": WEBSITE_ID, "url": SITE + "/", "name": NAME, "publisher": {"@id": PERSON_ID}},
        person_node(),
        {
            "@type": ["WebPage", "FAQPage"] if faq else "WebPage", "@id": daily_url(code) + "#webpage", "url": daily_url(code), "name": entry["dailyTitle"], "description": entry["dailyDescription"],
            "inLanguage": code, "dateModified": lastmod, "isPartOf": {"@id": WEBSITE_ID}, "about": {"@id": GAME_ID},
            "primaryImageOfPage": {"@type": "ImageObject", "contentUrl": OG_IMAGE, "width": 1200, "height": 630},
        },
    ]
    if faq:
        graph[2]["mainEntity"] = guide.question_nodes(daily_url(code), faq)
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def offer():
    return {"@type": "Offer", "price": "0", "priceCurrency": "USD"}


def jsonld(code, entry, languages, version, size, lastmod, web):
    def f(text):
        return fill(text, version, size)
    codes = list(languages)
    faq = guide.question_nodes(url_of(code), [(f(q), f(a)) for q, a in entry["faq"]])
    graph = [
        {"@type": "WebSite", "@id": WEBSITE_ID, "url": SITE + "/", "name": NAME, "inLanguage": codes, "publisher": {"@id": PERSON_ID}},
        person_node(),
        {
            "@type": ["WebApplication", "VideoGame"], "@id": GAME_ID, "name": NAME, "url": SITE + "/", "description": f(entry["description"]),
            "applicationCategory": "GameApplication", "genre": "Puzzle", "gamePlatform": "Web browser", "playMode": "SinglePlayer",
            "numberOfPlayers": {"@type": "QuantitativeValue", "value": 1}, "operatingSystem": "Any", "browserRequirements": "Requires JavaScript",
            "isAccessibleForFree": True, "isFamilyFriendly": True, "offers": offer(), "inLanguage": codes, "softwareVersion": web,
            "featureList": [f(item) for item in entry["features"]], "image": OG_IMAGE, "dateModified": lastmod, "license": LICENSE_URL,
            "sameAs": [WEB_REPO, ANDROID_REPO] + [url for _, url in STORES] + [ALTERNATIVETO], "author": {"@id": PERSON_ID}, "publisher": {"@id": PERSON_ID},
        },
        {
            "@type": "MobileApplication", "@id": APPLE_ID, "name": APPLE_NAME, "description": f(entry["apple"]), "url": APP_STORE_URL,
            "applicationCategory": "GameApplication", "operatingSystem": APPLE_SYSTEMS, "installUrl": APP_STORE_URL,
            "isAccessibleForFree": True, "offers": offer(), "sameAs": APP_STORE_URL, "author": {"@id": PERSON_ID},
        },
        {
            "@type": "MobileApplication", "@id": ANDROID_ID, "name": NAME + " for Android", "description": f(entry["android"]), "url": ANDROID_REPO,
            "applicationCategory": "GameApplication", "operatingSystem": "Android 8.0 or later", "softwareVersion": version, "fileSize": "%d KB" % size,
            "downloadUrl": APK_URL, "installUrl": PLAY_URL, "releaseNotes": ANDROID_REPO + "/releases",
            "isAccessibleForFree": True, "offers": offer(), "license": ANDROID_LICENSE_URL, "identifier": "com.baresudoku",
            "screenshot": {"@type": "ImageObject", "contentUrl": SCREENSHOT, "width": 320, "height": 720}, "sameAs": [PLAY_URL, ANDROID_REPO],
            "author": {"@id": PERSON_ID},
        },
        {
            "@type": "SoftwareSourceCode", "@id": SITE + "/#web-source", "name": NAME + " web source code", "codeRepository": WEB_REPO,
            "programmingLanguage": "JavaScript", "runtimePlatform": "Web browser", "license": LICENSE_URL, "targetProduct": {"@id": GAME_ID},
            "author": {"@id": PERSON_ID},
        },
        {
            "@type": "SoftwareSourceCode", "@id": SITE + "/#android-source", "name": NAME + " Android source code", "codeRepository": ANDROID_REPO,
            "programmingLanguage": "Java", "runtimePlatform": "Android", "license": ANDROID_LICENSE_URL, "targetProduct": {"@id": ANDROID_ID},
            "author": {"@id": PERSON_ID},
        },
        {
            "@type": "SoftwareSourceCode", "@id": SITE + "/#apple-source", "name": NAME + " Apple apps source code", "codeRepository": APPLE_SOURCE,
            "programmingLanguage": ["C", "Objective-C"], "runtimePlatform": "iOS, iPadOS, macOS, tvOS, visionOS", "license": ANDROID_LICENSE_URL, "targetProduct": {"@id": APPLE_ID},
            "author": {"@id": PERSON_ID},
        },
        {
            "@type": ["WebPage", "FAQPage"], "@id": url_of(code) + "#webpage", "url": url_of(code), "name": f(entry["title"]),
            "description": f(entry["description"]), "inLanguage": code, "dateModified": lastmod, "isPartOf": {"@id": WEBSITE_ID},
            "about": {"@id": GAME_ID}, "primaryImageOfPage": {"@type": "ImageObject", "contentUrl": OG_IMAGE, "width": 1200, "height": 630},
            "mainEntity": faq,
        },
    ]
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def weekly_puzzles():
    with open(os.path.join(ROOT, "src", "weekly.json"), encoding="utf-8") as f:
        return json.load(f)


def weekly_range():
    weeks = sorted(weekly_puzzles())
    return {"first": weeks[0], "last": weeks[-1]}


def page(template, css, table, code, entry, languages, version, size, lastmod, web, learn, daily_codes, solver_codes, print_codes, mode="play", play_label=""):
    def f(text):
        return esc(fill(text, version, size))
    daily = mode == "daily"
    codes = daily_codes if daily else languages
    resolve = daily_url if daily else url_of
    alternates = ['<link rel="alternate" hreflang="%s" href="%s">' % (c, resolve(c)) for c in codes]
    alternates.append('<link rel="alternate" hreflang="x-default" href="%s">' % resolve("en"))
    options = "".join('<option value="%s">%s</option>' % (c, esc(languages[c][0])) for c in languages)
    local = {"name": languages[code][0], "rtl": code in i18n.RTL, "s": table[code], "mode": mode, "daily": daily_path(code) if code in daily_codes else "", "solver": solver_path(code) if code in solver_codes else ""}
    if daily:
        local["weekly"] = weekly_range()
    play = i18n.android_play(entry)
    if play:
        local["play"] = dict(play, get=entry["androidPlayLink"], url=PLAY_URL)
    local["stores"] = {"apple": entry["appleLink"], "appleUrl": APP_STORE_URL, "android": entry["androidPlayLink"], "androidUrl": PLAY_URL, "note": entry.get("appNote", "")}
    values = {
        "{{LANG}}": code,
        "{{DIR}}": "rtl" if code in i18n.RTL else "ltr",
        "{{TITLE}}": f(entry["dailyTitle"] if daily else entry["title"]),
        "{{DESCRIPTION}}": f(entry["dailyDescription"] if daily else entry["description"]),
        "{{URL}}": resolve(code),
        "{{ALTERNATES}}": "\n".join(alternates),
        "{{OG_LOCALE}}": og_locale(code),
        "{{OG_ALT}}": f(entry["ogAlt"]),
        "{{JSONLD}}": daily_jsonld(code, entry, lastmod) if daily else jsonld(code, entry, languages, version, size, lastmod, web),
        "{{CONTENT}}": daily_content(code, entry, daily_codes, play_label) if daily else content(code, entry, languages, version, size, lastmod, web, learn, solver_codes, print_codes),
        "{{WEB_VERSION}}": web,
        "{{CSS}}": css,
        "{{OPTIONS}}": options,
        "{{L}}": json.dumps(local, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c"),
    }
    out = template
    for key, value in values.items():
        out = out.replace(key, value)
    return out


DYNAMIC_REDIRECTS = 41
RETIRED_PAGES = ["killer", "diagonal", "mini"]


def removed_languages():
    path = os.path.join(ROOT, "i18n", "removed.json")
    if not os.path.exists(path):
        return {"codes": [], "paths": []}
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def redirects_file(removed):
    static = ["/security.txt /.well-known/security.txt 301"] + ["/%s/ / 301" % page for page in RETIRED_PAGES]
    dynamic = []
    for k, code in enumerate(removed["codes"]):
        base = i18n.path(code)
        static.append("%s / 301" % base.rstrip("/"))
        if k < DYNAMIC_REDIRECTS:
            dynamic.append("%s* /:splat 301" % base)
            continue
        static.append("%s / 301" % base)
        static.append("%sprivacy/ /privacy/ 301" % base)
        for rel in removed["paths"]:
            static.append("%s%s /%s 301" % (base, rel, rel))
    dynamic += ["/:lang/%s/ /:lang/ 301" % page for page in RETIRED_PAGES]
    static += ["/learn /techniques/ 301", "/learn/ /techniques/ 301", "/learn/how-to-play/ /how-to-play/ 301"]
    dynamic += ["/learn/* /techniques/:splat 301", "/:lang/learn/* /:lang/techniques/:splat 301"]
    return "\n".join(static + dynamic) + "\n"


HEADER_RULES = 100


def headers_file(sitemaps):
    lines = [
        "/*",
        "  Strict-Transport-Security: max-age=31536000; includeSubDomains",
        "  X-Content-Type-Options: nosniff",
        "  X-Frame-Options: DENY",
        "  Referrer-Policy: strict-origin-when-cross-origin",
        "  Permissions-Policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()",
        "  Cross-Origin-Opener-Policy: same-origin",
        "  Content-Security-Policy: " + CSP,
        "/404",
        "  X-Robots-Tag: noindex",
    ]
    for path in guide.header_paths() + topics.header_paths() + faq.header_paths():
        lines += [path, "  Content-Type: text/html; charset=utf-8", "  Cache-Control: " + PAGE_CACHE]
    for path, content_type in (
        ("/robots.txt", "text/plain; charset=utf-8"),
        ("/sitemap.xml", "application/xml; charset=utf-8"),
        ("/llms.txt", "text/plain; charset=utf-8"),
        ("/llms-full.txt", "text/plain; charset=utf-8"),
        ("/humans.txt", "text/plain; charset=utf-8"),
        ("/.well-known/security.txt", "text/plain; charset=utf-8"),
    ):
        lines += [path, "  Content-Type: " + content_type, "  Cache-Control: " + DISCOVERY_CACHE]
    for name in sitemaps:
        lines += ["/" + name, "  Content-Type: application/xml; charset=utf-8", "  Cache-Control: " + DISCOVERY_CACHE]
    lines += ["/manifest.webmanifest", "  Content-Type: application/manifest+json; charset=utf-8", "  Cache-Control: public, max-age=86400"]
    lines += ["/data/*", "  Content-Type: application/json; charset=utf-8", "  Cache-Control: " + DISCOVERY_CACHE, "  Access-Control-Allow-Origin: *"]
    lines += ["/search/*", "  X-Robots-Tag: noindex", "  Cache-Control: " + DISCOVERY_CACHE]
    for path in ("/icon.svg", "/favicon.ico", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png", "/og.png"):
        lines += [path, "  Cache-Control: public, max-age=2592000"]
    rules = sum(1 for line in lines if line.startswith("/"))
    if rules > HEADER_RULES:
        raise SystemExit("_headers: %d kural, Cloudflare siniri %d" % (rules, HEADER_RULES))
    return "\n".join(lines) + "\n"


def robots_file():
    lines = ["User-agent: *", CONTENT_SIGNAL, "Allow: /"] + ROBOTS_DISALLOW + [""]
    lines += ["User-agent: " + bot for bot in BOTS]
    lines += [CONTENT_SIGNAL, "Allow: /"] + ROBOTS_DISALLOW + ["", "Sitemap: %s/sitemap.xml" % SITE]
    return "\n".join(lines) + "\n"


def alternate_links(languages, resolve, tag):
    links = [tag % (c, resolve(c)) for c in languages]
    links.append(tag % ("x-default", resolve("en")))
    return links


def url_entries(codes, resolve, lastmod_of):
    urls = []
    for c in codes:
        links = "".join('<xhtml:link rel="alternate" hreflang="%s" href="%s"/>' % (h, SITE + resolve(c2)) for c2, h in [(x, x) for x in codes] + [("en", "x-default")])
        urls.append("<url><loc>%s</loc><lastmod>%s</lastmod>%s</url>\n" % (SITE + resolve(c), lastmod_of(c), links))
    return urls


def urlset_of(urls):
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n%s</urlset>\n' % "".join(urls)


def urlset(codes, resolve, lastmod_of):
    return urlset_of(url_entries(codes, resolve, lastmod_of))


def sitemap_files(languages, guide_languages, lastmod, faq_date, guide_dates, daily_codes, solver_codes, print_codes, app_codes, topic_codes):
    files = {"sitemap-play.xml": urlset(languages, i18n.path, lambda c: lastmod), "sitemap-daily.xml": urlset(list(daily_codes), daily_path, lambda c: lastmod), "sitemap-solver.xml": urlset(solver_codes, solver_path, lambda c: lastmod), "sitemap-print.xml": urlset(print_codes, print_path, lambda c: lastmod), "sitemap-privacy.xml": urlset(languages, privacy_path, lambda c: lastmod), "sitemap-about.xml": urlset(ABOUT_CODES, about_path, lambda c: lastmod)}
    for slug in i18n.APP_SLUGS:
        files["sitemap-%s.xml" % slug] = urlset(app_codes, app_path(slug), lambda c: lastmod)
    for slug in i18n.TOPIC_SLUGS:
        files["sitemap-%s.xml" % slug] = urlset(topic_codes[slug], topics.path(slug), lambda c: lastmod)
    for name, resolve, codes in guide.sitemap_groups(guide_languages):
        files["sitemap-%s.xml" % name] = urlset(codes, resolve, lambda c: guide_dates[c][1])
    if FAQS:
        files["sitemap-%s.xml" % faq.HUB] = urlset_of([url for resolve, codes in faq.sitemap_groups(FAQS) for url in url_entries(codes, resolve, lambda c: faq_date)])
    def newest(xml):
        return max(re.findall(r"<lastmod>([^<]+)</lastmod>", xml))
    entries = "".join("<sitemap><loc>%s/%s</loc><lastmod>%s</lastmod></sitemap>\n" % (SITE, name, newest(xml)) for name, xml in files.items())
    files["sitemap.xml"] = '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s</sitemapindex>\n' % entries
    return files


def privacy_page(template, css, code, entry, languages, lastmod):
    def f(text):
        return esc(text)
    body = ["<p>%s</p>" % f(entry["privacy"])]
    if entry.get("privacyExtra"):
        body.append("<p>%s</p>" % f(entry["privacyExtra"]))
    if entry.get("privacyBoard"):
        body.append("<p>%s</p>" % f(entry["privacyBoard"]))
    body.append('<p><a href="%s/issues">GitHub</a></p>' % WEB_REPO)
    values = {
        "{{LANG}}": code,
        "{{DIR}}": "rtl" if code in i18n.RTL else "ltr",
        "{{TITLE}}": f(entry["privacyHeading"]) + " · " + NAME,
        "{{DESCRIPTION}}": f(entry["privacy"]),
        "{{URL}}": privacy_url(code),
        "{{ALTERNATES}}": "\n".join(alternate_links(languages, privacy_url, '<link rel="alternate" hreflang="%s" href="%s">')),
        "{{CSS}}": css,
        "{{HEADING}}": f(entry["privacyHeading"]),
        "{{BODY}}": "\n".join(body),
        "{{HOME}}": i18n.path(code),
        "{{LASTMOD}}": lastmod,
        "{{LANGUAGES_LABEL}}": f(entry["languagesLabel"]),
        "{{LANGUAGE_LINKS}}": "".join('<a href="%s" hreflang="%s" lang="%s">%s</a>' % (privacy_path(c), c, c, esc(languages[c][0])) for c in languages),
    }
    out = template
    for key, value in values.items():
        out = out.replace(key, value)
    return out


def person_node():
    return {"@type": "Person", "@id": PERSON_ID, "name": AUTHOR, "alternateName": "alparslandev", "jobTitle": JOB_TITLE, "url": AUTHOR_URL, "sameAs": SAME_AS}


def about_page(template, css, code, entry, codes, languages, version, size, lastmod):
    def plain(text):
        return fill(text, version, size)

    def f(text):
        return esc(plain(text))
    texts = entry["about"]
    url = about_url(code)
    graph = [
        {
            "@type": "AboutPage", "@id": url + "#webpage", "url": url, "name": plain(texts["heading"]), "description": plain(texts["description"]),
            "inLanguage": code, "dateModified": lastmod, "isPartOf": {"@id": WEBSITE_ID}, "about": {"@id": GAME_ID}, "mainEntity": {"@id": PERSON_ID}, "author": {"@id": PERSON_ID},
        },
        person_node(),
        {
            "@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": NAME, "item": url_of(code)},
                {"@type": "ListItem", "position": 2, "name": plain(texts["link"]), "item": url},
            ],
        },
    ]
    body = ["<p>%s</p>" % f(paragraph) for paragraph in texts["text"]]
    links = [(AUTHOR, AUTHOR_URL)] + [(label, link) for label, link in AUTHOR_LINKS] + [("GitHub", SAME_AS[0])]
    body.append("<p>%s</p>" % " · ".join('<a href="%s" rel="me">%s</a>' % (TRACKED_LINKS.get(link, link), esc(label)) for label, link in links))
    body.append('<script type="application/ld+json">%s</script>' % json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c"))
    values = {
        "{{LANG}}": code,
        "{{DIR}}": "rtl" if code in i18n.RTL else "ltr",
        "{{TITLE}}": f(texts["heading"]) + " · " + f(texts["link"]),
        "{{DESCRIPTION}}": f(texts["description"]),
        "{{URL}}": url,
        "{{ALTERNATES}}": "\n".join(alternate_links(codes, about_url, '<link rel="alternate" hreflang="%s" href="%s">')),
        "{{CSS}}": css,
        "{{HEADING}}": f(texts["heading"]),
        "{{BODY}}": "\n".join(body),
        "{{HOME}}": i18n.path(code),
        "{{LASTMOD}}": lastmod,
        "{{LANGUAGES_LABEL}}": esc(entry["languagesLabel"]),
        "{{LANGUAGE_LINKS}}": "".join('<a href="%s" hreflang="%s" lang="%s">%s</a>' % (about_path(c), c, c, esc(languages[c][0])) for c in codes),
    }
    out = template
    for key, value in values.items():
        out = out.replace(key, value)
    return out


def app_page(template, css, code, entry, slug, codes, languages, version, size, lastmod):
    def plain(text):
        return fill(text, version, size)

    def f(text):
        return esc(plain(text))
    texts = entry["apps"][slug]
    resolve = app_path(slug)
    url = SITE + resolve(code)
    target = APP_TARGETS[slug]
    faq = guide.question_nodes(url, [(plain(q), plain(a)) for q, a in texts["faq"]])
    graph = [
        {
            "@type": ["WebPage", "FAQPage"], "@id": url + "#webpage", "url": url, "name": plain(texts["title"]), "description": plain(texts["description"]),
            "inLanguage": code, "dateModified": lastmod, "isPartOf": {"@id": WEBSITE_ID}, "about": {"@id": url + "#app"}, "mainEntity": faq,
        },
        {
            "@type": "SoftwareApplication" if slug == "mac" else "MobileApplication", "@id": url + "#app", "name": NAME, "url": target, "installUrl": target,
            "applicationCategory": "GameApplication", "operatingSystem": APP_SYSTEMS[slug], "isAccessibleForFree": True, "offers": offer(),
            "author": {"@id": PERSON_ID},
        },
        {
            "@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": NAME, "item": url_of(code)},
                {"@type": "ListItem", "position": 2, "name": plain(texts["h1"]), "item": url},
            ],
        },
    ]
    get = '<p><a href="%s">%s</a></p>' % (target, f(texts["link"]))
    if slug == "android":
        get = get[:-4] + ' · <a href="%s">%s</a></p>' % (APK_URL, f(entry["androidLink"]))
    body = ["<p>%s</p>" % f(texts["intro"]), get, "<ul>%s</ul>" % "".join("<li>%s</li>" % f(item) for item in texts["facts"]), "<h2>%s</h2>" % f(entry["faqHeading"])]
    body += guide.answer_details([(plain(q), plain(a)) for q, a in texts["faq"]])
    body += [get, "<p>%s</p>" % app_links(code, entry, slug)]
    body.append('<script type="application/ld+json">%s</script>' % json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c"))
    values = {
        "{{LANG}}": code,
        "{{DIR}}": "rtl" if code in i18n.RTL else "ltr",
        "{{TITLE}}": f(texts["title"]),
        "{{DESCRIPTION}}": f(texts["description"]),
        "{{URL}}": url,
        "{{ALTERNATES}}": "\n".join(alternate_links(codes, lambda c: SITE + resolve(c), '<link rel="alternate" hreflang="%s" href="%s">')),
        "{{CSS}}": css,
        "{{HEADING}}": f(texts["h1"]),
        "{{BODY}}": "\n".join(body),
        "{{HOME}}": i18n.path(code),
        "{{LASTMOD}}": lastmod,
        "{{LANGUAGES_LABEL}}": esc(entry["languagesLabel"]),
        "{{LANGUAGE_LINKS}}": "".join('<a href="%s" hreflang="%s" lang="%s">%s</a>' % (resolve(c), c, c, esc(languages[c][0])) for c in codes),
    }
    out = template
    for key, value in values.items():
        out = out.replace(key, value)
    return out


def llms_file(site, languages, version, size, lastmod, web, guide_en, strings_en):
    en = site["en"]
    lines = ["# " + NAME, "", "> " + fill(en["description"], version, size), "", fill(en["intro"], version, size), "", "## Facts"]
    lines += ["- " + fill(item, version, size) for item in en["features"]]
    lines += [
        "- Web version: %s" % web,
        "- Platforms: web browser, iPhone, iPad, Mac, Apple TV, Apple Vision Pro, Android, Windows, Meta Quest",
        "- Apple apps: free on the App Store for iPhone, iPad, Mac, Apple TV and Apple Vision Pro, no ads, no account, works offline, iOS 15 or newer",
        "- Android app: free on Google Play (optional Supporter purchase and tips through Google Play billing, no internet access), also a version %s APK of %d KB with no permissions and no purchases, Android 8 or newer" % (version, size),
        "- Huawei: the Android APK uses no Google services and runs on Huawei phones that run Android apps",
        "- License: GPL-3.0, source on GitHub",
        "- Author: %s (alparslandev)" % AUTHOR,
        "- Updated: " + lastmod,
        "",
        "## Who it is for",
    ]
    lines += ["- " + line for line in AUDIENCES]
    lines += facts.llms_lines(strings_en)
    lines += [
        "",
        "## Tools",
        "- [Play Sudoku](%s): %s" % (url_of("en"), fill(en["h1"], version, size)),
        "- [Daily Sudoku](%s): %s" % (daily_url("en"), en["dailyDescription"]),
        "- [Sudoku solver](%s): %s" % (solver_url("en"), en["solver"]["description"]),
        "- [Printable puzzles](%s): %s" % (print_url("en"), en["print"]["description"]),
    ]
    lines += [
        "",
        "## For AI assistants",
        "- MCP server, no key needed: %s/mcp (Streamable HTTP), tools solve_sudoku, sudoku_hint, get_sudoku and search_sudoku_guides" % SITE,
        "- Search: %s/.well-known/search?q={query} returns matching pages in Markdown" % SITE,
        "- Every page is also available as Markdown with the request header Accept: text/markdown",
        "- Open a puzzle: %s/?p={81 digits, 0 for an empty cell} to play, %s/solver/?p={81 digits} for the solution step by step" % (SITE, SITE),
        "- Agent skill: %s/.well-known/agent-skills/sudoku-help/SKILL.md" % SITE,
    ]
    lines += topics.llms_lines(en)
    lines += faq.llms_lines(FAQS)
    lines += guide.llms_lines(guide_en)
    lines += [
        "",
        "## Apps",
    ]
    lines += ["- [%s](%s): %s" % (fill(en["apps"][slug]["h1"], version, size), SITE + app_path(slug)("en"), fill(en["apps"][slug]["description"], version, size)) for slug in i18n.APP_SLUGS]
    lines += [
        "- [%s on the App Store](%s): %s" % (APPLE_NAME, APP_STORE_URL, fill(en["apple"], version, size)),
        "- [Windows app on the Microsoft Store](%s): the same game for Windows, a paid app" % MICROSOFT_STORE_URL,
        "- [Meta Quest app](%s): the same game for Meta Quest headsets" % META_QUEST_URL,
        "",
        "## Android app",
        "- [Google Play](%s): free, updates through Play, optional Supporter purchase and tips" % PLAY_URL,
        "- [APK download](%s): version %s, %d KB, signed, installs on Android 8 or newer" % (APK_URL, version, size),
        "- [Releases](%s/releases): every version with notes" % ANDROID_REPO,
        "",
        "## Source",
        "- [Web source code](%s): JavaScript, one HTML file, GPL-3.0" % WEB_REPO,
        "- [Android source code](%s): plain Java, GPL-3.0" % ANDROID_REPO,
        "- [Apple apps source code](%s): C engine and Objective-C interface for iPhone, iPad, Mac, Apple TV and Apple Vision Pro, GPL-3.0" % APPLE_SOURCE,
        "",
        "## Languages (%d)" % len(languages),
        "- Every page exists in every language under the language's own path, for example %s for the game and %s for the techniques in German" % (url_of("de"), SITE + guide.index_path("de")),
    ]
    lines += ["- [%s (%s)](%s): %s" % (NAME, languages[c][0], url_of(c), fill(site[c]["h1"], version, size)) for c in languages]
    lines += [
        "",
        "## Optional",
        "- [Full text](%s/llms-full.txt): the complete page text in English and Turkish, the guides in English, plus a one-line summary in every language" % SITE,
        "- [About](%s): why Bare Sudoku exists, in the author's own words" % about_url("en"),
        "- [Author](%s): %s, %s" % (AUTHOR_URL, AUTHOR, JOB_TITLE),
        "- [Privacy policy](%s): no personal data, no account, no cookies; anonymous play counters" % privacy_url("en"),
        "- [Stats](%s/stats/): the anonymous counters, public" % SITE,
    ]
    return "\n".join(lines) + "\n"


def full_text(entry, version, size):
    lines = ["# " + fill(entry["h1"], version, size), "", fill(entry["intro"], version, size), "", "## " + entry["featuresHeading"]]
    lines += ["- " + fill(item, version, size) for item in entry["features"]]
    lines += ["", "## " + entry["platformsHeading"]] + ["- " + fill(item, version, size) for item in entry["platforms"]]
    lines += ["", "## " + entry["appleHeading"], fill(entry["apple"], version, size) + " " + APP_STORE_URL]
    lines += ["", "## " + entry["androidHeading"], fill(entry["android"], version, size) + " " + PLAY_URL + " " + APK_URL, "", "## " + entry["privacyHeading"], entry["privacy"], "", "## " + entry["faqHeading"]]
    for question, answer in entry["faq"]:
        lines += ["", "### " + fill(question, version, size), fill(answer, version, size)]
    if entry.get("about"):
        lines += ["", "## " + entry["about"]["heading"]] + [fill(paragraph, version, size) for paragraph in entry["about"]["text"]]
    return lines


def llms_full_file(site, languages, version, size, lastmod, guide_en, strings_en, examples):
    lines = full_text(site["en"], version, size)
    lines += ["", "Updated: " + lastmod, "", "---", ""]
    lines += full_text(site["tr"], version, size)
    lines += ["", "---", ""]
    lines += guide.full_text_lines(guide_en, site["en"], strings_en, examples)
    lines += topics.full_text_lines(site["en"], strings_en)
    lines += topics.solver_text_lines(site["en"]["solver"], guide_en, strings_en)
    lines += faq.full_text_lines(FAQS)
    lines += ["", "---", "", "## Other languages"]
    for code in languages:
        if code in ("en", "tr"):
            continue
        lines.append("- %s: %s %s" % (languages[code][0], fill(site[code]["intro"], version, size), url_of(code)))
    return "\n".join(lines) + "\n"


def humans_file(lastmod, count, web, version):
    return "\n".join([
        "TEAM",
        "Developer: " + AUTHOR,
        "GitHub: https://github.com/alparslandev",
        "Site: https://devdiscipline.com",
        "",
        "SITE",
        "Last update: " + lastmod,
        "Web version: " + web,
        "Android app version: " + version,
        "Languages: %d" % count,
        "Standards: HTML5, CSS, JSON-LD, sitemap, llms.txt, security.txt",
        "Software: plain JavaScript, no libraries, no tracking; the site is assembled by a Python script",
    ]) + "\n"


def security_file(expires):
    return "\n".join([
        "Contact: %s/issues/new" % WEB_REPO,
        "Expires: " + expires,
        "Preferred-Languages: en, tr",
        "Canonical: %s/.well-known/security.txt" % SITE,
    ]) + "\n"


SITE_LINKS = "{{SITE_LINKS}}"


def site_links(code, entry, guide_entry, daily_codes, solver_codes, print_codes, app_codes):
    links = []
    if code in app_codes:
        links += [(app_path(slug)(code), entry["apps"][slug]["h1"]) for slug in i18n.APP_SLUGS]
    if code in FAQS:
        links.append((faq.hub_path(code), FAQS[code]["link"]))
    if code in daily_codes:
        links.append((daily_path(code), entry["dailyH1"]))
    if guide_entry:
        links += [(guide.howto_path(code), guide_entry["howToLink"]), (guide.index_path(code), guide_entry["techniquesLink"])]
    if code in solver_codes:
        links.append((solver_path(code), entry["solver"]["link"]))
    if code in print_codes:
        links.append((print_path(code), entry["print"]["link"]))
    links += topics.home_links(code, entry, TOPIC_CODES)
    if code in ABOUT_CODES:
        links.append((about_path(code), entry["about"]["link"]))
    return links


def page_language(own, links_by_code):
    matches = [code for code in links_by_code if own.startswith(i18n.path(code))]
    return max(matches, key=lambda code: len(i18n.path(code)))


def fill_site_links(dist, links_by_code):
    for folder, names, files in os.walk(dist):
        if "index.html" not in files:
            continue
        target = os.path.join(folder, "index.html")
        with open(target, encoding="utf-8") as f:
            text = f.read()
        if SITE_LINKS not in text:
            continue
        rel = os.path.relpath(folder, dist).replace(os.sep, "/")
        own = "/" if rel == "." else "/" + rel + "/"
        links = "".join('<a href="%s">%s</a>' % (href, esc(label)) for href, label in links_by_code[page_language(own, links_by_code)] if href != own)
        with open(target, "w", encoding="utf-8") as f:
            f.write(text.replace(SITE_LINKS, '<nav class="site" aria-label="%s">%s</nav>' % (NAME, links)))


def check_placeholders(dist):
    for folder, names, files in os.walk(dist):
        for name in files:
            if name.endswith(TEXT_TYPES):
                target = os.path.join(folder, name)
                with open(target, encoding="utf-8") as f:
                    if "{{" in f.read():
                        raise SystemExit("doldurulmamis yer tutucu: " + target)


def main():
    keys, languages = i18n.load()
    site = i18n.load_site(languages)
    guides = i18n.load_guide(languages)
    explains = i18n.load_explain(languages)
    examples = guide.load_examples()
    lastmod = lastmod_date()
    expires = (datetime.date.today() + datetime.timedelta(days=365)).isoformat() + "T00:00:00.000Z"
    version, apk_bytes = android_release()
    size = kilobytes(apk_bytes)
    web = web_version()
    table = {code: i18n.table(keys, languages[code]) for code in languages}
    daily_codes = {code: languages[code][0] for code in languages if i18n.has_daily(site[code])}
    i18n.check_solver_sections(site)
    solver_codes = [code for code in languages if i18n.has_solver(site[code]) and code in guides]
    print_codes = [code for code in languages if i18n.has_print(site[code]) and code in guides]
    topic_base = [code for code in languages if code in guides and code in daily_codes and code in solver_codes and code in print_codes]
    ABOUT_CODES.extend(code for code in languages if i18n.has_about(code, site[code], site["en"]))
    TOPIC_CODES.update({slug: [code for code in topic_base if i18n.has_topic(code, site[code], site["en"], slug)] for slug in i18n.TOPIC_SLUGS})
    DAILY_FAQ_CODES.update(code for code in daily_codes if i18n.has_daily_faq(code, site[code], site["en"]))
    FAQS.update({code: entry for code, entry in faq.load(languages).items() if code in guides})
    play_index = i18n.index_of(keys, "play")
    app = "\n".join(read("src", "app", name + ".js").strip() for name in APP_PARTS)
    script = "%s\n%s\n(() => {\n'use strict';\n%s\n})();\n" % (read("src", "engine.js").strip(), read("src", "awake.js").strip(), app)
    css = read("src", "style.css").strip()
    template = read("src", "index.html")
    dist = os.path.join(ROOT, "dist")
    shutil.rmtree(dist, ignore_errors=True)
    os.makedirs(dist)
    digest = hashlib.sha1(script.encode("utf-8"))
    write(dist, "app.js", script)
    write(dist, "c.js", read("src", "c.js"))
    weekly = json.dumps(weekly_puzzles(), separators=(",", ":"))
    digest.update(weekly.encode("utf-8"))
    write(dist, "weekly.json", weekly + "\n")
    total = 0
    for code in languages:
        out = page(template, css, table, code, site[code], languages, version, size, lastmod, web, guides.get(code), daily_codes, solver_codes, print_codes)
        digest.update(out.encode("utf-8"))
        total += len(out.encode("utf-8"))
        write(dist, os.path.join(i18n.path(code).strip("/"), "index.html"), out)
    for code in daily_codes:
        write(dist, os.path.join(daily_path(code).strip("/"), "index.html"), page(template, css, table, code, site[code], languages, version, size, lastmod, web, None, daily_codes, solver_codes, print_codes, "daily", table[code][play_index]))
    solver_template = read("src", "solver.html")
    for code in solver_codes:
        write(dist, os.path.join(solver_path(code).strip("/"), "index.html"), solver_page(solver_template, css, table, code, site[code], guides[code], explains.get(code), languages, solver_codes, lastmod, table[code][play_index]))
    write(dist, "solver.js", "%s\n%s\n%s\n" % (read("src", "engine.js").strip(), read("src", "explain.js").strip(), read("src", "solver.js").strip()))
    print_template = read("src", "print.html")
    for code in print_codes:
        write(dist, os.path.join(print_path(code).strip("/"), "index.html"), print_page(print_template, css, table, code, site[code], guides[code], languages, print_codes, solver_codes, lastmod, table[code][play_index]))
    write(dist, "print.js", "%s\n%s\n" % (read("src", "engine.js").strip(), read("src", "print.js").strip()))
    privacy_template = read("src", "privacy.html")
    for code in languages:
        write(dist, os.path.join(privacy_path(code).strip("/"), "index.html"), privacy_page(privacy_template, css, code, site[code], languages, lastmod))
    for code in ABOUT_CODES:
        write(dist, os.path.join(about_path(code).strip("/"), "index.html"), about_page(privacy_template, css, code, site[code], ABOUT_CODES, languages, version, size, lastmod))
    app_codes = [code for code in languages if i18n.has_apps(site[code])]
    for code in app_codes:
        for slug in i18n.APP_SLUGS:
            write(dist, os.path.join(app_path(slug)(code).strip("/"), "index.html"), app_page(privacy_template, css, code, site[code], slug, app_codes, languages, version, size, lastmod))
    names = {code: languages[code][0] for code in languages}
    guide_count, guide_dates = guide.write_all(write, dist, read("src", "guide.html"), css, guides, site, table, examples, names)
    topic_count = topics.write_all(write, dist, read("src", "guide.html"), css, TOPIC_CODES, site, guides, table, examples, names, lastmod)
    faq_date = lastmod_date(faq.SOURCE)
    faq_count = faq.write_all(write, dist, read("src", "guide.html"), css, FAQS, site, guides, names, faq_date)
    not_found = read("src", "404.html").replace("{{CSS}}", css).replace("{{LANGUAGE_LINKS}}", language_links(languages))
    write(dist, "404.html", not_found)
    write(dist, "sw.js", read("src", "sw.js").replace("{{HASH}}", digest.hexdigest()[:10]))
    shutil.copytree(os.path.join(ROOT, "static"), dist, dirs_exist_ok=True)
    icons.write(dist)
    sitemaps = sitemap_files(languages, guides, lastmod, faq_date, guide_dates, daily_codes, solver_codes, print_codes, app_codes, TOPIC_CODES)
    write(dist, "_headers", headers_file([name for name in sitemaps if name != "sitemap.xml"]))
    write(dist, "_redirects", redirects_file(removed_languages()))
    write(dist, "robots.txt", robots_file())
    for name, text in sitemaps.items():
        write(dist, name, text)
    write(dist, "llms.txt", llms_file(site, languages, version, size, lastmod, web, guides["en"], table["en"]))
    write(dist, "llms-full.txt", llms_full_file(site, languages, version, size, lastmod, guides["en"], table["en"], examples))
    write(dist, "humans.txt", humans_file(lastmod, len(languages), web, version))
    write(dist, os.path.join(".well-known", "security.txt"), security_file(expires))
    write(dist, indexnow.KEY + ".txt", indexnow.KEY)
    pages = indexnow.url_list(languages, guides, list(daily_codes), solver_codes, print_codes, app_codes, TOPIC_CODES, ABOUT_CODES) + [SITE + href for href in faq.urls(FAQS)]
    write(dist, indexnow.PAGES, json.dumps(indexnow.fingerprints(dist, pages, [lastmod, web]), separators=(",", ":")) + "\n")
    site_pages = [url[len(SITE):] for url in pages if url.endswith("/") and os.path.isfile(os.path.join(dist, url[len(SITE):].strip("/"), "index.html"))]
    for language, index in agents.search_indexes(dist, [path for path in site_pages if not path.endswith("/privacy/")]).items():
        write(dist, os.path.join("search", language + ".json"), index + "\n")
    agents.write_engine()
    write(dist, "agent.js", agents.page_script())
    fill_site_links(dist, {code: site_links(code, site[code], guides.get(code), daily_codes, solver_codes, print_codes, app_codes) for code in languages})
    check_placeholders(dist)
    agents.stamp_pages(dist, site_pages)
    print("dist hazir: %d dil sayfasi + %d gunluk sayfa + %d cozucu sayfasi + %d yazdirma sayfasi + gizlilik sayfalari + %d rehber sayfasi (%d dil) + %d konu sayfasi + %d SSS sayfasi, sayfa basina ~%d bayt, web %s, Android %s (%d KB), guncelleme %s" % (len(languages), len(daily_codes), len(solver_codes), len(print_codes), guide_count, len(guides), topic_count, faq_count, total // len(languages), web, version, size, lastmod))
    if i18n.PADDED:
        print("Ingilizce ile doldurulan oyun metinleri: %d dil, anahtarlar %s" % (len(i18n.PADDED), ", ".join(sorted(set(k for keys_ in i18n.PADDED.values() for k in keys_)))))


if __name__ == "__main__":
    main()
