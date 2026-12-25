#!/usr/bin/env python3
"""Temples, monasteries and stupas in the Department of Archaeology's monument lists.

    python scripts/sync_monument_lists.py [--dry-run]

The Department's lists of protected monuments, district by district, were typed up on English
Wikipedia (CC BY-SA 4.0). This reads those pages, keeps the entries whose name says they are a
temple, monastery, stupa, math or than, and writes
data/sacred/live_monument_lists_snapshot.json.

Statues, inscriptions and other movable things are left out on purpose: the lists say where they
stand, and many of Nepal's have been stolen. Runs once a week in GitHub Actions. If Wikipedia
cannot be read, the previous snapshot stays as it was and the script exits 1.
"""

from __future__ import annotations

import argparse
import html
import re
import sys
import time
import urllib.parse
from collections import Counter
from typing import Any

import sacred_sites as rules
from nepal_common import REPO_ROOT, fetch_json, read_json, write_if_changed

API = "https://en.wikipedia.org/w/api.php"
OUTPUT = REPO_ROOT / "data" / "sacred" / "live_monument_lists_snapshot.json"
PREFIX = "List of monuments in "
FIELDS = ["number", "kind", "religion", "name", "place", "district", "page", "article"]
MINIMUM = 600
BATCH = 50  # pages for each request, the most the API gives
PAUSE_S = 10  # the API answers "too many requests" when asked faster

# The project's names for districts that Wikipedia spells differently. The two that were
# divided in 2015 cannot be split, because the lists still use the old district.
DISTRICTS = {
    "Chitwan": "Chitawan", "Kapilvastu": "Kapilbastu", "Kavrepalanchok": "Kabhrepalanchok", "Kavre": "Kabhrepalanchok",
    "Makwanpur": "Makawanpur", "Tanahun": "Tanahu", "Tehrathum": "Terhathum", "Parasi": "Nawalparasi",
    "Metropolis 9, Kathmandu": "Kathmandu", "Metropolis 10, Kathmandu": "Kathmandu",
}
MOVABLE = re.compile(
    r"statue|idol|image|murt[hi]|toran|inscription|shil[ae]?patra|silapatra|bell|lion|pillar|pole|drum|door|kalash|jaldroni|sundial|painting|throne|devotee|garud|"
    r"gate|window|archive|fragment|stambha|pith|stone|tap|trident|bhaktini|baahan|bahan",
    re.IGNORECASE,
)
# Things that belong to a temple, listed under its name: "Bhatbhateni Temple Lions", "God inside the Narayan Temple".
PART_OF_ONE = re.compile(
    r"\b(?:lions|jhallar|shilapatra|inscription|goti house|copper toran|chaitya idol)$|temple (?:sattal|pati)$|^sattal |^trust house|^pati behind|"
    r"^(?:toran of|gods? (?:at|inside)|open gods|shiva at|murti at|monuments in|shatkon of|narayan satue)\b",
    re.IGNORECASE,
)
# Entries that the rules read wrongly; found by reading all of them on 25 December 2026.
CORRECTIONS = {
    "NP-KMC01-64": {"kind": "monastery", "religion": "buddhist"},  # the god house of a vihar
    "NP-KTMKP-03": {"religion": "mixed"},  # Adinath of Chobhar, worshipped as Lokeshwar and as Shiva
    "NP-KMC12-30": {"kind": "temple", "religion": None},  # "Chaityakar Temple": a temple in the shape of a chaitya
}
BUILDING = re.compile(
    r"home|house|palace|darbar|durbar|fort|gadh|kot\b|pati|pavilion|sat+t?al|falcha|hiti|dhar[ao]|pond|pokhari|well|chok|chwok|chowk|ruin|archaeolog|archeolog|cave|garden|"
    r"dabali|dabu|ghat|school|museum|bridge|tomb|ghar\b|quarter|mandap|chaughar|sarkup|area|surround",
    re.IGNORECASE,
)


def ask(**params: str) -> dict[str, Any]:
    query = urllib.parse.urlencode({"action": "query", "format": "json", "formatversion": "2", **params})
    data = fetch_json(f"{API}?{query}", timeout=90, tries=6, wait=20)
    if "error" in data:
        raise ValueError(data["error"].get("info", "the API returned an error"))
    return data


def is_nepal_list(title: str) -> bool:
    return title.startswith(PREFIX) and (title.endswith((", Nepal", ", Kathmandu")))


def read_lists() -> dict[str, str]:
    """Title and wikitext of every list for Nepal."""
    pages: dict[str, str] = {}
    more: dict[str, str] = {}
    while True:
        data = ask(
            generator="allpages", gapprefix=PREFIX, gapfilterredir="nonredirects", gaplimit=str(BATCH),
            prop="revisions", rvprop="content", rvslots="main", **more,
        )
        for page in data.get("query", {}).get("pages", []):
            # A large answer is split, and a page then comes without its text until a later part.
            if is_nepal_list(page["title"]) and page.get("revisions"):
                pages[page["title"]] = page["revisions"][0]["slots"]["main"]["content"]
        if "continue" not in data:
            return pages
        more = {k: v for k, v in data["continue"].items() if k != "continue"}
        time.sleep(PAUSE_S)


