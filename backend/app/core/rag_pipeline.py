"""RAG (Retrieval-Augmented Generation) pipeline for M-Pesa transaction analysis."""

from __future__ import annotations

import json
import logging
import os
from pathlib import Path

from ..config import settings
from ..models.schemas import Transaction, TransactionType
from ..services.chat_service import ChatService
from ..services.embedding_service import EmbeddingService
from ..services.llm_service import LLMService
from ..services.pdf_parser import PdfParserService
from ..services.transaction_analyzer import TransactionAnalyzer
from ..services.vector_store import VectorStoreService

logger = logging.getLogger(__name__)


class RAGPipeline:
    """
    Main RAG pipeline that orchestrates all services.

    This is the central coordinator that manages:
    - PDF parsing
    - Transaction analysis
    - Vector embedding and storage
    - LLM-powered chat
    """

    def __init__(self):
        """Initialize all services in the pipeline."""
        logger.info("Initializing RAG Pipeline...")

        self.pdf_parser = PdfParserService()
        self.analyzer = TransactionAnalyzer()
        self.embedding_service = EmbeddingService()
        self.vector_store = VectorStoreService(self.embedding_service)
        self.llm_service = LLMService()
        self.chat_service = ChatService(
            llm_service=self.llm_service,
            analyzer=self.analyzer,
            vector_store=self.vector_store,
        )

        logger.info("RAG Pipeline initialized successfully")

    def load_sample_data(self) -> int:
        """
        Load sample transaction data from the JSON file.

        Returns:
            Number of transactions loaded
        """
        sample_path = Path(__file__).parent.parent.parent / "data" / "sample_transactions.json"

        if not sample_path.exists():
            logger.warning(f"Sample data file not found: {sample_path}")
            return 0

        try:
            with open(sample_path, 'r') as f:
                data = json.load(f)

            transactions = []
            for item in data:
                tx_type = item.get('transaction_type', 'Unknown')
                try:
                    tx_type_enum = TransactionType(tx_type)
                except ValueError:
                    tx_type_enum = TransactionType.UNKNOWN

                transactions.append(Transaction(
                    transaction_id=item['transaction_id'],
                    date=item['date'],
                    transaction_type=tx_type_enum,
                    recipient_sender=item.get('recipient_sender', 'Unknown'),
                    phone_number=item.get('phone_number', ''),
                    amount=float(item.get('amount', 0)),
                    balance=float(item.get('balance', 0)),
                    description=item.get('description', ''),
                    category=item.get('category', 'Other'),
                ))

            self.analyzer.set_transactions(transactions)
            count = self.vector_store.add_transactions(transactions)

            logger.info(f"Loaded {len(transactions)} sample transactions")
            return len(transactions)

        except Exception as e:
            logger.error(f"Failed to load sample data: {e}")
            return 0

    def process_pdf(self, file_content: bytes, filename: str) -> tuple[int, str]:
        """
        Process an uploaded PDF file.

        Args:
            file_content: Raw PDF file bytes
            filename: Original filename

        Returns:
            Tuple of (transaction count, status message)
        """
        try:
            # Save the file
            save_path = os.path.join(settings.upload_dir, filename)
            with open(save_path, 'wb') as f:
                f.write(file_content)

            # Parse transactions
            transactions = self.pdf_parser.parse_transactions(file_content)

            if not transactions:
                return 0, "No M-Pesa transactions found in the PDF. Please check the file format."

            # Add to analyzer
            self.analyzer.add_transactions(transactions)

            # Add to vector store
            self.vector_store.add_transactions(transactions)

            msg = f"Successfully extracted {len(transactions)} transactions from {filename}"
            logger.info(msg)
            return len(transactions), msg

        except Exception as e:
            logger.error(f"PDF processing failed: {e}")
            return 0, f"Error processing PDF: {str(e)}"

    def clear_all_data(self) -> None:
        """Clear all transaction data and vector store."""
        self.analyzer.clear()
        self.vector_store.clear()
        self.chat_service.clear_history()
        logger.info("All data cleared")


# Global pipeline instance
_pipeline: RAGPipeline | None = None


def get_pipeline() -> RAGPipeline:
    """
    Get or create the global RAG pipeline instance.

    Returns:
        RAGPipeline singleton instance
    """
    global _pipeline
    if _pipeline is None:
        _pipeline = RAGPipeline()
    return _pipeline