"""Lightweight async evaluation job queue (Redis Streams when configured, asyncio.Queue fallback)."""

import asyncio
import json
import logging
import os
import uuid
from collections.abc import Awaitable, Callable
from typing import Any

logger = logging.getLogger(__name__)


class EvalJobQueue:
    """Queues post-interview evaluation jobs so live voice sockets never block on grading."""

    def __init__(self) -> None:
        self._queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue()
        self._redis = None
        self.stream_name = "interview_eval_jobs"
        self.enqueued_count = 0
        self.processed_count = 0

        redis_url = os.getenv("REDIS_URL", "").strip()
        if redis_url:
            try:
                import redis.asyncio as aioredis
                self._redis = aioredis.from_url(redis_url, decode_responses=True)
            except Exception as exc:
                logger.warning(f"Redis queue unavailable ({exc}); using in-process queue")

    async def enqueue_evaluation(self, session_id: str, payload: dict[str, Any]) -> str:
        job_id = str(uuid.uuid4())
        job = {"job_id": job_id, "session_id": session_id, "payload": payload}
        self.enqueued_count += 1

        if self._redis is not None:
            try:
                await self._redis.xadd(self.stream_name, {"data": json.dumps(job)})
                return job_id
            except Exception as exc:
                logger.debug(f"Redis xadd fallback: {exc}")

        await self._queue.put(job)
        return job_id

    async def process_one(self, handler: Callable[[dict[str, Any]], Awaitable[None]], max_retries: int = 2) -> bool:
        """Process a single queued job with simple retry handling (useful for worker loops & tests)."""
        if self._queue.empty():
            return False
        job = await self._queue.get()
        last_err: Exception | None = None
        for _ in range(max_retries + 1):
            try:
                await handler(job)
                self.processed_count += 1
                self._queue.task_done()
                return True
            except Exception as exc:
                last_err = exc
        logger.error(f"Evaluation job {job.get('job_id')} failed after retries: {last_err}")
        self._queue.task_done()
        return False


_eval_queue: EvalJobQueue | None = None


def get_eval_queue() -> EvalJobQueue:
    global _eval_queue
    if _eval_queue is None:
        _eval_queue = EvalJobQueue()
    return _eval_queue
