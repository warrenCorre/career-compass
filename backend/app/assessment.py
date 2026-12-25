"""The assessment: which questions to ask, and how the answers rank courses.

Part one asks about every field and finds the student's top two. When fields tie for a
place, the student chooses between them. Part two asks about the skills in those two fields,
once for "I'd enjoy this" and once for "I'm good at this".

Each course names the three skills that matter most in it. They count 3, 2 and 1. Because
every course has the same total and a different set, each one can come out on top.
Everything is counted in whole numbers, so the same answers always give the same ranking.
"""

import json
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path

_content = json.loads((Path(__file__).parent / "data" / "assessment.json").read_text("utf-8"))

VERSION: int = _content["version"]
FIELDS: dict[str, dict] = {field["key"]: field for field in _content["fields"]}
TOP_FIELDS = 2
TOP_COURSES = 5
SKILL_WEIGHTS = (3, 2, 1)

Answers = Mapping[str, int]


@dataclass(frozen=True)
class Question:
    id: str
    text: str


@dataclass(frozen=True)
class Reason:
    kind: str  # "strength", "enjoy", "able" or "watch"
    text: str


@dataclass(frozen=True)
class Skill:
    kind: str  # "strength", "enjoy" or "able"
    label: str


@dataclass(frozen=True)
class Match:
    course_code: str
    field: str
    score: int  # 0 to 100
    level: str  # "strong", "good" or "possible"
    reasons: list[Reason]


def first_questions() -> list[Question]:
    # Fields take turns, so that two questions about the same one are never next to each other.
    return [
        Question(f"{key}.{i}", field["interest"][i - 1])
        for i in (1, 2)
        for key, field in FIELDS.items()
    ]


def skill_questions(field_keys: list[str]) -> list[Question]:
    return [
        Question(f"{key}.{trait['key']}.{side}", trait[side])
        for side in ("like", "can")
        for key in field_keys
        for trait in FIELDS[key]["traits"]
    ]


def _interest(answers: Answers, field_key: str) -> int:
    return answers[f"{field_key}.1"] + answers[f"{field_key}.2"]


def leading_fields(answers: Answers) -> tuple[list[str], list[str]]:
    """The fields that are surely in the top two, and the ones that tie for what's left."""
    cutoff = sorted((_interest(answers, key) for key in FIELDS), reverse=True)[TOP_FIELDS - 1]
    sure = [key for key in FIELDS if _interest(answers, key) > cutoff]
    tied = [key for key in FIELDS if _interest(answers, key) == cutoff]
    if len(sure) + len(tied) == TOP_FIELDS:
        return sure + tied, []
    return sure, tied


def chosen_fields(answers: Answers, picks: list[str]) -> list[str] | None:
    """The two fields to ask about, or None while the student still has to choose."""
    sure, tied = leading_fields(answers)
    if not tied:
        return sure
    picked = [key for key in tied if key in picks]
    return sure + picked if len(sure) + len(picked) == TOP_FIELDS else None


def _kind(like: int, can: int) -> str | None:
    if like >= 4:
        return "strength" if can >= 4 else "enjoy"
    if can >= 4:
        return "able"
    return "watch" if like + can <= 5 else None


REASONS = {
    "strength": "You'd enjoy {}, and you're good at it.",
    "enjoy": "You'd enjoy {}. College can build your skill in it.",
    "able": "You're already good at {}.",
    "watch": "It involves {}, which didn't sound much like you.",
}


def _reason(label: str, like: int, can: int) -> Reason | None:
    kind = _kind(like, can)
    return Reason(kind, REASONS[kind].format(label)) if kind else None


def skills(answers: Answers) -> list[Skill]:
    """The skills that stood out in a student's answers, clearest first.

    Older answers can be about skills that have since been removed. Those are left out.
    """
    found = []
    for key, field in FIELDS.items():
        for trait in field["traits"]:
            like = answers.get(f"{key}.{trait['key']}.like")
            can = answers.get(f"{key}.{trait['key']}.can")
            if like is None or can is None:
                continue
            kind = _kind(like, can)
            if kind and kind != "watch":
                found.append((-like - can, Skill(kind, trait["label"])))
    return [skill for _, skill in sorted(found, key=lambda item: item[0])]


def rank(answers: Answers, field_keys: list[str]) -> list[Match]:
    """Rank every course in the student's two fields, best first."""
    ranked = []
    for key in field_keys:
        field = FIELDS[key]
        labels = {trait["key"]: trait["label"] for trait in field["traits"]}
        for code, skills in field["courses"].items():
            pairs = [(answers[f"{key}.{s}.like"], answers[f"{key}.{s}.can"]) for s in skills]
            skill_points = sum(w * sum(p) for w, p in zip(SKILL_WEIGHTS, pairs, strict=True))
            # Skills run from 12 to 60 and interest from 2 to 10. This makes skills count for
            # 80% of the score and interest in the field for 20%.
            points = 2 * (skill_points - 12) + 3 * (_interest(answers, key) - 2)
            score = round(points * 100 / 120)
            level = "strong" if score >= 75 else "good" if score >= 55 else "possible"
            found = [_reason(labels[s], *p) for s, p in zip(skills, pairs, strict=True)]
            match = Match(code, field["category"], score, level, [r for r in found if r])
            ranked.append((-points, -sum(pairs[0]), match))
    ranked.sort(key=lambda item: item[:2])
    return [match for *_, match in ranked]


def is_close_call(ranking: list[Match]) -> bool:
    """True when the answers were so alike that the order says little."""
    return ranking[0].score - ranking[-1].score < 15
