import datetime
import json
import os

import facts
import guide
import i18n
import storefacts
from consts import SITE

EXAMPLES = ["hidden-single", "x-wing"]
TOOL_PAGES = ("solver", "print", "daily", "iphone", "mac", "android")
TECHNIQUE_LEVELS = {"expert": 3, "master": 4}


def path(slug):
    return lambda code: i18n.path(code) + slug + "/"


def link_target(code, key):
    if key in TOOL_PAGES or key in i18n.TOPIC_SLUGS:
        return i18n.path(code) + key + "/"
    return guide.link_target(code, key)


def values_of(code, slug):
    if slug in i18n.LISTING_TOPICS:
        return storefacts.values(code)
    return facts.values(code) if slug in i18n.DATA_TOPICS else {}


def rich(text, code, values):
    return guide.LINK.sub(lambda m: '<a href="%s">%s</a>' % (link_target(code, m.group(2)), m.group(1)), guide.fill(text, values))


def filled(text, values):
    return guide.PLACEHOLDER.sub(lambda m: str(values[m.group(1)]), text)


def filled_faq(faq, values):
    return [[filled(question, values), filled(answer, values)] for question, answer in faq]


def level_of(strings, slug):
    return guide.esc(guide.level_name(strings, i18n.TECH_LEVEL[slug]))


def examples_html(code, guide_entry, strings, examples):
    labels = guide_entry["labels"]
    parts = ['<p class="legend">%s</p>' % guide.esc(labels["notation"])]
    for k, slug in enumerate(EXAMPLES):
        example = examples[slug][0]
        tech = guide_entry["tech"][slug]
        parts.append('<h3><a href="%s">%s</a> · %s</h3>' % (guide.tech_path(code, slug), guide.esc(tech["name"]), level_of(strings, slug)))
        parts.append(guide.board_html(example, tech["name"], "full"))
        if k == 0:
            parts.append('<p class="legend">%s</p>' % guide.esc(labels["legend"]))
        parts.append("<p>%s</p>" % guide.fill(labels["hint"], {"text": guide.hint_text(slug, strings, example)}))
        values = guide.params(example, labels)
        parts.append('<ol class="steps" aria-label="%s">%s</ol>' % (guide.esc(labels["steps"]), "".join("<li>%s</li>" % guide.fill(step, values) for step in tech["examples"][0]["steps"])))
    return parts


def techniques_html(code, guide_entry, strings):
    items = ['<li><a href="%s">%s</a> <small>%s</small></li>' % (guide.tech_path(code, slug), guide.esc(guide_entry["tech"][slug]["name"]), level_of(strings, slug)) for slug in i18n.techniques_of(guide_entry)]
    return ['<ol class="techs">%s</ol>' % "".join(items)]


def figure_html(code, slug, figure, texts, guide_entry, strings, examples):
    labels = texts.get("labels")
    if figure == "examples":
        return examples_html(code, guide_entry, strings, examples)
    if figure == "techniques":
        return techniques_html(code, guide_entry, strings)
    if figure == "levels":
        return [facts.levels_table(code, strings, labels)]
    if figure in TECHNIQUE_LEVELS:
        return [facts.technique_table(code, TECHNIQUE_LEVELS[figure], strings, guide_entry, labels)]
    if figure == "times":
        return [facts.times_table(code, strings, labels)]
    if figure in storefacts.FIGURES:
        return [storefacts.FIGURES[figure](code, labels)]
    if figure == "data":
        return [facts.data_links(slug, labels)]
    return []


def section_html(code, section, values, draw):
    figure = section.get("figure")
    parts = ["<h2>%s</h2>" % guide.fill(section["h"], values)]
    parts += ["<p>%s</p>" % rich(p, code, values) for p in section.get("p", [])]
    if figure in ("levels", "times"):
        parts += draw(figure)
    if section.get("list"):
        tag = "ol" if section.get("ordered") else "ul"
        parts.append("<%s>%s</%s>" % (tag, "".join("<li>%s</li>" % rich(item, code, values) for item in section["list"]), tag))
    if figure not in (None, "levels", "times"):
        parts += draw(figure)
    return parts


def solver_html(code, solver, guide_entry, strings):
    draw = lambda figure: [facts.solver_table(code, strings, guide_entry, solver["labels"])]
    return "\n".join(part for section in solver.get("sections", []) for part in section_html(code, section, {}, draw))


def solver_text_lines(solver, guide_entry, strings):
    lines = ["", "---", "", "# " + solver["h1"], "", solver["intro"]]
    for section in solver["sections"]:
        lines += ["", "## " + section["h"]] + [guide.plain(p) for p in section.get("p", [])]
        lines += ["- " + guide.plain(item) for item in section.get("list", [])]
        if section.get("figure"):
            lines += facts.solver_lines(strings, guide_entry)
    return lines


def body(code, slug, site_entry, guide_entry, strings, examples, modified, available):
    texts = site_entry["topics"][slug]
    labels = guide_entry["labels"]
    values = values_of(code, slug)
    parts = ["<h1>%s</h1>" % guide.fill(texts["h1"], values)]
    parts += ["<p>%s</p>" % rich(p, code, values) for p in texts["intro"]]
    for section in texts["sections"]:
        parts += section_html(code, section, values, lambda figure: figure_html(code, slug, figure, texts, guide_entry, strings, examples))
    parts += guide.faq_html(site_entry["faqHeading"], filled_faq(texts["faq"], values))
    links = [(i18n.path(code), labels["play"])]
    links += [(path(other)(code), site_entry["topics"][other]["link"]) for other in available if other != slug]
    links.append((guide.index_path(code), labels["techniques"]))
    parts.append('<p class="pager">%s</p>' % "".join('<a href="%s">%s</a>' % (href, guide.esc(label)) for href, label in links))
    parts.append(guide.meta_html(site_entry, modified))
    return "\n".join(parts)


