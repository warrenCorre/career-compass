from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from sqlalchemy import select

from app.config import settings
from app.db import Db
from app.models import Course
from app.request_log import RequestLog
from app.routers import admin, assessment, auth, catalog, me, staff


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings.check()
    yield


docs = settings.environment == "development"
app = FastAPI(
    title="CareerCompass API",
    lifespan=lifespan,
    docs_url="/docs" if docs else None,
    redoc_url=None,
    openapi_url="/openapi.json" if docs else None,
)
app.add_middleware(RequestLog)
app.add_middleware(GZipMiddleware, minimum_size=1000)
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
    if not db.scalar(select(Course.id).limit(1)):
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "There are no courses yet.")
    return {"status": "ok"}
