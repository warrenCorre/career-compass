"""One log line per request, and headers that every response gets."""

import logging
import time
import traceback
import uuid
from urllib.parse import quote

from fastapi.responses import JSONResponse
from starlette.datastructures import MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

logger = logging.getLogger("uvicorn.error")
# Its lines have what students and admins search for in them.
logging.getLogger("uvicorn.access").disabled = True


class RequestLog:
    """Logs who asked for what, but never the query, names, emails or anything they typed."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request_id = uuid.uuid4().hex
        state = scope.setdefault("state", {})
        started = ended = time.perf_counter()
        status = 0

        async def send_and_note(message: Message) -> None:
            nonlocal status, ended
            if message["type"] == "http.response.start":
                status = message["status"]
                headers = MutableHeaders(scope=message)
                headers["X-Request-ID"] = request_id
                headers.setdefault("Cache-Control", "no-store")
            await send(message)
            ended = time.perf_counter()

        try:
            await self.app(scope, receive, send_and_note)
        except Exception as error:
            # The error's own message can hold student data, so only its type and place are logged.
            place = "".join(traceback.format_tb(error.__traceback__))
            logger.error("%s %s\n%s", request_id, type(error).__qualname__, place)
            if not status:
                answer = JSONResponse({"detail": "Something went wrong. Try again."}, 500)
                await answer(scope, receive, send_and_note)
        finally:
            logger.info(
                "%s %s %s %s %.0fms user=%s",
                request_id,
                scope["method"],
                quote(scope["path"]),
                status,
                (ended - started) * 1000,
                state.get("user_id", "-"),
            )
