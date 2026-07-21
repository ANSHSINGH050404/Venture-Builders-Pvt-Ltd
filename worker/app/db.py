from datetime import datetime, timezone
from typing import Any

from pymongo import MongoClient
from pymongo.collection import Collection
from pymongo.database import Database
from bson import ObjectId

from app.config import get_settings
from app.logger import logger


class TaskRepository:
    def __init__(self) -> None:
        self._client: MongoClient | None = None
        self._db: Database | None = None

    def connect(self) -> None:
        settings = get_settings()
        self._client = MongoClient(settings.mongo_uri, serverSelectionTimeoutMS=5000)
        # Trigger server selection
        self._client.admin.command("ping")
        self._db = self._client.get_default_database()
        if self._db is None:
            # Fallback if URI has no DB name
            self._db = self._client["ai_task_platform"]
        logger.info("MongoDB connected for worker")

    def close(self) -> None:
        if self._client is not None:
            self._client.close()
            self._client = None
            self._db = None
            logger.info("MongoDB connection closed")

    @property
    def tasks(self) -> Collection:
        if self._db is None:
            raise RuntimeError("Database not connected")
        return self._db["tasks"]

    def is_healthy(self) -> bool:
        try:
            if self._client is None:
                return False
            self._client.admin.command("ping")
            return True
        except Exception:
            return False

    def append_log(self, task_id: str, message: str) -> None:
        self.tasks.update_one(
            {"_id": ObjectId(task_id)},
            {"$push": {"logs": message}, "$set": {"updatedAt": datetime.now(timezone.utc)}},
        )

    def mark_processing(self, task_id: str) -> None:
        now = datetime.now(timezone.utc)
        log = f"[{now.isoformat()}] Worker started processing"
        self.tasks.update_one(
            {"_id": ObjectId(task_id)},
            {
                "$set": {
                    "status": "PROCESSING",
                    "error": None,
                    "updatedAt": now,
                },
                "$push": {"logs": log},
                "$inc": {"attempts": 1},
            },
        )

    def mark_completed(self, task_id: str, result: Any) -> None:
        now = datetime.now(timezone.utc)
        log = f"[{now.isoformat()}] Task completed successfully"
        self.tasks.update_one(
            {"_id": ObjectId(task_id)},
            {
                "$set": {
                    "status": "COMPLETED",
                    "result": result,
                    "error": None,
                    "updatedAt": now,
                },
                "$push": {"logs": log},
            },
        )

    def mark_failed(self, task_id: str, error: str) -> None:
        now = datetime.now(timezone.utc)
        log = f"[{now.isoformat()}] Task failed: {error}"
        self.tasks.update_one(
            {"_id": ObjectId(task_id)},
            {
                "$set": {
                    "status": "FAILED",
                    "error": error,
                    "updatedAt": now,
                },
                "$push": {"logs": log},
            },
        )


task_repository = TaskRepository()
