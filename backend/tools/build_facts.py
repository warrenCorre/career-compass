"""Builds app/data/facts.json: real job and pay data for every course.

Run from backend/ when a source has a new version: python tools/build_facts.py
Which jobs and which industry belong to a course is set by hand in app/data/course_jobs.json.
"""

import csv
import io
import json
import zipfile
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "backend" / "app" / "data"
ONET_VERSION = "31.1"
ONET_FILE = f"db_{ONET_VERSION.replace('.', '_')}_text"
ONET_URL = f"https://www.onetcenter.org/dl_files/database/{ONET_FILE}.zip"
PSA_URL = "https://openstat.psa.gov.ph/PXWeb/api/v1/en/DB/1B/OWS/O10/"
PSA_YEAR = 2024
TASKS, SKILLS = 6, 5


def read_onet() -> dict[str, list[dict]]:
    saved = ROOT / ".local" / "onet" / f"{ONET_FILE}.zip"
    if not saved.exists():
        saved.parent.mkdir(parents=True, exist_ok=True)
        saved.write_bytes(httpx.get(ONET_URL, timeout=60).raise_for_status().content)
    tables = {}
    with zipfile.ZipFile(saved) as archive:
        for name in ("Occupation Data", "Task Statements", "Task Ratings", "Essential Skills"):
            with archive.open(f"{ONET_FILE}/{name}.txt") as file:
                rows = csv.DictReader(
                    io.TextIOWrapper(file, "utf-8"), delimiter="\t", quoting=csv.QUOTE_NONE
                )
                tables[name] = list(rows)
    return tables


def read_psa(table: str) -> dict[str, int]:
    """Average monthly pay, basic pay plus allowances, by the first column of the table."""
    variables = httpx.get(PSA_URL + table, timeout=30).raise_for_status().json()["variables"]
    query = [
        {"code": v["code"], "selection": {"filter": "item", "values": v["values"]}}
        for v in variables
    ]
    response = httpx.post(
        PSA_URL + table, json={"query": query, "response": {"format": "csv"}}, timeout=30
    ).raise_for_status()
    rows = csv.DictReader(io.StringIO(response.content.decode("utf-8-sig")))
    first = variables[0]["text"]
    return {row[first].strip("."): int(row[f"{PSA_YEAR} Wage Rate"]) for row in rows}


def main() -> None:
    courses = json.loads((DATA / "course_jobs.json").read_text("utf-8"))
    onet = read_onet()
    wanted = {job["code"] for course in courses.values() for job in course["jobs"]}

    # How important each task and skill is in the job, from 1 to 5.
    importance = {
        (r["O*NET-SOC Code"], r["Task ID"]): float(r["Data Value"])
        for r in onet["Task Ratings"]
        if r["Scale ID"] == "IM" and r["O*NET-SOC Code"] in wanted
    }
    tasks: dict[str, list] = {code: [] for code in wanted}
    for r in onet["Task Statements"]:
        code = r["O*NET-SOC Code"]
        if code in wanted:
            tasks[code].append((importance.get((code, r["Task ID"]), 0), r["Task"]))
    skills: dict[str, list] = {code: [] for code in wanted}
    for r in onet["Essential Skills"]:
        if r["O*NET-SOC Code"] in wanted and r["Scale ID"] == "IM":
            skills[r["O*NET-SOC Code"]].append((float(r["Data Value"]), r["Element Name"]))

    def top(pairs: list, count: int) -> list[str]:
        return [text for _, text in sorted(pairs, key=lambda pair: -pair[0])[:count]]

    jobs = {
        r["O*NET-SOC Code"]: {
            "title": r["Title"].split(", Except ")[0],
            "description": r["Description"],
            "tasks": top(tasks[r["O*NET-SOC Code"]], TASKS),
            "skills": top(skills[r["O*NET-SOC Code"]], SKILLS),
        }
        for r in onet["Occupation Data"]
        if r["O*NET-SOC Code"] in wanted
    }
    missing = wanted - jobs.keys()
    no_tasks = [code for code, job in jobs.items() if not job["tasks"]]
    assert not missing and not no_tasks, (missing, no_tasks)

    industries = read_psa("0011B3E2001.px")
    regions = read_psa("0021B3E2002.px")
    everyone = industries.pop("ALL INDUSTRIES")
    regions.pop("PHILIPPINES")
    for code, course in courses.items():
        assert course["industry"] in industries or not course["industry"], (code, course)

    facts = {
        "sources": {
            "jobs": {
                "name": f"O*NET {ONET_VERSION} Database",
                "publisher": "U.S. Department of Labor, Employment and Training Administration",
                "url": "https://www.onetcenter.org/database.html",
                "license": "CC BY 4.0",
            },
            "pay": {
                "name": f"Occupational Wages Survey, August {PSA_YEAR}",
                "publisher": "Philippine Statistics Authority",
                "url": "https://openstat.psa.gov.ph/",
            },
        },
        "pay": {"year": PSA_YEAR, "all": everyone, "industries": industries, "regions": regions},
        "jobs": dict(sorted(jobs.items())),
    }
    (DATA / "facts.json").write_text(
        json.dumps(facts, indent=1, ensure_ascii=False) + "\n", "utf-8", newline="\n"
    )
    print(f"{len(jobs)} jobs, {len(industries)} industries and {len(regions)} regions saved.")


if __name__ == "__main__":
    main()
