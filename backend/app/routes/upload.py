"""Upload routes for handling M-Pesa PDF file uploads."""

from __future__ import annotations

import logging

from fastapi import APIRouter, File, HTTPException, UploadFile

from ..config import settings
from ..core.rag_pipeline import get_pipeline
from ..models.schemas import UploadResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["upload"])


@router.post("/upload", response_model=UploadResponse)
async def upload_mpesa_statement(file: UploadFile = File(...)) -> UploadResponse:
    """
    Upload an M-Pesa statement PDF file.

    Accepts PDF files up to 20MB. Parses the statement,
    extracts transactions, generates embeddings, and stores
    them in the vector database.

    Args:
        file: The uploaded PDF file

    Returns:
        UploadResponse with transaction count and stats
    """
    # Validate file type
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")

    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are accepted. Please upload an M-Pesa statement PDF."
        )

    # Validate content type
    if file.content_type and file.content_type != 'application/pdf':
        logger.warning(f"Unexpected content type: {file.content_type}")

    # Read file content
    try:
        content = await file.read()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not read file: {str(e)}")

    # Validate file size
    if len(content) > settings.max_file_size:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Maximum size is {settings.max_file_size // (1024*1024)}MB."
        )

    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    # Process the PDF
    pipeline = get_pipeline()
    count, message = pipeline.process_pdf(content, file.filename)

    if count == 0:
        return UploadResponse(
            success=False,
            message=message,
            transaction_count=0,
            filename=file.filename,
        )

    # Get stats
    stats = pipeline.analyzer.compute_stats()

    return UploadResponse(
        success=True,
        message=message,
        transaction_count=count,
        filename=file.filename,
        stats=stats,
    )


@router.post("/upload/sample", response_model=UploadResponse)
async def load_sample_data() -> UploadResponse:
    """
    Load sample/mock transaction data.

    This endpoint loads pre-configured sample M-Pesa transactions
    so the app can be demonstrated without a real PDF.

    Returns:
        UploadResponse with sample data stats
    """
    pipeline = get_pipeline()

    # Clear existing data first
    pipeline.clear_all_data()

    count = pipeline.load_sample_data()

    if count == 0:
        return UploadResponse(
            success=False,
            message="Failed to load sample data.",
            transaction_count=0,
        )

    stats = pipeline.analyzer.compute_stats()

    return UploadResponse(
        success=True,
        message=f"Loaded {count} sample M-Pesa transactions successfully!",
        transaction_count=count,
        filename="sample_transactions.json",
        stats=stats,
    )