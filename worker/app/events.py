import json
from datetime import datetime, timezone
from typing import Any

import redis

from app.config import get_settings
from app.logger import logger


class EventPublisher:
    def __init__(self) -> None:
        self._client: redis.Redis | None = None

    def connect(self) -> None:
        settings = get_settings()
        self._client = redis.Redis(
            host=settings.redis_host,
            port=settings.redis_port,
            password=settings.redis_password or None,
            decode_responses=True,
        )
        self._client.ping()
        logger.info("Redis event publisher connected")

    def close(self) -> None:
        if self._client is not None:
            self._client.close()
            self._client = None
            logger.info("Redis event publisher closed")

    def is_healthy(self) -> bool:
        try:
            if self._client is None:
                return False
            return self._client.ping() is True
        except Exception:
            return False

    def publish_task_event(
        self,
        event_type: str,
        task_id: str,
        user_id: str,
        status: str,
        result: Any = None,
        error: str | None = None,
    ) -> None:
        if self._client is None:
            raise RuntimeError("Event publisher not connected")

        settings = get_settings()
        payload = {
            "type": event_type,
            "taskId": task_id,
            "userId": user_id,
            "status": status,
            "result": result,
            "error": error,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        self._client.publish(settings.task_events_channel, json.dumps(payload, default=str))
        logger.info("Published event %s for task %s", event_type, task_id)


event_publisher = EventPublisher()
