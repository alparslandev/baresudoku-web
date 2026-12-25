import datetime
import html
import json
import os
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGET = os.path.join(ROOT, "src", "listings.json")
AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15"
SEARCH = "https://itunes.apple.com/search?term=sudoku&country=us&entity=software&limit=30"
LOOKUP = "https://itunes.apple.com/lookup?country=us&id="
STORE_PAGE = "https://apps.apple.com/us/app/id%s"
FDROID_PAGE = "https://f-droid.org/en/packages/%s/"
POPULAR_RATINGS = 10000
OTHER_PUZZLES = (1505735640, 1452992954, 6761760135, 1618041797, 1494084760, 6787716218)
OWN_APP = 6817510508
AD_FREE_APPS = (OWN_APP, 1533935003, 6502922368, 6784529870, 6754818070, 6759472395, 6821453207)
FDROID_APPS = ("com.kaajjo.libresudoku", "org.moire.opensudoku", "io.github.ukpratik.lanternsudoku", "org.secuso.privacyfriendlysudoku", "com.galaxyrio.sudokusolver")
MONTHS = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
PRICE = re.compile(r"\$(\d+\.\d\d)")


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": AGENT}), timeout=40) as response:
        return response.read().decode("utf-8")


def visible_text(page):
    body = re.sub(r"<(script|style|svg|head).*?</\1>", "", page, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub("<[^>]+>", " ", body)))


def clean_name(name):
    return re.sub(r"^\W+|[^\w:)!]+$", "", name).replace("\u2013", "-").replace("\u2014", "-").strip()


def paid_items(information):
    found = re.search(r"In-App Purchases Yes (.*?)(?: Learn More|$)", information)
    return re.findall(r"(\S.*?) \$(\d+\.\d\d)", found.group(1)) if found else []


def store_row(app):
    text = visible_text(fetch(STORE_PAGE % app["trackId"]))
    information = re.search(r"Age Rating (.{0,900}?) Copyright", text) or re.search(r"Age Rating (.{0,900})", text)
    if not information:
        raise SystemExit("magaza sayfasi okunamadi: %s" % app["trackId"])
    items = paid_items(information.group(1))
    prices = sorted(float(price) for _, price in items)
    removal = [(name.strip(), price) for name, price in items if re.search(r"\bads?\b", name, re.I)]
    return {
        "id": app["trackId"], "name": clean_name(app["trackName"]), "seller": app["sellerName"], "ratings": app["userRatingCount"],
        "updated": app["currentVersionReleaseDate"][:10], "adLabel": "Contains Advertising" in information.group(1),
        "adData": "Third-Party Advertising" in text, "noData": "Data Not Collected" in text,
        "removal": min((price for _, price in removal), key=float) if removal else None,
        "paid": ["%.2f" % prices[0], "%.2f" % prices[-1]] if prices else None,
    }


def fdroid_row(package):
    text = visible_text(fetch(FDROID_PAGE % package))
    page_license = re.search(r"License (?:GNU General Public License )?v?([\d.]+ (?:or later|only))", text)
    version = re.search(r"Version \S+ \(\d+\) suggested Added on ([A-Z][a-z]{2}) (\d+), (\d{4})", text)
    name = re.search(r"<title>(.*?) \| F-Droid", fetch(FDROID_PAGE % package))
    android = re.search(r"requires Android ([\d.]+)", text)
    if not (page_license and version and name and android) or "Anti-Feature" in text:
        raise SystemExit("F-Droid sayfasi okunamadi: " + package)
    month, day, year = version.groups()
    return {
        "id": package, "name": clean_name(html.unescape(name.group(1))), "license": "GPL-" + page_license.group(1),
        "android": android.group(1).removesuffix(".0"), "updated": "%s-%02d-%02d" % (year, MONTHS.index(month) + 1, int(day)),
    }


def shows_ads(row):
    return row["adLabel"] or row["removal"] is not None


def main():
    found = json.loads(fetch(SEARCH))["results"]
    popular = [app for app in found if app.get("price") == 0 and app["userRatingCount"] >= POPULAR_RATINGS and app["trackId"] not in OTHER_PUZZLES]
    chosen = json.loads(fetch(LOOKUP + ",".join(map(str, AD_FREE_APPS))))["results"]
    with ThreadPoolExecutor(6) as pool:
        popular_rows = sorted(pool.map(store_row, popular), key=lambda row: -row["ratings"])
        free_rows = sorted(pool.map(store_row, chosen), key=lambda row: row["name"].lower())
        open_rows = sorted(pool.map(fdroid_row, FDROID_APPS), key=lambda row: row["name"].lower())
    failing = [row["name"] for row in free_rows if shows_ads(row) or row["adData"]]
    if failing or len(free_rows) != len(AD_FREE_APPS) or len(popular_rows) < 10:
        raise SystemExit("liste kosulu bozuldu: %s, %d, %d" % (failing, len(free_rows), len(popular_rows)))
    out = {"checked": datetime.date.today().isoformat(), "minimumRatings": POPULAR_RATINGS, "popular": popular_rows, "adFree": free_rows, "openSource": open_rows}
    with open(TARGET, "w", encoding="utf-8") as f:
        f.write(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print("src/listings.json: %d populer (%d reklamli), %d reklamsiz, %d acik kaynak" % (len(popular_rows), sum(map(shows_ads, popular_rows)), len(free_rows), len(open_rows)))


if __name__ == "__main__":
    main()
