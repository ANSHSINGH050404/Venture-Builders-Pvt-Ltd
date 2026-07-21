from fastapi import FastAPI
from fastapi.responses import JSONResponse

from app.db import task_repository
from app.events import event_publisher

health_app = FastAPI(title="AI Worker Health", docs_url=None, redoc_url=None)


@health_app.get("/health")
async def health() -> JSONResponse:
    mongo_ok = task_repository.is_healthy()
    redis_ok = event_publisher.is_healthy()
    healthy = mongo_ok and redis_ok
    body = {
        "success": healthy,
        "message": "healthy" if healthy else "unhealthy",
        "data": {
            "status": "healthy" if healthy else "unhealthy",
            "checks": {
                "mongodb": "up" if mongo_ok else "down",
                "redis": "up" if redis_ok else "down",
            },
        },
    }
    return JSONResponse(status_code=200 if healthy else 503, content=body)


@health_app.get("/health/live")
async def live() -> dict:
    return {"success": True, "message": "alive", "data": {"status": "alive"}}


@health_app.get("/health/ready")
async def ready() -> JSONResponse:
    mongo_ok = task_repository.is_healthy()
    redis_ok = event_publisher.is_healthy()
    ready_ok = mongo_ok and redis_ok
    body = {
        "success": ready_ok,
        "message": "ready" if ready_ok else "not_ready",
        "data": {
            "status": "ready" if ready_ok else "not_ready",
            "mongo": mongo_ok,
            "redis": redis_ok,
        },
    }
    return JSONResponse(status_code=200 if ready_ok else 503, content=body)
