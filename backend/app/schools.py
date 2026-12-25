"""Colleges and universities from CHED's directory. tools/build_schools.py makes schools.json."""

import json
import re
import unicodedata
from pathlib import Path

# The order the government lists them in. Each is the start of a region's name in the data.
REGION_ORDER = [
    "National Capital",
    "Cordillera",
    "Region I ",
    "Region II ",
    "Region III ",
    "Region IV-A ",
    "MIMAROPA",
    "Region V ",
    "Region VI ",
    "Negros Island",
    "Region VII ",
    "Region VIII ",
    "Region IX ",
    "Region X ",
    "Region XI ",
    "Region XII ",
    "Region XIII ",
    "Bangsamoro",
]

_data = json.loads((Path(__file__).parent / "data" / "schools.json").read_text("utf-8"))
_data["regions"].sort(
    key=lambda item: next(
        (i for i, start in enumerate(REGION_ORDER) if item["region"].startswith(start)),
        len(REGION_ORDER),
    )
)

SOURCE = {
    "name": "Higher Education Institution directory",
    "publisher": "Commission on Higher Education",
    "url": _data["source"],
}
RETRIEVED: str = _data["retrieved"]
REGIONS: list[str] = [region["region"] for region in _data["regions"]]
_all = [
    {**school, "region": region["region"], "free_tuition": school["type"] == "state"}
    for region in _data["regions"]
    for school in region["schools"]
    # CHED's directory still has rows such as "HEI Name 1" and "Colegio de Iligan (DEFUNCT)".
    if not re.search(r"^HEI name \d|\(defunct\)", school["name"], re.IGNORECASE)
]
# State schools first, because their tuition is free for those who qualify.
TYPE_ORDER = ["state", "local", "private", None]

# Short names that the initials don't give, or, like UP, that many other schools share.
ALIASES = {
    "batstateu": "batangas state university",
    "bulsu": "bulacan state university",
    "cvsu": "cavite state university",
    "norsu": "negros oriental state university",
    "plmar": "pamantasan ng lungsod ng marikina",
    "uerm": "university of the east ramon magsaysay",
    "up": "university of the philippines",
    "upang": "university of pangasinan",
    "ustp": "university of science and technology of southern philippines",
}
SMALL_WORDS = {"of", "the", "and", "for", "in", "at", "ng", "sa", "de", "del"}


def _words(text: str) -> list[str]:
    """Lowercase words without accents, so "binan" finds Biñan."""
    plain = unicodedata.normalize("NFKD", text.casefold())
    plain = "".join(c for c in plain if not unicodedata.combining(c))
    return re.findall(r"\w+", re.sub("['’`]", "", plain))


def _initials(words: list[str]) -> set[str]:
    """ "DLSU" counts every word, "PUP" leaves the small ones out."""
    return {
        "".join(word[0] for word in words),
        "".join(word[0] for word in words if word not in SMALL_WORDS),
    }


def _parts(name: str) -> list[list[str]]:
    """The school itself, then its campus: "Mindanao State University - Buug"."""
    parts = re.split(r"[-–,/]", re.sub(r"\(.*?\)", "", name))
    return [words for part in parts if (words := _words(part))]


_school_names = {tuple(_parts(school["name"])[0]) for school in _all}


def _short_names(name: str) -> set[str]:
    parts = _parts(name)
    words = [word for part in parts for word in part]
    found = _initials(words)
    # Some campuses follow without a comma or dash, like "National University Clark".
    for end in range(1, len(words)):
        if tuple(words[:end]) in _school_names:
            found |= _initials(words[:end])
    for campus in parts[1:]:
        found |= {short for short in _initials(campus) if len(short) > 2}
    return {short for short in found if len(short) > 1}


_index = [
    (" ".join(_words(s["name"])), _short_names(s["name"]), " ".join(_words(s["address"])))
    for s in _all
]


def _rank(word: str, name: str, short_names: set[str], place: str) -> int | None:
    if f" {word} " in f" {name} ":
        return 1
    if name.startswith(ALIASES[word]) if word in ALIASES else word in short_names:
        return 2
    # Half a word counts less than a short name, so "UP" isn't about Upi.
    if f" {word}" in f" {name}":
        return 3
    return 4 if f" {word}" in f" {place}" else None


def find(region: str, search: str, kind: str | None) -> list[dict]:
    """Schools that match every word, best first. Without words, by type."""
    words = _words(search)
    start = " ".join(words)
    found = []
    for school, (name, short_names, place) in zip(_all, _index, strict=True):
        if (region and school["region"] != region) or (kind and school["type"] != kind):
            continue
        ranks = [_rank(word, name, short_names, place) for word in words]
        if None not in ranks:
            # The shortest name is usually the main campus.
            best = (sum(ranks), not name.startswith(start), len(name))
            order = best if words else (TYPE_ORDER.index(school["type"]),)
            found.append((order, school))
    found.sort(key=lambda item: item[0])
    return [school for _, school in found]
