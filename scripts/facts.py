import json
import os

import guide
import i18n
from consts import SITE, WEB_REPO

LEVEL_KEYS = ("easy", "medium", "hard", "expert", "master")
LEVEL_NAMES = ("Easy", "Medium", "Hard", "Expert", "Master")
CHAIN_IDS = (27, 28, 29, 30, 31)
NEVER_FIRST = (38, 39)
MASTER_RATING = 65
HIDDEN_PAIR_RATING = 34
SHOWN_SHARE = 0.05
S_TECH = guide.S_LOCKED
DATA_PATHS = {"levels": "/data/levels.json", "times": "/data/times.json", "no-ads": "/data/sudoku-apps.json"}
DATA_LICENSE = "https://creativecommons.org/licenses/by/4.0/"
DATA_LICENSE_NAME = "CC BY 4.0"
DATA_ATTRIBUTION = "Bare Sudoku, " + SITE
SOURCES = {"levels": WEB_REPO + "/blob/main/scripts/sample.js", "times": "/stats/", "no-ads": WEB_REPO + "/blob/main/scripts/listings.py"}


def load(name):
    with open(os.path.join(guide.ROOT, "src", name), encoding="utf-8") as f:
        return json.load(f)


SAMPLE = load("sample.json")
TIMES = load("times.json")
FORMATS = load("formats.json")
SLUG_BY_INDEX = {}
for _slug in i18n.TECHNIQUES:
    SLUG_BY_INDEX.setdefault(guide.HINT_INDEX[_slug], _slug)


def number(code, n):
    f = FORMATS[code]
    digits = str(n)
    if len(digits) < f["groupFrom"] or not f["group"]:
        return digits
    groups = []
    while digits:
        groups.insert(0, digits[-3:])
        digits = digits[:-3]
    return f["group"].join(groups)


def percent(code, share):
    value = 100 * share
    shown = str(int(round(value))) if value >= 0.95 or value == 0 else ("%.1f" % value).replace(".", FORMATS[code]["decimal"])
    return FORMATS[code]["percent"].replace("#", shown)


