"""Rebuild app/data/schools.json from CHED's public school directory.

    python tools/build_schools.py

It reads one page a second and keeps each page in .local/heida, so a stopped run can go on.
Only the school's name, type, place and website are kept. Staff names and contacts are not.
"""

import html
import json
import re
import time
from datetime import date
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[2]
PAGES = ROOT / ".local" / "heida"
OUT = ROOT / "backend" / "app" / "data" / "schools.json"
DIRECTORY = "https://heida.ched.gov.ph/hei-directory"


def text(fragment: str) -> str:
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", fragment)).split())


def page(client: httpx.Client, name: str, url: str) -> str:
    saved = PAGES / f"{name}.html"
    if saved.exists():
        return saved.read_text(encoding="utf-8")
    for wait in (5, 20, 60):
        time.sleep(1)
        try:
            response = client.get(url)
            if response.status_code == 200:
                saved.write_text(response.text, encoding="utf-8")
                return response.text
        except httpx.HTTPError:
            pass
        time.sleep(wait)
    raise SystemExit(f"Could not read {url}. Run this again later.")


def kind(ched_type: str) -> str | None:
    if "Chartered State" in ched_type or "State College" in ched_type:
        return "state"
    if "Local Government" in ched_type:
        return "local"
    if ched_type.startswith("Private"):
        return "private"
    return None  # Shown without a type, because CHED's entry is unclear.


def website(cell: str) -> str | None:
    for link in re.findall(r'href="(https?://[^"]+)"', cell):
        link = re.split(r"[\s,;]", html.unescape(link).strip())[0]
        if re.fullmatch(r"https?://[\w-]+(\.[\w-]+)+(/[^\s]*)?", link):
            return link
    return None


def rows(source: str) -> list[dict]:
    body = source[source.index("<tbody") : source.index("</tbody>")]
    found = []
    for row in re.findall(r"<tr.*?</tr>", body, re.S):
        cells = re.findall(r"<td.*?</td>", row, re.S)
        if len(cells) < 4:
            continue
        name = re.search(r"leading-tight\">(.*?)</span>", cells[0], re.S)
        found.append(
            {
                "name": text(name[1]),
                "type": kind(text(cells[1])),
                "address": text(cells[3]),
                "website": website(cells[2]),
            }
        )
    return found


def main() -> None:
    PAGES.mkdir(parents=True, exist_ok=True)
    regions = []
    with httpx.Client(timeout=40, follow_redirects=True) as client:
        index = page(client, "index", DIRECTORY)
        for number in sorted(set(map(int, re.findall(r"hei-directory/(\d+)", index)))):
            first = page(client, f"{number}-1", f"{DIRECTORY}/{number}")
            name = re.search(r"list of institutions in(.*?)</", first, re.S)
            last = max([1, *map(int, re.findall(r"gotoPage\((\d+), 'page'\)", first))])
            schools = rows(first)
            for current in range(2, last + 1):
                url = f"{DIRECTORY}/{number}?page={current}"
                schools += rows(page(client, f"{number}-{current}", url))
            unique = {(s["name"], s["address"]): s for s in schools}
            regions.append(
                {
                    "region": text(name[1]) if name else str(number),
                    "schools": sorted(unique.values(), key=lambda s: s["name"].lower()),
                }
            )
            print(f"{regions[-1]['region']}: {len(unique)} schools", flush=True)
    regions.sort(key=lambda r: r["region"])
    data = {"source": DIRECTORY, "retrieved": date.today().isoformat(), "regions": regions}
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", "utf-8", newline="\n")


if __name__ == "__main__":
    main()
