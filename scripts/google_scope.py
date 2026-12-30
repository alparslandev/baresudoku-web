import os

import faq
import i18n

FULL_LANGUAGES = ("en", "zh-Hans", "tr", "de", "fr", "it", "fi", "ru", "nl", "da", "ar", "ja")
FAQ_LANGUAGES = ("en", "tr")
ROBOTS = '<meta name="robots" content="index, follow'
HIDDEN = '<meta name="googlebot" content="noindex, follow">\n'


def language_of(path, languages):
    return max((code for code in languages if path.startswith(i18n.path(code))), key=lambda code: len(i18n.path(code)))


def shown(path, languages):
    code = language_of(path, languages)
    section = path[len(i18n.path(code)):].split("/")[0]
    if not section:
        return True
    return code in (FAQ_LANGUAGES if section == faq.HUB else FULL_LANGUAGES)


def page_paths(dist):
    for folder, _, files in os.walk(dist):
        if "index.html" in files:
            rel = os.path.relpath(folder, dist).replace(os.sep, "/")
            yield "/" if rel == "." else "/" + rel + "/"


def apply(dist, languages):
    counts = {True: 0, False: 0}
    for path in page_paths(dist):
        visible = shown(path, languages)
        counts[visible] += 1
        if visible:
            continue
        target = os.path.join(dist, path.strip("/"), "index.html")
        with open(target, encoding="utf-8") as f:
            text = f.read()
        if text.count(ROBOTS) != 1:
            raise SystemExit("robots etiketi bir kez gecmeli: " + target)
        with open(target, "w", encoding="utf-8") as f:
            f.write(text.replace(ROBOTS, HIDDEN + ROBOTS))
    return counts[True], counts[False]
