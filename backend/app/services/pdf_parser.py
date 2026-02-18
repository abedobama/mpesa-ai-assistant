"""PDF parsing service for extracting text from M-Pesa statement PDFs."""

from __future__ import annotations

import io
import logging
from typing import Optional

from PyPDF2 import PdfReader

from ..models.schemas import Transaction
from ..utils.mpesa_parser import MpesaParser

logger = logging.getLogger(__name__)


class PdfParserService:
    """Service for parsing M-Pesa statement PDF files."""

    def __init__(self):
        """Initialize the PDF parser service."""
        self.mpesa_parser = MpesaParser()

    def extract_text_from_pdf(self, file_content: bytes) -> str:
        """
        Extract text content from a PDF file.

        Args:
            file_content: Raw PDF file bytes

        Returns:
            Extracted text from all pages
        """
        try:
            reader = PdfReader(io.BytesIO(file_content))
            text_parts = []

            for page_num, page in enumerate(reader.pages):
                try:
                    page_text = page.extract_text()
                    if page_text:
                        text_parts.append(page_text)
                        logger.debug(
                            f"Extracted {len(page_text)} chars from page {page_num + 1}"
                        )
                except Exception as e:
                    logger.warning(
                        f"Failed to extract text from page {page_num + 1}: {e}"
                    )

            full_text = "\n".join(text_parts)
            logger.info(
                f"Total extracted text: {len(full_text)} characters "
                f"from {len(reader.pages)} pages"
            )
            return full_text

        except Exception as e:
            logger.error(f"Failed to read PDF: {e}")
            raise ValueError(f"Could not read PDF file: {str(e)}")

    def parse_transactions(
            self, file_content: bytes
    ) -> list[Transaction]:
        """
        Parse a PDF file and extract M-Pesa transactions.

        Args:
            file_content: Raw PDF file bytes

        Returns:
            List of Transaction objects
        """
        text = self.extract_text_from_pdf(file_content)

        if not text.strip():
            logger.warning("No text extracted from PDF")
            return []

        transactions = self.mpesa_parser.parse_text(text)
        logger.info(f"Parsed {len(transactions)} transactions from PDF")

        return transactions

    def parse_text_content(self, text: str) -> list[Transaction]:
        """
        Parse raw text content for M-Pesa transactions.

        Args:
            text: Raw text content

        Returns:
            List of Transaction objects
        """
        return self.mpesa_parser.parse_text(text)