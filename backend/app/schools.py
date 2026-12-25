"""Colleges and universities from CHED's directory. tools/build_schools.py makes schools.json."""

import json
from pathlib import Path

_data = json.loads((Path(__file__).parent / "data" / "schools.json").read_text("utf-8"))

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
]


def find(region: str, search: str, kind: str | None) -> list[dict]:
    words = search.casefold().split()
    return [
        school
        for school in _all
        if (not region or school["region"] == region)
        and (not kind or school["type"] == kind)
        and all(word in f"{school['name']} {school['address']}".casefold() for word in words)
    ]
