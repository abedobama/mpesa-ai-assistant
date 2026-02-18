"""Embedding service for generating vector embeddings from transactions."""

from __future__ import annotations

import logging
from typing import Optional

from ..config import settings

logger = logging.getLogger(__name__)


class EmbeddingService:
    """Service for creating embeddings from transaction data."""

    def __init__(self):
        """Initialize the embedding service."""
        self._embeddings = None

    def get_embeddings(self):
        """
        Get or create the embeddings model.

        Returns:
            LangChain embeddings instance
        """
        if self._embeddings is None:
            api_key = settings.openai_api_key
            if api_key and api_key.startswith("sk-"):
                try:
                    from langchain_openai import OpenAIEmbeddings
                    self._embeddings = OpenAIEmbeddings(
                        openai_api_key=api_key,
                        model="text-embedding-ada-002"
                    )
                    logger.info("Using OpenAI embeddings")
                except Exception as e:
                    logger.warning(f"Failed to init OpenAI embeddings: {e}")
                    self._embeddings = self._get_fallback_embeddings()
            else:
                logger.info("No valid OpenAI API key, using fallback embeddings")
                self._embeddings = self._get_fallback_embeddings()

        return self._embeddings

    def _get_fallback_embeddings(self):
        """
        Get a simple fallback embedding using a deterministic hash-based approach.

        Returns:
            A simple embeddings instance
        """
        from langchain.embeddings.base import Embeddings
        import hashlib
        import numpy as np

        class SimpleHashEmbeddings(Embeddings):
            """Simple hash-based embeddings for when OpenAI is unavailable."""

            def __init__(self, dim: int = 384):
                self.dim = dim

            def embed_documents(self, texts: list[str]) -> list[list[float]]:
                return [self._hash_embed(text) for text in texts]

            def embed_query(self, text: str) -> list[float]:
                return self._hash_embed(text)

            def _hash_embed(self, text: str) -> list[float]:
                """Create a deterministic embedding from text using hashing."""
                words = text.lower().split()
                embedding = np.zeros(self.dim)

                for i, word in enumerate(words):
                    h = hashlib.md5(word.encode()).hexdigest()
                    for j in range(0, min(len(h), self.dim), 2):
                        idx = (int(h[j:j+2], 16) + i) % self.dim
                        embedding[idx] += 1.0 / (1.0 + i * 0.1)

                norm = np.linalg.norm(embedding)
                if norm > 0:
                    embedding = embedding / norm

                return embedding.tolist()

        return SimpleHashEmbeddings()

    def update_api_key(self, api_key: str) -> None:
        """
        Update the OpenAI API key and reinitialize embeddings.

        Args:
            api_key: New OpenAI API key
        """
        settings.openai_api_key = api_key
        self._embeddings = None  # Force re-initialization
        logger.info("API key updated, embeddings will be reinitialized")