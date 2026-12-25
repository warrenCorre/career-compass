"""Rate limits kept in Postgres, so they survive restarts and work across servers."""

import hashlib
import random
from datetime import timedelta

from fastapi import HTTPException, status
from sqlalchemy import case, delete, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models import RateLimit, now


def _key(*parts: str) -> str:
    return hashlib.sha256("\0".join(parts).encode()).hexdigest()


def hit(db: Session, *parts: str, limit: int, per: timedelta) -> None:
    """Count one attempt and raise 429 once there are too many. Commits right away."""
    current = now()
    expired = RateLimit.resets_at <= current
    statement = (
        insert(RateLimit)
        .values(key=_key(*parts), count=1, resets_at=current + per)
        .on_conflict_do_update(
            index_elements=[RateLimit.key],
            set_={
                "count": case((expired, 1), else_=RateLimit.count + 1),
                "resets_at": case((expired, current + per), else_=RateLimit.resets_at),
            },
        )
        .returning(RateLimit.count, RateLimit.resets_at)
    )
    count, resets_at = db.execute(statement).one()
    db.commit()

    if random.random() < 0.01:
        db.execute(delete(RateLimit).where(expired))
        db.commit()

    if count > limit:
        seconds = max(1, int((resets_at - current).total_seconds()))
        minutes = seconds // 60 + 1
        wait = "a minute" if minutes == 1 else f"{minutes} minutes"
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            f"Too many tries. Try again in {wait}.",
            headers={"Retry-After": str(seconds)},
        )


def clear(db: Session, *parts: str) -> None:
    db.execute(delete(RateLimit).where(RateLimit.key == _key(*parts)))


def forgive(db: Session, *parts: str) -> None:
    """Take one attempt back, for limits that only count what went wrong."""
    db.execute(
        update(RateLimit)
        .where(RateLimit.key == _key(*parts), RateLimit.count > 0)
        .values(count=RateLimit.count - 1)
    )