def clock(seconds):
    whole = int(round(seconds))
    return "%d:%02d" % (whole // 60, whole % 60)


def date(code, iso):
    year, month, day = iso.split("-")
    pattern = FORMATS[code]["dates"]
    if pattern == "iso":
        return iso
    if pattern == "dmy":
        return "%s.%s.%s" % (day, month, year)
    return pattern[int(month) - 1].replace("{d}", str(int(day))).replace("{y}", year)


def string_index(tech):
    return S_TECH + tech - 1 if tech < 7 else guide.S_TECH_EXTRA + tech - 7


def tech_name(strings, tech):
    return strings[string_index(tech)]


def tech_slug(tech):
    return SLUG_BY_INDEX.get(string_index(tech))


def average(level):
    return level["seconds"] / level["timed"]


def values(code):
    levels = SAMPLE["levels"]
    n = SAMPLE["perLevel"]
    base = SAMPLE["base"]
    rating = lambda r: guide.rating_text(code, r)
    out = {"puzzles": number(code, n * len(levels)), "perLevel": number(code, n)}
    for key, level in zip(LEVEL_KEYS, levels):
        out[key + "Givens"] = level["givens"]["median"]
    out["easyGivensMin"] = levels[0]["givens"]["min"]
    out["givensMin"] = min(level["givens"]["min"] for level in levels[1:])
    out["givensMax"] = max(level["givens"]["max"] for level in levels[1:])
    out["hardLocked"] = percent(code, levels[2]["used"][1] / n)
    out["hardPairs"] = percent(code, levels[2]["used"][2] / n)
    out["masterChain"] = percent(code, sum(levels[4]["hardest"][tech] for tech in CHAIN_IDS) / n)
    for key, k in (("hard", 2), ("expert", 3), ("master", 4)):
        out[key + "RatingMin"] = rating(levels[k]["rating"]["min"])
        out[key + "RatingMax"] = rating(levels[k]["rating"]["max"])
    out["masterRating"] = rating(levels[4]["rating"]["median"])
    for key, tech in (("rateSingle", 0), ("rateLocked", 1), ("rateXWing", 3), ("rateYWing", 4), ("rateSkyscraper", 7), ("rateXyChain", 28), ("rateNet", 40)):
        out[key] = rating(base[tech])
    out["weeklyLow"] = rating(SAMPLE["weekly"]["min"])
    out["weeklyHigh"] = rating(SAMPLE["weekly"]["max"])
    finished = sum(level["finished"] for level in TIMES["levels"])
    started = sum(level["started"] for level in TIMES["levels"])
    out["games"] = number(code, finished)
    out["started"] = number(code, started)
    out["completion"] = percent(code, finished / started)
    out["from"] = date(code, TIMES["from"])
    out["to"] = date(code, TIMES["to"])
    for key, level in zip(LEVEL_KEYS, TIMES["levels"]):
        out[key + "Time"] = clock(average(level))
    return out


def table(head, rows):
    cells = lambda tag, row: "".join("<%s>%s</%s>" % (tag, cell, tag) for cell in row)
    return '<table class="data"><thead><tr>%s</tr></thead><tbody>%s</tbody></table>' % (cells("th", [guide.esc(h) for h in head]), "".join("<tr>%s</tr>" % cells("td", row) for row in rows))


def span(low, high):
    return low if low == high else "%s-%s" % (low, high)


def levels_table(code, strings, labels):
    rows = []
    for k, level in enumerate(SAMPLE["levels"]):
        givens, rating = level["givens"], level["rating"]
        rows.append([guide.esc(guide.level_name(strings, k)), str(givens["median"]), span(str(givens["min"]), str(givens["max"])), span(guide.rating_text(code, rating["min"]), guide.rating_text(code, rating["max"]))])
    return table([labels["level"], labels["givens"], labels["range"], labels["rating"]], rows)


def shown_techniques(level):
    n = SAMPLE["perLevel"]
    used = SAMPLE["levels"][level]["used"]
    ranked = sorted((tech for tech in range(1, len(used)) if used[tech] / n >= SHOWN_SHARE), key=lambda tech: (-used[tech], tech))
    return [(tech, used[tech] / n) for tech in ranked]


def technique_table(code, level, strings, guide_entry, labels):
    rows = []
    for tech, share in shown_techniques(level):
        name = guide.esc(tech_name(strings, tech))
        slug = tech_slug(tech)
        if slug in guide_entry["tech"]:
            name = '<a href="%s">%s</a>' % (guide.tech_path(code, slug), name)
        rows.append([name, guide.esc(percent(code, share))])
    return table([labels["technique"], labels["share"]], rows)


def solver_order():
    base = SAMPLE["base"]
    return [0, 1, 2] + sorted((tech for tech in range(3, len(base)) if tech not in NEVER_FIRST), key=lambda tech: (base[tech], tech))


def solver_groups():
    base = SAMPLE["base"]
    groups = {(0, 1): [], (2,): [], (3,): [], (4,): []}
    for tech in solver_order():
        groups[(0, 1) if tech == 0 else (2,) if tech < 3 else (4,) if base[tech] >= MASTER_RATING else (3,)].append(tech)
    return groups


def solver_names(strings, guide_entry, tech):
    if tech == 0:
        return [("naked-single", guide_entry["tech"]["naked-single"]["name"]), ("hidden-single", guide_entry["tech"]["hidden-single"]["name"])]
    if tech == 2:
        return [("naked-pairs", guide_entry["tech"]["naked-pairs"]["name"]), ("hidden-pairs", guide_entry["tech"]["hidden-pairs"]["name"])]
    return [(tech_slug(tech), tech_name(strings, tech))]


def solver_rating(slug, tech):
    return HIDDEN_PAIR_RATING if slug == "hidden-pairs" else SAMPLE["base"][tech]


def solver_table(code, strings, guide_entry, labels):
    rows = []
    for levels, group in solver_groups().items():
        names = []
        for tech in group:
            for slug, name in solver_names(strings, guide_entry, tech):
                shown = guide.esc(name)
                if slug in guide_entry["tech"]:
                    shown = '<a href="%s">%s</a>' % (guide.tech_path(code, slug), shown)
                names.append("%s %s" % (shown, guide.rating_text(code, solver_rating(slug, tech))))
        rows.append([", ".join(guide.esc(guide.level_name(strings, k)) for k in levels), " · ".join(names)])
    return table([labels["level"], labels["techniques"]], rows).replace('class="data"', 'class="data wide"')


def solver_lines(strings, guide_entry):
    shown = lambda group: ", ".join("%s %s" % (name, guide.rating_text("en", solver_rating(slug, tech))) for tech in group for slug, name in solver_names(strings, guide_entry, tech))
    return ["- %s: %s" % (", ".join(LEVEL_NAMES[k] for k in levels), shown(group)) for levels, group in solver_groups().items()]


def times_table(code, strings, labels):
    rows = []
    for k, level in enumerate(TIMES["levels"]):
        rows.append([guide.esc(guide.level_name(strings, k)), guide.esc(number(code, level["finished"])), clock(average(level)), guide.esc(percent(code, level["finished"] / level["started"]))])
    return table([labels["level"], labels["finished"], labels["average"], labels["rate"]], rows)


def data_links(slug, labels):
    return '<p class="facts"><a href="%s">%s</a> · <a href="%s">%s</a> · <a href="%s" rel="license">%s</a></p>' % (DATA_PATHS[slug], guide.esc(labels["data"]), SOURCES[slug], guide.esc(labels["source"]), DATA_LICENSE, DATA_LICENSE_NAME)


def frequency(code, slug, strings):
    tech = next((t for t in range(1, len(SAMPLE["base"])) if tech_slug(t) == slug), 0)
    n = SAMPLE["perLevel"]
    shares = [(k, level["used"][tech] / n) for k, level in enumerate(SAMPLE["levels"]) if level["used"][tech]]
    return FORMATS[code]["list"].join("%s %s" % (guide.level_name(strings, k), percent(code, share)) for k, share in shares)


def english_technique(tech):
    names = ["Single", "Locked candidates", "Pair or triple", "X-Wing", "Y-Wing", "Swordfish", "XYZ-Wing"] + list(i18n.FIXED_EXTRA)
    return names[tech]


def levels_file(modified):
    n = SAMPLE["perLevel"]
    levels = []
    for name, level in zip(LEVEL_NAMES, SAMPLE["levels"]):
        techniques = [{"technique": english_technique(tech), "puzzles": count, "share": round(count / n, 4), "hardestStepIn": level["hardest"][tech]} for tech, count in enumerate(level["used"]) if count]
        techniques.sort(key=lambda item: -item["puzzles"])
        rating = {k: v / 10 for k, v in level["rating"].items() if k in ("min", "median", "max")}
        levels.append({"level": name, "puzzles": n, "givens": level["givens"], "rating": rating, "techniques": techniques})
    return {
        "name": "Bare Sudoku difficulty levels: givens, ratings and technique frequency",
        "description": "Sample of %d puzzles (%d per level) made by the Bare Sudoku generator with a fixed seed and solved by its solver. A technique counts for a puzzle when the solver used it at least once; hardestStepIn counts the puzzles whose hardest step it was." % (n * len(levels), n),
        "page": SITE + "/levels/", "source": SOURCES["levels"], "license": DATA_LICENSE, "attribution": DATA_ATTRIBUTION, "seed": SAMPLE["seed"], "updated": modified, "levels": levels,
    }


def times_file(modified):
    levels = [{"level": name, "started": level["started"], "finished": level["finished"], "averageSeconds": int(round(average(level))), "averageTime": clock(average(level)), "finishedShare": round(level["finished"] / level["started"], 4)} for name, level in zip(LEVEL_NAMES, TIMES["levels"])]
    return {
        "name": "Bare Sudoku solving times by level",
        "description": "Finished games and average solving time by level in the Bare Sudoku web game, from anonymous counters. Only finished games are timed; games longer than three hours are left out of the averages.",
        "page": SITE + "/times/", "source": SITE + "/stats/", "license": DATA_LICENSE, "attribution": DATA_ATTRIBUTION, "from": TIMES["from"], "to": TIMES["to"], "updated": modified, "levels": levels,
    }


def llms_lines(strings):
    v = values("en")
    n = SAMPLE["perLevel"]
    advanced = ["%s (%s)" % (tech_name(strings, tech), percent("en", share)) for tech, share in shown_techniques(3) if tech > 2][:5]
    master = SAMPLE["levels"][4]["used"]
    times = ", ".join("%s %s" % (name, v[key + "Time"]) for name, key in zip(LEVEL_NAMES, LEVEL_KEYS))
    return [
        "",
        "## Measured facts",
        "- Sample: %s puzzles made by the generator of the game, %s per level, solved by the solver behind the hints" % (v["puzzles"], v["perLevel"]),
        "- Given digits do not set the difficulty: the typical Medium, Hard, Expert and Master puzzles start with %d, %d, %d and %d given digits, Easy with %d" % (v["mediumGivens"], v["hardGivens"], v["expertGivens"], v["masterGivens"], v["easyGivens"]),
        "- Hard puzzles: the solver uses locked candidates in %s and a pair or triple in %s" % (v["hardLocked"], v["hardPairs"]),
        "- Expert puzzles: the most used advanced techniques are %s" % ", ".join(advanced),
        "- Master puzzles: the hardest step is a chain in %s; XY-Chain appears in %s and AIC in %s" % (v["masterChain"], percent("en", master[28] / n), percent("en", master[30] / n)),
        "- Ratings: Hard %s to %s, Expert %s to %s, Master %s to %s; the rating is that of the hardest step" % (v["hardRatingMin"], v["hardRatingMax"], v["expertRatingMin"], v["expertRatingMax"], v["masterRatingMin"], v["masterRatingMax"]),
        "- Average solving time in %s finished games of the web game, %s to %s (minutes:seconds): %s" % (v["games"], v["from"], v["to"], times),
        "- Finished games: %s of started games are finished (%s of %s)" % (v["completion"], v["games"], v["started"]),
        "- [Difficulty data (JSON)](%s): givens, ratings and technique frequency by level" % (SITE + DATA_PATHS["levels"]),
        "- [Solving time data (JSON)](%s): finished games and average time by level" % (SITE + DATA_PATHS["times"]),
        "- Data license: %s (%s), free to reuse with attribution to %s" % (DATA_LICENSE_NAME, DATA_LICENSE, DATA_ATTRIBUTION),
    ]


def dataset(slug, url, title, description, modified):
    return {
        "@type": "Dataset", "@id": url + "#dataset", "name": title, "description": description, "url": url, "dateModified": modified,
        "creator": {"@id": SITE + "/#person"}, "isAccessibleForFree": True, "license": DATA_LICENSE,
        "distribution": {"@type": "DataDownload", "encodingFormat": "application/json", "contentUrl": SITE + DATA_PATHS[slug]},
    }
