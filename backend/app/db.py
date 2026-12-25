import asyncio
from collections.abc import AsyncIterator, Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.config import settings

CONNECTIONS = 15

engine = create_engine(
    settings.sqlalchemy_url,
    pool_size=CONNECTIONS,
    max_overflow=0,
    pool_pre_ping=True,
    pool_timeout=10,
    hide_parameters=True,  # keeps student data out of error logs
    # prepare_threshold=None: Supabase's transaction pooler doesn't support prepared statements.
    connect_args={"prepare_threshold": None, "connect_timeout": 5},
)
SessionLocal = sessionmaker(engine, expire_on_commit=False)


_free_connections = asyncio.Semaphore(CONNECTIONS)


async def wait_for_connection() -> AsyncIterator[None]:
    """Queue here, where waiting doesn't use up a thread.

    Requests with a connection need a thread to finish. If the threads were all taken by requests
    waiting for a connection, a busy server would stand still.
    """
    async with _free_connections:
        yield


def get_db(
    _: Annotated[None, Depends(wait_for_connection, scope="function")],
) -> Iterator[Session]:
    with SessionLocal() as db:
        yield db


# scope="function" gives the connection back before the reply and any email are sent.
Db = Annotated[Session, Depends(get_db, scope="function")]
