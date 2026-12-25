import facts
import guide
from consts import ANDROID_REPO, SITE, WEB_REPO

LISTINGS = facts.load("listings.json")
STORE_PAGE = "https://apps.apple.com/us/app/id%s"
FDROID_PAGE = "https://f-droid.org/packages/%s/"
OWN_APP = "Bare Sudoku"
OWN_PLATFORMS = "Android, iPhone, iPad, Mac, Apple TV, Apple Vision Pro, Windows, Meta Quest"
OWN_LICENSE = "GPL-3.0"
SUDOKU_COM = 1193508329


def own_listing():
    return next(row for row in LISTINGS["adFree"] if row["name"].startswith(OWN_APP))


def dollars(price):
    return "$" + price


def price_range(row, none):
    if not row["paid"]:
        return none
    low, high = row["paid"]
    return dollars(low) if low == high else "%s - %s" % (dollars(low), dollars(high))


def values(code):
    popular = LISTINGS["popular"]
    labelled = sum(row["adLabel"] for row in popular)
    sudoku_com = next(row for row in popular if row["id"] == SUDOKU_COM)
    return {
        "checked": facts.date(code, LISTINGS["checked"]), "total": len(popular) + len(LISTINGS["adFree"]), "popular": len(popular),
        "minimum": facts.number(code, LISTINGS["minimumRatings"]), "labelled": labelled, "unlabelled": len(popular) - labelled,
        "adFree": len(LISTINGS["adFree"]), "sudokuComPrice": dollars(sudoku_com["removal"]),
    }


def outside_link(url, text):
    return '<a href="%s" rel="nofollow noopener">%s</a>' % (guide.esc(url), guide.esc(text))


def store_name(row):
    return "%s <small>%s</small>" % (outside_link(STORE_PAGE % row["id"], row["name"]), guide.esc(row["seller"]))


def wide(table):
    return table.replace('class="data"', 'class="data wide"', 1)


def popular_table(code, labels):
    rows = [[store_name(row), facts.number(code, row["ratings"]), guide.esc(labels["adLabel"] if row["adLabel"] else labels["adRemoval"]), dollars(row["removal"]) if row["removal"] else guide.esc(labels["notListed"])] for row in LISTINGS["popular"]]
    return wide(facts.table([labels["app"], labels["ratings"], labels["ads"], labels["removal"]], rows))


def ad_free_table(code, labels):
    rows = [[store_name(row), facts.number(code, row["ratings"]), guide.esc(price_range(row, labels["nothing"])), guide.esc(labels["noData"] if row["noData"] else labels["someData"])] for row in LISTINGS["adFree"]]
    return wide(facts.table([labels["app"], labels["ratings"], labels["paid"], labels["privacy"]], rows))


def open_table(code, labels):
    own = ["<strong>%s</strong>" % OWN_APP, guide.esc("%s, %s" % (OWN_PLATFORMS, labels["web"])), OWN_LICENSE, guide.esc(facts.date(code, own_listing()["updated"]))]
    others = [[outside_link(FDROID_PAGE % row["id"], row["name"]), "Android %s+" % row["android"], guide.esc(row["license"]), guide.esc(facts.date(code, row["updated"]))] for row in LISTINGS["openSource"]]
    return wide(facts.table([labels["app"], labels["platforms"], labels["license"], labels["updated"]], [own] + others))


def repositories(code, labels):
    items = ((ANDROID_REPO, labels["appsCode"]), (WEB_REPO, labels["webCode"]))
    return "<ul>%s</ul>" % "".join('<li><a href="%s">%s</a>: %s</li>' % (url, url.removeprefix("https://"), guide.esc(text)) for url, text in items)


def popular_lines():
    return ["- %s (%s): %s ratings, %s, ad removal %s" % (row["name"], row["seller"], facts.number("en", row["ratings"]), "Contains Advertising label" if row["adLabel"] else "no label but sells ad removal", dollars(row["removal"]) if row["removal"] else "not listed by name") for row in LISTINGS["popular"]]


def ad_free_lines():
    return ["- %s (%s): no ads, paid items %s, %s" % (row["name"], row["seller"], price_range(row, "none"), "Data Not Collected" if row["noData"] else "collects some data") for row in LISTINGS["adFree"]]


def open_lines():
    return ["- %s: %s, web; %s" % (OWN_APP, OWN_PLATFORMS, OWN_LICENSE)] + ["- %s: Android %s or newer; %s; latest version %s" % (row["name"], row["android"], row["license"], row["updated"]) for row in LISTINGS["openSource"]]


def repository_lines():
    return ["- Apps: " + ANDROID_REPO, "- Website: " + WEB_REPO]


FIGURES = {"popularApps": popular_table, "adFreeApps": ad_free_table, "openApps": open_table, "repositories": repositories}
LINES = {"popularApps": popular_lines, "adFreeApps": ad_free_lines, "openApps": open_lines, "repositories": repository_lines}


def listings_file(modified):
    return {
        "name": "Free Sudoku apps and ads: App Store and F-Droid listings",
        "description": "Free classic Sudoku apps with more than %s ratings among the first results for sudoku in the US App Store, free Sudoku apps whose listing shows no ads, and open source Sudoku apps on F-Droid, read from the public listings on %s." % (facts.number("en", LISTINGS["minimumRatings"]), LISTINGS["checked"]),
        "page": SITE + "/no-ads/", "source": facts.SOURCES["no-ads"], "license": facts.DATA_LICENSE, "attribution": facts.DATA_ATTRIBUTION, "updated": modified, **LISTINGS,
    }
