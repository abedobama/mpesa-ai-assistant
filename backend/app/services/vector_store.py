"""Vector store service using ChromaDB for transaction storage and retrieval."""

from __future__ import annotations

import logging
import os
import shutil
from typing import Optional

import chromadb
from chromadb.config import Settings as ChromaSettings
from langchain_community.vectorstores import Chroma
from langchain.schema import Document

from ..config import settings
from ..models.schemas import Transaction
from ..utils.helpers import generate_transaction_text
from .embedding_service import EmbeddingService

logger = logging.getLogger(__name__)


class VectorStoreService:
    """Service for managing the ChromaDB vector store."""

    COLLECTION_NAME = "mpesa_transactions"

    def __init__(self, embedding_service: EmbeddingService):
        """
        Initialize the vector store service.

        Args:
            embedding_service: EmbeddingService instance for generating embeddings
        """
        self.embedding_service = embedding_service
        self._vectorstore: Optional[Chroma] = None
        self._client: Optional[chromadb.ClientAPI] = None
        self._initialize_client()

    def _initialize_client(self) -> None:
        """Initialize the ChromaDB client."""
        try:
            persist_dir = settings.chroma_persist_dir
            os.makedirs(persist_dir, exist_ok=True)

            self._client = chromadb.PersistentClient(
                path=persist_dir,
                settings=ChromaSettings(
                    anonymized_telemetry=False,
                    allow_reset=True,
                )
            )
            logger.info(f"ChromaDB client initialized at {persist_dir}")
        except Exception as e:
            logger.error(f"Failed to initialize ChromaDB: {e}")
            # Fall back to ephemeral client
            self._client = chromadb.EphemeralClient()
            logger.info("Using ephemeral ChromaDB client")

    def _get_or_create_vectorstore(self) -> Chroma:
        """Get or create the Chroma vector store."""
        if self._vectorstore is None:
            embeddings = self.embedding_service.get_embeddings()
            self._vectorstore = Chroma(
                client=self._client,
                collection_name=self.COLLECTION_NAME,
                embedding_function=embeddings,
            )
        return self._vectorstore

    def add_transactions(self, transactions: list[Transaction]) -> int:
        """
        Add transactions to the vector store.

        Args:
            transactions: List of Transaction objects

        Returns:
            Number of transactions added
        """
        if not transactions:
            return 0

        documents = []
        for tx in transactions:
            tx_dict = tx.model_dump()
            text = generate_transaction_text(tx_dict)

            metadata = {
                'transaction_id': tx.transaction_id,
                'date': tx.date,
                'transaction_type': tx.transaction_type.value if hasattr(tx.transaction_type, 'value') else str(tx.transaction_type),
                'recipient_sender': tx.recipient_sender,
                'phone_number': tx.phone_number,
                'amount': float(tx.amount),
                'balance': float(tx.balance),
                'category': tx.category,
            }

            documents.append(Document(
                page_content=text,
                metadata=metadata,
            ))

        try:
            vectorstore = self._get_or_create_vectorstore()
            vectorstore.add_documents(
                documents,
                ids=[tx.transaction_id for tx in transactions]
            )
            logger.info(f"Added {len(documents)} transactions to vector store")
            return len(documents)
        except Exception as e:
            logger.error(f"Failed to add transactions to vector store: {e}")
            # Try without IDs (in case of duplicates)
            try:
                vectorstore = self._get_or_create_vectorstore()
                vectorstore.add_documents(documents)
                logger.info(f"Added {len(documents)} transactions (without explicit IDs)")
                return len(documents)
            except Exception as e2:
                logger.error(f"Second attempt also failed: {e2}")
                return 0

    def similarity_search(self, query: str, k: int = 10) -> list[Document]:
        """
        Search for similar transactions based on a query.

        Args:
            query: Search query string
            k: Number of results to return

        Returns:
            List of matching Document objects
        """
        try:
            vectorstore = self._get_or_create_vectorstore()
            results = vectorstore.similarity_search(query, k=k)
            logger.debug(f"Found {len(results)} results for query: {query[:50]}...")
            return results
        except Exception as e:
            logger.error(f"Similarity search failed: {e}")
            return []

    def get_retriever(self, k: int = 10):
        """
        Get a retriever interface for the vector store.

        Args:
            k: Number of documents to retrieve

        Returns:
            LangChain retriever
        """
        vectorstore = self._get_or_create_vectorstore()
        return vectorstore.as_retriever(search_kwargs={"k": k})

    def clear(self) -> None:
        """Clear all data from the vector store."""
        try:
            if self._client:
                try:
                    self._client.delete_collection(self.COLLECTION_NAME)
                except Exception:
                    pass
            self._vectorstore = None

            # Also try to clear the persist directory
            persist_dir = settings.chroma_persist_dir
            if os.path.exists(persist_dir):
                shutil.rmtree(persist_dir)
                os.makedirs(persist_dir, exist_ok=True)

            self._initialize_client()
            logger.info("Vector store cleared")
        except Exception as e:
            logger.error(f"Failed to clear vector store: {e}")

    def get_collection_count(self) -> int:
        """
        Get the number of documents in the collection.

        Returns:
            Number of documents
        """
        try:
            if self._client:
                try:
                    collection = self._client.get_collection(self.COLLECTION_NAME)
                    return collection.count()
                except Exception:
                    return 0
            return 0
        except Exception:
            return 0

    @property
    def is_ready(self) -> bool:
        """Check if the vector store is ready."""
        return self._client is not None