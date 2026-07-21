import asyncio
import signal
import sys

import uvicorn
from bullmq import Worker

from app.config import get_settings
from app.db import task_repository
from app.events import event_publisher
from app.health import health_app
from app.logger import logger
from app.processor import process_task_job


async def run() -> None:
    settings = get_settings()
    logger.info("Starting AI Task Worker...")

    task_repository.connect()
    event_publisher.connect()

    redis_opts: dict = {
        "host": settings.redis_host,
        "port": settings.redis_port,
    }
    if settings.redis_password:
        redis_opts["password"] = settings.redis_password

    worker = Worker(
        settings.task_queue_name,
        process_task_job,
        {
            "connection": redis_opts,
            "concurrency": 1,
            "lockDuration": 300000,
        },
    )

    config = uvicorn.Config(
        health_app,
        host="0.0.0.0",
        port=settings.health_port,
        log_level=settings.log_level.lower(),
        access_log=False,
    )
    server = uvicorn.Server(config)

    loop = asyncio.get_running_loop()
    stop_event = asyncio.Event()

    def _handle_signal(sig_name: str) -> None:
        logger.info("Received %s, shutting down...", sig_name)
        stop_event.set()

    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, _handle_signal, sig.name)
        except NotImplementedError:
            # Windows
            signal.signal(sig, lambda *_: _handle_signal(sig.name if hasattr(sig, "name") else str(sig)))

    health_task = asyncio.create_task(server.serve())
    logger.info(
        "Worker listening on queue=%s health_port=%s",
        settings.task_queue_name,
        settings.health_port,
    )

    await stop_event.wait()

    logger.info("Closing worker...")
    await worker.close()
    server.should_exit = True
    await health_task
    event_publisher.close()
    task_repository.close()
    logger.info("Worker shutdown complete")


def main() -> None:
    try:
        asyncio.run(run())
    except KeyboardInterrupt:
        logger.info("Interrupted")
        sys.exit(0)
    except Exception:
        logger.exception("Worker crashed")
        sys.exit(1)


if __name__ == "__main__":
    main()
