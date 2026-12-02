"""Validate and merge independently sourced issue facts and original bond-news notes."""
import argparse
import json
import re
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.parse import urlsplit

DATA = Path(__file__).resolve().parents[1] / "site" / "data"
FEEDS = {
    "bondsupermart": "bond-ipo-bondsupermart.json",
    "poems": "bond-ipo-poems.json",
    "news": "bond-news.json",
}
REGIONS = {"Singapore", "Rest of world", "Unverified"}
STAGES = {"Announced", "Priced", "Issued", "Reopening priced", "Reopening issued", "Withdrawn"}
ISSUE_REQUIRED = {"id", "issuer", "name", "currency", "region", "stage", "date", "source_url"}
ISSUE_OPTIONAL = {"isin", "coupon_pct", "maturity", "issue_date", "note"}
NEWS_FIELDS = {"id", "date", "title", "summary", "source_url"}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def url_ok(value):
    if not isinstance(value, str) or len(value) > 900 or re.search(r"\s|[<>\"\\]", value):
        return False
    url = urlsplit(value)
    return url.scheme == "https" and bool(url.hostname) and not url.username and not url.password


def nonempty(value, limit):
    return isinstance(value, str) and 0 < len(value.strip()) <= limit and not re.search(r"[\x00-\x1f]", value)


def day(value):
    return isinstance(value, str) and bool(re.fullmatch(r"\d{4}-\d{2}-\d{2}", value)) and bool(date.fromisoformat(value))


def validate(payload, lane):
    require(isinstance(payload, dict) and set(payload) == {"schema_version", "source", "checked_at", "rows"}
            and payload["schema_version"] == 1 and payload["source"] == lane, "Invalid bond intelligence feed")
    stamp = datetime.fromisoformat(payload["checked_at"])
    require(stamp.utcoffset() == timedelta(hours=8), "Use an explicit Singapore timestamp")
    require(isinstance(payload["rows"], list), "Expected a list of records")
    seen = set()
    for row in payload["rows"]:
        require(isinstance(row, dict), "Invalid bond intelligence record")
        key = row.get("id")
        require(isinstance(key, str) and re.fullmatch(r"[a-z0-9][a-z0-9-]{2,79}", key) and key not in seen,
                "Invalid or repeated record ID")
        seen.add(key)
        require(day(row.get("date")) and row["date"] <= stamp.date().isoformat(), f"Invalid evidence date: {key}")
        require(url_ok(row.get("source_url")), f"Missing or invalid source URL: {key}")
        if lane == "news":
            require(NEWS_FIELDS <= row.keys() <= NEWS_FIELDS | {"verified_url"}, f"Unexpected news fields: {key}")
            require(nonempty(row["title"], 150) and nonempty(row["summary"], 520), f"Invalid news copy: {key}")
            require(urlsplit(row["source_url"]).hostname == "www.bondsupermart.com"
                    and urlsplit(row["source_url"]).path.startswith("/bsm/article-detail/"),
                    f"Expected a direct Bondsupermart article: {key}")
            if "verified_url" in row:
                require(url_ok(row["verified_url"]), f"Invalid filing URL: {key}")
        else:
            require(ISSUE_REQUIRED <= row.keys() <= ISSUE_REQUIRED | ISSUE_OPTIONAL, f"Unexpected issue fields: {key}")
            require(row["currency"] in {"USD", "SGD"} and row["region"] in REGIONS and row["stage"] in STAGES,
                    f"Unexpected currency, region or status: {key}")
            require(nonempty(row["issuer"], 200) and nonempty(row["name"], 180), f"Missing issue name or issuer: {key}")
            host = urlsplit(row["source_url"]).hostname.removeprefix("www.")
            require(host not in {"poems.com.sg", "bondsupermart.com", "bondsupermart.com.my", "p2.poems.com.sg"},
                    f"Use an independently public issue source: {key}")
            if "isin" in row:
                require(bool(re.fullmatch(r"[A-Z]{2}[A-Z0-9]{9}\d", row["isin"])), f"Invalid ISIN: {key}")
            if "coupon_pct" in row:
                require(bool(re.fullmatch(r"\d{1,2}(?:\.\d{1,8})?", row["coupon_pct"])), f"Invalid coupon: {key}")
            if "maturity" in row:
                require(row["maturity"] == "Perpetual" or day(row["maturity"]), f"Invalid maturity: {key}")
            if "issue_date" in row:
                require(day(row["issue_date"]), f"Invalid issue date: {key}")
            if "note" in row:
                require(nonempty(row["note"], 300), f"Invalid issue note: {key}")
    return payload


def validate_site(site):
    for lane, filename in FEEDS.items():
        path = site / "data" / filename
        if path.exists():
            validate(json.loads(path.read_text(encoding="utf-8")), lane)


def update(lane, incoming, path):
    validate(incoming, lane)
    prior = validate(json.loads(path.read_text(encoding="utf-8")), lane) if path.exists() else None
    if prior and datetime.fromisoformat(incoming["checked_at"]) < datetime.fromisoformat(prior["checked_at"]):
        raise ValueError("The input predates the saved feed. Recheck the current snapshot.")
    saved = {row["id"]: row for row in prior["rows"]} if prior else {}
    rows = dict(saved)
    for row in incoming["rows"]:
        old = saved.get(row["id"])
        if old and lane == "news":
            require(old == row, f"News record already exists: {row['id']}")
        if old and lane != "news":
            require((row["currency"], row.get("isin", old.get("isin"))) == (old["currency"], old.get("isin", row.get("isin")))
                    and row["date"] >= old["date"], f"Issue identity or evidence date changed: {row['id']}")
            row = {**old, **row}
        rows[row["id"]] = row
    if prior and rows == saved:
        return False
    next_feed = {**incoming, "rows": sorted(rows.values(), key=lambda r: (r["date"], r["id"]), reverse=True)}
    validate(next_feed, lane)
    path.write_text(json.dumps(next_feed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return True


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lane", choices=tuple(FEEDS))
    parser.add_argument("reviewed_json", type=Path)
    args = parser.parse_args()
    changed = update(args.lane, json.loads(args.reviewed_json.read_text(encoding="utf-8")), DATA / FEEDS[args.lane])
    print("Updated" if changed else "No changes", FEEDS[args.lane])
