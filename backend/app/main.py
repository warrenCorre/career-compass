from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.config import settings
from app.db import Db
from app.routers import admin, assessment, auth, catalog, me, staff

docs = settings.environment == "development"
app = FastAPI(
    title="CareerCompass API",
    docs_url="/docs" if docs else None,
    redoc_url=None,
    openapi_url="/openapi.json" if docs else None,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api = APIRouter(prefix="/api")
for router in (
    auth.router,
    me.router,
    catalog.router,
    assessment.router,
    admin.public_router,
    admin.router,
    staff.public_router,
    staff.router,
):
    api.include_router(router)
app.include_router(api)


@app.get("/health")
def health(db: Db) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ok"}