def _template_end(text: str, start: int) -> int:
    depth, i = 0, start
    while i < len(text):
        pair = text[i : i + 2]
        if pair == "{{":
            depth, i = depth + 1, i + 2
        elif pair == "}}":
            depth, i = depth - 1, i + 2
            if depth == 0:
                return i
        else:
            i += 1
    return len(text)


def parse_rows(wikitext: str) -> list[dict[str, str]]:
    """The arguments of each {{Nepal Monument row}}, allowing for links and templates inside them."""
    rows = []
    for match in re.finditer(r"\{\{\s*Nepal Monument row", wikitext):
        body = wikitext[match.start() + 2 : _template_end(wikitext, match.start()) - 2]
        # Hide the bars inside [[a|b]] and {{a|b}} before splitting on the others.
        body = re.sub(r"\[\[[^\]]*\]\]|\{\{[^{}]*\}\}", lambda m: m.group(0).replace("|", "\0"), body)
        pairs = (part.split("=", 1) for part in body.split("|")[1:] if "=" in part)
        rows.append({k.strip(): v.replace("\0", "|").strip() for k, v in pairs})
    return rows


def plain(value: str) -> str:
    """Wikitext to text."""
    value = re.sub(r"<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->|\{\{[^}]*\}\}|<[^>]+>", "", value, flags=re.DOTALL)
    value = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", value)
    value = re.sub(r"\[https?://\S+\s*([^\]]*)\]", r"\1", value)
    value = html.unescape(value).replace("'''", "").replace("''", "").replace("??", "")
    return re.sub(r"\s+", " ", value).strip(" ,;")


def kind_of(name: str) -> str | None:
    """The kind an entry's name states, or None. A deity's name alone is usually an image, not a temple."""
    if rules.NEVER.search(name) or rules.OTHER_FAITH.search(name) or PART_OF_ONE.search(name):
        return None
    kind = rules.kind_from_name(name)
    if kind == "shrine":
        return None if MOVABLE.search(name) or BUILDING.search(name) else "shrine"
    if kind:
        return None if MOVABLE.search(name) and not re.search(r"temple|mandir|gumba|gompa|monaster|bahal?|vihar|chaitya|stupa", name, re.IGNORECASE) else kind
    return None


def to_record(row: dict[str, str], page: str) -> dict[str, Any] | None:
    name = plain(row.get("description", ""))
    kind = kind_of(name) if name else None
    if kind is None:
        return None
    district = plain(row.get("district", "")) or page.removeprefix(PREFIX).removesuffix(", Nepal")
    place = ", ".join(dict.fromkeys(p for p in (plain(row.get("location", "")), plain(row.get("address", ""))) if p and p != district))
    link = re.search(r"\[\[([^|\]#]+)", row.get("description", ""))
    number = plain(row.get("number", ""))
    return {
        "number": number, "kind": kind, "religion": rules.religion_from_name(name, kind), "name": name,
        "place": place or None, "district": DISTRICTS.get(district, district), "page": page.removeprefix(PREFIX),
        "article": link.group(1).strip() if link and ":" not in link.group(1) else None,
        **CORRECTIONS.get(number, {}),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Sync the official monument lists from Wikipedia (CC BY-SA 4.0).")
    parser.add_argument("--dry-run", action="store_true", help="Say what would be read, without reading it")
    args = parser.parse_args(argv)
    if args.dry_run:
        print(f"[DRY RUN] Would read every '{PREFIX}…, Nepal' page from {API}, {BATCH} at a time.")
        return 0

    records, entries = [], 0
    try:
        pages = read_lists()
        for title, wikitext in pages.items():
            rows = parse_rows(wikitext)
            entries += len(rows)
            records += [r for r in (to_record(row, title) for row in rows) if r]
    except (OSError, ValueError, KeyError, IndexError) as exc:
        print(f"[ERROR] Wikipedia: {exc}. The previous snapshot is unchanged.", file=sys.stderr)
        return 1
    if len(records) < MINIMUM or len(records) < 0.7 * (read_json(OUTPUT).get("metadata") or {}).get("record_count", 0):
        print(f"[ERROR] Wikipedia: only {len(records)} records, which looks wrong. Nothing written.", file=sys.stderr)
        return 1
    records.sort(key=lambda r: (r["district"], r["page"], r["number"], r["name"]))
    kinds = Counter(r["kind"] for r in records)
    write_if_changed(
        OUTPUT,
        {
            "source": "Department of Archaeology, Government of Nepal, monument lists as typed up by contributors to English Wikipedia",
            "source_url": "https://en.wikipedia.org/wiki/List_of_monuments_in_Nepal",
            "license": "CC BY-SA 4.0",
            "note": "Only entries whose name says temple, monastery, stupa, math or than. Statues, inscriptions, rest houses, wells, palaces, houses and entries named only after a deity are left out.",
            "pages_read": len(pages),
            "entries_read": entries,
            "kind_counts": {k: kinds[k] for k in rules.KINDS if k != "unspecified"},
            "fields": FIELDS,
        },
        "monuments",
        [[r[f] for f in FIELDS] for r in records],
    )
    print(f"[OK] Wikipedia: {len(records)} of {entries} listed monuments on {len(pages)} pages: {dict(kinds)}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
