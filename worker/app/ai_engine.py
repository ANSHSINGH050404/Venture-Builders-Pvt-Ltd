from functools import lru_cache
from typing import Any

from app.config import get_settings
from app.logger import logger


class AIEngine:
    """Lazy-loaded HuggingFace pipelines and keyword extraction."""

    def __init__(self) -> None:
        self._summarizer = None
        self._sentiment = None
        self._keyword_model = None
        self._yake = None

    def _load_summarizer(self):
        if self._summarizer is None:
            from transformers import pipeline

            settings = get_settings()
            logger.info("Loading summarization model: %s", settings.model_name)
            self._summarizer = pipeline(
                "summarization",
                model=settings.model_name,
                device=-1,
            )
            logger.info("Summarization model ready")
        return self._summarizer

    def _load_sentiment(self):
        if self._sentiment is None:
            from transformers import pipeline

            settings = get_settings()
            logger.info("Loading sentiment model: %s", settings.sentiment_model_name)
            self._sentiment = pipeline(
                "sentiment-analysis",
                model=settings.sentiment_model_name,
                device=-1,
            )
            logger.info("Sentiment model ready")
        return self._sentiment

    def _load_keybert(self):
        if self._keyword_model is None:
            try:
                from keybert import KeyBERT

                logger.info("Loading KeyBERT model")
                self._keyword_model = KeyBERT()
                logger.info("KeyBERT ready")
            except Exception as exc:
                logger.warning("KeyBERT unavailable, will fall back to YAKE: %s", exc)
                self._keyword_model = False
        return self._keyword_model if self._keyword_model is not False else None

    def _load_yake(self):
        if self._yake is None:
            import yake

            logger.info("Loading YAKE keyword extractor")
            self._yake = yake.KeywordExtractor(lan="en", n=2, top=get_settings().keyword_top_n)
            logger.info("YAKE ready")
        return self._yake

    def summarize(self, text: str) -> dict[str, Any]:
        summarizer = self._load_summarizer()
        # DistilBART works best with bounded input length
        truncated = text[:4000]
        max_length = min(150, max(30, len(truncated.split()) // 2))
        min_length = min(30, max_length // 2)
        outputs = summarizer(
            truncated,
            max_length=max_length,
            min_length=min_length,
            do_sample=False,
            truncation=True,
        )
        summary = outputs[0]["summary_text"] if outputs else ""
        return {"summary": summary}

    def sentiment(self, text: str) -> dict[str, Any]:
        analyzer = self._load_sentiment()
        truncated = text[:512]
        outputs = analyzer(truncated, truncation=True)
        item = outputs[0] if outputs else {"label": "UNKNOWN", "score": 0.0}
        return {
            "label": item.get("label"),
            "score": float(item.get("score", 0.0)),
            "sentiment": item.get("label"),
        }

    def keywords(self, text: str) -> dict[str, Any]:
        settings = get_settings()
        truncated = text[:10000]
        keywords: list[str] = []

        keybert = self._load_keybert()
        if keybert is not None:
            try:
                pairs = keybert.extract_keywords(
                    truncated,
                    keyphrase_ngram_range=(1, 2),
                    stop_words="english",
                    top_n=settings.keyword_top_n,
                )
                keywords = [kw for kw, _score in pairs]
            except Exception as exc:
                logger.warning("KeyBERT extraction failed, falling back to YAKE: %s", exc)

        if not keywords:
            extractor = self._load_yake()
            pairs = extractor.extract_keywords(truncated)
            # YAKE returns lower score = better
            pairs_sorted = sorted(pairs, key=lambda x: x[1])[: settings.keyword_top_n]
            keywords = [kw for kw, _score in pairs_sorted]

        # Deduplicate while preserving order
        seen: set[str] = set()
        unique: list[str] = []
        for kw in keywords:
            normalized = kw.strip()
            key = normalized.lower()
            if normalized and key not in seen:
                seen.add(key)
                unique.append(normalized)

        return {"keywords": unique}


@lru_cache
def get_ai_engine() -> AIEngine:
    return AIEngine()
