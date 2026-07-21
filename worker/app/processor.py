from typing import Any

from app.ai_engine import get_ai_engine
from app.db import task_repository
from app.events import event_publisher
from app.logger import logger


SUPPORTED_OPERATIONS = {"summarize", "sentiment", "keywords"}


async def process_task_job(job: Any, token: str | None = None) -> dict[str, Any]:
    """BullMQ job processor."""
    data = job.data if hasattr(job, "data") else job
    task_id = data.get("taskId")
    user_id = data.get("userId")
    input_text = data.get("inputText", "")
    operation = data.get("operation")

    logger.info(
        "Processing job taskId=%s userId=%s operation=%s",
        task_id,
        user_id,
        operation,
    )

    if not task_id or not user_id or not operation:
        raise ValueError("Invalid job payload: taskId, userId, and operation are required")

    if operation not in SUPPORTED_OPERATIONS:
        raise ValueError(f"Unsupported operation: {operation}")

    if not input_text or len(input_text.strip()) < 10:
        raise ValueError("inputText must be at least 10 characters")

    try:
        task_repository.mark_processing(task_id)
        event_publisher.publish_task_event(
            event_type="task:started",
            task_id=task_id,
            user_id=user_id,
            status="PROCESSING",
        )

        engine = get_ai_engine()
        task_repository.append_log(
            task_id,
            f"[{_now()}] Running AI operation: {operation}",
        )

        if operation == "summarize":
            result = engine.summarize(input_text)
        elif operation == "sentiment":
            result = engine.sentiment(input_text)
        else:
            result = engine.keywords(input_text)

        task_repository.mark_completed(task_id, result)
        event_publisher.publish_task_event(
            event_type="task:completed",
            task_id=task_id,
            user_id=user_id,
            status="COMPLETED",
            result=result,
        )

        logger.info("Completed task %s operation=%s", task_id, operation)
        return {"taskId": task_id, "status": "COMPLETED", "result": result}

    except Exception as exc:
        error_message = str(exc)
        logger.exception("Failed task %s: %s", task_id, error_message)
        try:
            task_repository.mark_failed(task_id, error_message)
            event_publisher.publish_task_event(
                event_type="task:failed",
                task_id=task_id,
                user_id=user_id,
                status="FAILED",
                error=error_message,
            )
        except Exception as publish_exc:
            logger.error("Failed to record failure for task %s: %s", task_id, publish_exc)
        raise


def _now() -> str:
    from datetime import datetime, timezone

    return datetime.now(timezone.utc).isoformat()
