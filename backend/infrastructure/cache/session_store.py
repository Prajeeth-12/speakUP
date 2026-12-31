"""Live interview session state & turn checkpoint store (Redis with local TTL fallback)."""

import json
import logging
import os
import time
from typing import Any

logger = logging.getLogger(__name__)


class SessionStateStore:
    """
    Stores live interview turns and state with TTL for fast WebSocket reconnect recovery.
    Uses Redis when REDIS_URL is configured; otherwise falls back to in-memory TTL dicts.
    """

    def __init__(self, ttl_seconds: int = 7200) -> None:
        self.ttl_seconds = ttl_seconds
        self._redis = None
        self._mem_turns: dict[str, tuple[float, list[dict[str, Any]]]] = {}
        self._mem_state: dict[str, tuple[float, dict[str, Any]]] = {}
        self._mem_cache: dict[str, tuple[float, Any]] = {}

        redis_url = os.getenv("REDIS_URL", "").strip()
        if redis_url:
            try:
                import redis.asyncio as aioredis
                self._redis = aioredis.from_url(redis_url, decode_responses=True)
                logger.info("SessionStateStore connected to Redis")
            except Exception as exc:
                logger.warning(f"Redis unavailable ({exc}); using in-memory session store")

    async def save_turn(self, session_id: str, turn: dict[str, Any]) -> None:
        if not session_id:
            return
        if self._redis is not None:
            try:
                key = f"session:{session_id}:turns"
                idx = int(turn.get("turn_index", 0))
                await self._redis.hset(key, str(idx), json.dumps(turn))
                await self._redis.expire(key, self.ttl_seconds)
                return
            except Exception as exc:
                logger.debug(f"Redis save_turn fallback: {exc}")

        now = time.time()
        # Evict expired in-memory turn lists to prevent unbounded RAM growth
        for sid in [k for k, (exp, _) in self._mem_turns.items() if now > exp]:
            self._mem_turns.pop(sid, None)
        _, turns = self._mem_turns.get(session_id, (now + self.ttl_seconds, []))
        idx = turn.get("turn_index")
        if not any(t.get("turn_index") == idx for t in turns):
            turns.append(turn)
            turns.sort(key=lambda t: int(t.get("turn_index", 0)))
        self._mem_turns[session_id] = (now + self.ttl_seconds, turns)

    async def get_turns_since(self, session_id: str, last_turn_index: int) -> list[dict[str, Any]]:
        if not session_id:
            return []
        if self._redis is not None:
            try:
                raw = await self._redis.hgetall(f"session:{session_id}:turns")
                turns = [json.loads(v) for v in raw.values()]
                turns.sort(key=lambda t: int(t.get("turn_index", 0)))
                return [t for t in turns if int(t.get("turn_index", -1)) > last_turn_index]
            except Exception as exc:
                logger.debug(f"Redis get_turns_since fallback: {exc}")

        entry = self._mem_turns.get(session_id)
        if not entry:
            return []
        expires_at, turns = entry
        if time.time() > expires_at:
            self._mem_turns.pop(session_id, None)
            return []
        return [t for t in turns if int(t.get("turn_index", -1)) > last_turn_index]

    async def save_state(self, session_id: str, state: dict[str, Any]) -> None:
        if not session_id:
            return
        if self._redis is not None:
            try:
                await self._redis.set(f"session:{session_id}:state", json.dumps(state), ex=self.ttl_seconds)
                return
            except Exception as exc:
                logger.debug(f"Redis save_state fallback: {exc}")
        self._mem_state[session_id] = (time.time() + self.ttl_seconds, state)

    async def get_state(self, session_id: str) -> dict[str, Any] | None:
        if not session_id:
            return None
        if self._redis is not None:
            try:
                val = await self._redis.get(f"session:{session_id}:state")
                return json.loads(val) if val else None
            except Exception as exc:
                logger.debug(f"Redis get_state fallback: {exc}")
        entry = self._mem_state.get(session_id)
        if not entry:
            return None
        expires_at, state = entry
        if time.time() > expires_at:
            self._mem_state.pop(session_id, None)
            return None
        return state

    # Simple analytics cache methods (IAnalyticsCache)
    async def get(self, key: str) -> Any | None:
        if self._redis is not None:
            try:
                val = await self._redis.get(key)
                return json.loads(val) if val else None
            except Exception:
                pass
        entry = self._mem_cache.get(key)
        if not entry:
            return None
        expires_at, value = entry
        if time.time() > expires_at:
            self._mem_cache.pop(key, None)
            return None
        return value

    async def set(self, key: str, value: Any, ttl_seconds: int = 60) -> None:
        if self._redis is not None:
            try:
                await self._redis.set(key, json.dumps(value, default=str), ex=ttl_seconds)
                return
            except Exception:
                pass
        self._mem_cache[key] = (time.time() + ttl_seconds, value)

    async def invalidate_prefix(self, prefix: str) -> None:
        if self._redis is not None:
            try:
                keys = await self._redis.keys(f"{prefix}*")
                if keys:
                    await self._redis.delete(*keys)
            except Exception:
                pass
        for k in [k for k in self._mem_cache if k.startswith(prefix)]:
            self._mem_cache.pop(k, None)


    def get_stats(self) -> dict[str, Any]:
        return {
            "backend": "redis" if self._redis is not None else "memory",
            "active_sessions": len(self._mem_turns),
            "ttl_seconds": self.ttl_seconds,
        }


_store: SessionStateStore | None = None


def get_session_store() -> SessionStateStore:
    global _store
    if _store is None:
        _store = SessionStateStore()
    return _store
