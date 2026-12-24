from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.db import Db
from app.models import Category
from app.schemas import CategoryOut

router = APIRouter(tags=["catalog"])


@router.get("/categories")
def list_categories(db: Db) -> list[CategoryOut]:
    categories = db.scalars(
        select(Category).options(selectinload(Category.courses)).order_by(Category.position)
    )
    return [CategoryOut.model_validate(c) for c in categories]
