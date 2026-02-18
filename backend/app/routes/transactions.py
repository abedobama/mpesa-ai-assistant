"""Transaction routes for querying and managing transaction data."""

from __future__ import annotations

import csv
import io
import logging
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from ..core.rag_pipeline import get_pipeline
from ..models.schemas import TransactionList, TransactionStats

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/transactions", tags=["transactions"])


@router.get("", response_model=TransactionList)
async def get_transactions(
        query: Optional[str] = Query(None, description="Search query"),
        transaction_type: Optional[str] = Query(None, description="Filter by type"),
        date_from: Optional[str] = Query(None, description="Start date (DD/MM/YYYY)"),
        date_to: Optional[str] = Query(None, description="End date (DD/MM/YYYY)"),
        amount_min: Optional[float] = Query(None, description="Minimum amount"),
        amount_max: Optional[float] = Query(None, description="Maximum amount"),
        recipient: Optional[str] = Query(None, description="Recipient/sender name"),
        sort_by: str = Query("date", description="Sort field"),
        sort_order: str = Query("desc", description="Sort order (asc/desc)"),
        page: int = Query(1, ge=1, description="Page number"),
        page_size: int = Query(50, ge=1, le=200, description="Items per page"),
) -> TransactionList:
    """
    Get all transactions with optional filtering, sorting, and pagination.

    Args:
        query: Free text search across transaction fields
        transaction_type: Filter by transaction type
        date_from: Filter by start date
        date_to: Filter by end date
        amount_min: Filter by minimum amount
        amount_max: Filter by maximum amount
        recipient: Filter by recipient/sender name
        sort_by: Field to sort by (date, amount, type, recipient)
        sort_order: Sort direction (asc or desc)
        page: Page number for pagination
        page_size: Number of items per page

    Returns:
        TransactionList with filtered and paginated results
    """
    pipeline = get_pipeline()
    transactions, total_count = pipeline.analyzer.search_transactions(
        query=query,
        transaction_type=transaction_type,
        date_from=date_from,
        date_to=date_to,
        amount_min=amount_min,
        amount_max=amount_max,
        recipient=recipient,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        page_size=page_size,
    )

    return TransactionList(
        transactions=transactions,
        total_count=total_count,
        page=page,
        page_size=page_size,
    )


@router.get("/stats", response_model=TransactionStats)
async def get_transaction_stats() -> TransactionStats:
    """
    Get comprehensive transaction statistics.

    Returns:
        TransactionStats with all computed metrics including:
        - Totals by type
        - Spending by category
        - Monthly trends
        - Top recipients
        - And more
    """
    pipeline = get_pipeline()
    return pipeline.analyzer.compute_stats()


@router.get("/search")
async def search_transactions(
        q: str = Query(..., description="Search query"),
        limit: int = Query(20, ge=1, le=100),
):
    """
    Semantic search for transactions using the vector store.

    Args:
        q: Search query
        limit: Maximum number of results

    Returns:
        List of matching transactions
    """
    pipeline = get_pipeline()

    # Try vector search first
    try:
        docs = pipeline.vector_store.similarity_search(q, k=limit)
        results = []
        for doc in docs:
            results.append({
                "content": doc.page_content,
                "metadata": doc.metadata,
            })
        return {"results": results, "count": len(results)}
    except Exception as e:
        logger.warning(f"Vector search failed, falling back: {e}")

    # Fall back to text search
    transactions, total = pipeline.analyzer.search_transactions(
        query=q, page_size=limit
    )
    return {
        "results": [tx.model_dump() for tx in transactions],
        "count": total,
    }


@router.get("/export")
async def export_transactions(
        query: Optional[str] = None,
        transaction_type: Optional[str] = None,
        date_from: Optional[str] = None,
        date_to: Optional[str] = None,
        amount_min: Optional[float] = None,
        amount_max: Optional[float] = None,
        recipient: Optional[str] = None,
):
    """
    Export filtered transactions as a CSV file.

    Returns:
        CSV file download
    """
    pipeline = get_pipeline()
    transactions, _ = pipeline.analyzer.search_transactions(
        query=query,
        transaction_type=transaction_type,
        date_from=date_from,
        date_to=date_to,
        amount_min=amount_min,
        amount_max=amount_max,
        recipient=recipient,
        page_size=10000,
    )

    # Create CSV
    output = io.StringIO()
    writer = csv.writer(output)

    # Header
    writer.writerow([
        "Transaction ID", "Date", "Type", "Recipient/Sender",
        "Phone Number", "Amount (KES)", "Balance (KES)", "Category"
    ])

    # Data rows
    for tx in transactions:
        writer.writerow([
            tx.transaction_id,
            tx.date,
            tx.transaction_type.value if hasattr(tx.transaction_type, 'value') else tx.transaction_type,
            tx.recipient_sender,
            tx.phone_number,
            f"{tx.amount:.2f}",
            f"{tx.balance:.2f}",
            tx.category,
        ])

    output.seek(0)

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=mpesa_transactions.csv"},
    )


@router.delete("")
async def clear_all_data():
    """
    Clear all transaction data, vector store, and chat history.

    Returns:
        Success message
    """
    pipeline = get_pipeline()
    pipeline.clear_all_data()
    return {"success": True, "message": "All data cleared successfully."}