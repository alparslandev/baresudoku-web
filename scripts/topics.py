import datetime
import os

import guide
import i18n
from consts import SITE

EXAMPLES = ["hidden-single", "x-wing"]
TOOL_PAGES = ("solver", "print", "daily")


def path(slug):
    return lambda code: i18n.path(code) + slug + "/"


def link_target(code, key):
    if key in TOOL_PAGES or key in i18n.TOPIC_SLUGS:
        return i18n.path(code) + key + "/"
    return guide.link_target(code, key)


def rich(text, code):
    return guide.LINK.sub(lambda m: '<a href="%s">%s</a>' % (link_target(code, m.group(2)), m.group(1)), guide.esc(text))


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


def body(code, slug, site_entry, guide_entry, strings, examples, modified):
    texts = site_entry["topics"][slug]
    labels = guide_entry["labels"]
    parts = ["<h1>%s</h1>" % guide.esc(texts["h1"])]
    parts += ["<p>%s</p>" % rich(p, code) for p in texts["intro"]]
    for section in texts["sections"]:
        parts.append("<h2>%s</h2>" % guide.esc(section["h"]))
        parts += ["<p>%s</p>" % rich(p, code) for p in section.get("p", [])]
        if section.get("list"):
            tag = "ol" if section.get("ordered") else "ul"
            parts.append("<%s>%s</%s>" % (tag, "".join("<li>%s</li>" % rich(item, code) for item in section["list"]), tag))
        if section.get("figure") == "examples":
            parts += examples_html(code, guide_entry, strings, examples)
        elif section.get("figure") == "techniques":
            parts += techniques_html(code, guide_entry, strings)
    parts += guide.faq_html(site_entry["faqHeading"], texts["faq"])
    links = [(i18n.path(code), labels["play"])]
    links += [(path(other)(code), site_entry["topics"][other]["link"]) for other in i18n.TOPIC_SLUGS if other != slug]
    links.append((guide.index_path(code), labels["techniques"]))
    parts.append('<p class="pager">%s</p>' % "".join('<a href="%s">%s</a>' % (href, guide.esc(label)) for href, label in links))
    parts.append(guide.meta_html(site_entry, modified))
    return "\n".join(parts)


def published(lastmod):
    try:
        dates = guide.run(["git", "log", "--diff-filter=A", "--format=%cs", "--", "scripts/topics.py"], 10).split()
    except Exception:
        dates = []
    return min(dates[-1], lastmod) if dates else min(datetime.date.today().isoformat(), lastmod)


def home_links(code, entry):
    return [(path(slug)(code), entry["topics"][slug]["link"]) for slug in i18n.TOPIC_SLUGS]


def write_all(write, dist, template, css, codes, site, guides, tables, examples, names, lastmod):
    dates = (published(lastmod), lastmod)
    languages = {code: {"name": names[code]} for code in codes}
    for code in codes:
        for slug in i18n.TOPIC_SLUGS:
            texts = site[code]["topics"][slug]
            resolve = path(slug)
            url = SITE + resolve(code)
            trail = [(texts["h1"], resolve(code))]
            content = body(code, slug, site[code], guides[code], tables[code], examples, lastmod)
            data = guide.jsonld(code, url, texts["title"], texts["description"], texts["h1"], texts["faq"], trail, dates[0], dates[1], content)
            out = guide.render(template, css, code, url, resolve(code), texts["title"], texts["description"], guides[code], site[code], languages, content, data, trail, dates, resolve)
            write(dist, os.path.join(resolve(code).strip("/"), "index.html"), out)
    return len(codes) * len(i18n.TOPIC_SLUGS)


def header_paths():
    return [prefix + slug + "/" for slug in i18n.TOPIC_SLUGS for prefix in ("/", "/:lang/")]


def llms_lines(entry):
    lines = ["", "## Topics"]
    lines += ["- [%s](%s): %s" % (entry["topics"][slug]["h1"], SITE + path(slug)("en"), entry["topics"][slug]["description"]) for slug in i18n.TOPIC_SLUGS]
    return lines


def full_text_lines(entry):
    lines = []
    for slug in i18n.TOPIC_SLUGS:
        texts = entry["topics"][slug]
        lines += ["", "---", "", "# " + texts["h1"], ""] + [guide.plain(p) for p in texts["intro"]]
        for section in texts["sections"]:
            lines += ["", "## " + section["h"]] + [guide.plain(p) for p in section.get("p", [])]
            lines += ["- " + guide.plain(item) for item in section.get("list", [])]
        lines += ["", "## " + entry["faqHeading"]]
        for question, answer in texts["faq"]:
            lines += ["", "### " + question, answer]
    return lines