def published(lastmod, source):
    try:
        dates = guide.run(["git", "log", "--diff-filter=A", "--format=%cs", "--", source], 10).split()
    except Exception:
        dates = []
    return min(dates[-1], lastmod) if dates else min(datetime.date.today().isoformat(), lastmod)


def source_of(slug):
    if slug in i18n.LISTING_TOPICS:
        return "scripts/storefacts.py"
    return "scripts/facts.py" if slug in i18n.DATA_TOPICS else "scripts/topics.py"


def home_links(code, entry, topic_codes):
    return [(path(slug)(code), entry["topics"][slug]["link"]) for slug in i18n.TOPIC_SLUGS if code in topic_codes[slug]]


def with_dataset(data, slug, url, title, description, modified):
    graph = json.loads(data)
    graph["@graph"].append(facts.dataset(slug, url, title, description, modified))
    return json.dumps(graph, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def write_all(write, dist, template, css, topic_codes, site, guides, tables, examples, names, lastmod):
    count = 0
    for slug in i18n.TOPIC_SLUGS:
        codes = topic_codes[slug]
        dates = (published(lastmod, source_of(slug)), lastmod)
        languages = {code: {"name": names[code]} for code in codes}
        resolve = path(slug)
        for code in codes:
            texts = site[code]["topics"][slug]
            values = values_of(code, slug)
            title, description, heading = (filled(texts[k], values) for k in ("title", "description", "h1"))
            url = SITE + resolve(code)
            trail = [(heading, resolve(code))]
            available = [other for other in i18n.TOPIC_SLUGS if code in topic_codes[other]]
            content = body(code, slug, site[code], guides[code], tables[code], examples, lastmod, available)
            data = guide.jsonld(code, url, title, description, heading, filled_faq(texts["faq"], values), trail, dates[0], dates[1], content)
            if slug in i18n.DATA_TOPICS:
                data = with_dataset(data, slug, url, title, description, lastmod)
            out = guide.render(template, css, code, url, resolve(code), title, description, guides[code], site[code], languages, content, data, trail, dates, resolve)
            write(dist, os.path.join(resolve(code).strip("/"), "index.html"), out)
            count += 1
    for slug, build in (("levels", facts.levels_file), ("times", facts.times_file), ("no-ads", storefacts.listings_file)):
        write(dist, facts.DATA_PATHS[slug].strip("/"), json.dumps(build(lastmod), ensure_ascii=False, indent=1) + "\n")
    return count


def header_paths():
    return [prefix + slug + "/" for slug in i18n.TOPIC_SLUGS for prefix in ("/", "/:lang/")]


def llms_lines(entry):
    lines = ["", "## Topics"]
    for slug in i18n.TOPIC_SLUGS:
        texts = entry["topics"][slug]
        values = values_of("en", slug)
        lines.append("- [%s](%s): %s" % (filled(texts["h1"], values), SITE + path(slug)("en"), filled(texts["description"], values)))
    return lines


def table_lines(slug, figure, strings):
    if figure == "levels":
        return ["- %s: %d given digits (median), %d to %d, rating %s to %s" % (name, level["givens"]["median"], level["givens"]["min"], level["givens"]["max"], guide.rating_text("en", level["rating"]["min"]), guide.rating_text("en", level["rating"]["max"])) for name, level in zip(facts.LEVEL_NAMES, facts.SAMPLE["levels"])]
    if figure in TECHNIQUE_LEVELS:
        return ["- %s: %s" % (facts.tech_name(strings, tech), facts.percent("en", share)) for tech, share in facts.shown_techniques(TECHNIQUE_LEVELS[figure])]
    if figure == "times":
        return ["- %s: %s finished games, average %s, %s of started games finished" % (name, facts.number("en", level["finished"]), facts.clock(facts.average(level)), facts.percent("en", level["finished"] / level["started"])) for name, level in zip(facts.LEVEL_NAMES, facts.TIMES["levels"])]
    if figure in storefacts.LINES:
        return storefacts.LINES[figure]()
    if figure == "data":
        return ["- Data file: " + SITE + facts.DATA_PATHS[slug]]
    return []


def full_text_lines(entry, strings):
    lines = []
    for slug in i18n.TOPIC_SLUGS:
        texts = entry["topics"][slug]
        values = values_of("en", slug)
        plain = lambda text: guide.plain(filled(text, values))
        lines += ["", "---", "", "# " + plain(texts["h1"]), ""] + [plain(p) for p in texts["intro"]]
        for section in texts["sections"]:
            lines += ["", "## " + plain(section["h"])] + [plain(p) for p in section.get("p", [])]
            lines += ["- " + plain(item) for item in section.get("list", [])]
            lines += table_lines(slug, section.get("figure"), strings)
        lines += ["", "## " + entry["faqHeading"]]
        for question, answer in filled_faq(texts["faq"], values):
            lines += ["", "### " + question, answer]
    return lines
