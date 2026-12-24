from datetime import timedelta

from fastapi import APIRouter, HTTPException, status

from app import limits
from app.db import Db
from app.deps import CurrentUser
from app.schemas import DeleteAccountIn, ProfileIn, UserOut
from app.security import verify_password

router = APIRouter(prefix="/me", tags=["me"])


@router.get("")
def get_me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)


@router.patch("")
def update_me(data: ProfileIn, user: CurrentUser, db: Db) -> UserOut:
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(user, field, value)
    db.commit()
    return UserOut.model_validate(user)


@router.post("/delete", status_code=status.HTTP_204_NO_CONTENT)
def delete_me(data: DeleteAccountIn, user: CurrentUser, db: Db) -> None:
    limits.hit(db, "delete-account", str(user.id), limit=5, per=timedelta(minutes=15))
    if not verify_password(data.password, user.password_hash):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Wrong password.")
    db.delete(user)
    db.commit()
