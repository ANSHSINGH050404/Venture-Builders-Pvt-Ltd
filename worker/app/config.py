from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    redis_host: str = "localhost"
    redis_port: int = 6379
    redis_password: str = ""
    mongo_uri: str = "mongodb://localhost:27017/ai_task_platform"
    task_queue_name: str = "ai-tasks"
    model_name: str = "sshleifer/distilbart-cnn-12-6"
    sentiment_model_name: str = "distilbert-base-uncased-finetuned-sst-2-english"
    health_port: int = 8000
    log_level: str = "INFO"
    task_events_channel: str = "task:events"
    max_input_chars: int = 50000
    keyword_top_n: int = 10


@lru_cache
def get_settings() -> Settings:
    return Settings()
