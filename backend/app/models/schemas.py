"""Pydantic schemas for request/response validation."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


class TransactionType(str, Enum):
    """M-Pesa transaction types."""
    SENT = "Sent"
    RECEIVED = "Received"
    PAYMENT = "Payment"
    WITHDRAWAL = "Withdrawal"
    DEPOSIT = "Deposit"
    AIRTIME = "Airtime"
    TILL = "Till"
    PAYBILL = "Paybill"
    UNKNOWN = "Unknown"


class Transaction(BaseModel):
    """Schema for a single M-Pesa transaction."""

    transaction_id: str = Field(..., description="M-Pesa transaction code")
    date: str = Field(..., description="Transaction date and time")
    transaction_type: TransactionType = Field(..., description="Type of transaction")
    recipient_sender: str = Field(
        default="Unknown", description="Name of recipient or sender"
    )
    phone_number: str = Field(default="", description="Phone number involved")
    amount: float = Field(..., description="Transaction amount in KES")
    balance: float = Field(default=0.0, description="Balance after transaction")
    description: str = Field(default="", description="Raw transaction description")
    category: str = Field(default="Other", description="Spending category")


class TransactionList(BaseModel):
    """Schema for a list of transactions."""

    transactions: list[Transaction] = []
    total_count: int = 0
    page: int = 1
    page_size: int = 50


class TransactionStats(BaseModel):
    """Schema for transaction statistics."""

    total_transactions: int = 0
    total_sent: float = 0.0
    total_received: float = 0.0
    total_airtime: float = 0.0
    total_withdrawn: float = 0.0
    total_deposited: float = 0.0
    total_till_payments: float = 0.0
    total_paybill_payments: float = 0.0
    net_cash_flow: float = 0.0
    highest_transaction: float = 0.0
    highest_transaction_detail: Optional[dict[str, Any]] = None
    lowest_transaction: float = 0.0
    average_transaction: float = 0.0
    most_frequent_recipient: str = ""
    most_frequent_recipient_count: int = 0
    spending_by_category: dict[str, float] = {}
    monthly_spending: dict[str, float] = {}
    daily_volume: dict[str, int] = {}
    top_recipients: list[dict[str, Any]] = []
    transaction_type_breakdown: dict[str, int] = {}
    date_range: dict[str, str] = {}
    weekday_spending: dict[str, float] = {}


class UploadResponse(BaseModel):
    """Schema for file upload response."""

    success: bool
    message: str
    transaction_count: int = 0
    filename: str = ""
    stats: Optional[TransactionStats] = None


class ChatMessage(BaseModel):
    """Schema for a chat message."""

    role: str = Field(..., description="Message role: user or assistant")
    content: str = Field(..., description="Message content")
    timestamp: str = Field(
        default_factory=lambda: datetime.now().isoformat(),
        description="Message timestamp",
    )


class ChatRequest(BaseModel):
    """Schema for chat request."""

    message: str = Field(..., description="User's question")
    model: Optional[str] = None
    temperature: Optional[float] = None


class ChatResponse(BaseModel):
    """Schema for chat response."""

    response: str = Field(..., description="AI response")
    sources: list[str] = Field(
        default=[], description="Source transaction references"
    )
    timestamp: str = Field(
        default_factory=lambda: datetime.now().isoformat()
    )


class ChatHistory(BaseModel):
    """Schema for chat history."""

    messages: list[ChatMessage] = []


class SearchRequest(BaseModel):
    """Schema for transaction search."""

    query: Optional[str] = None
    transaction_type: Optional[str] = None
    date_from: Optional[str] = None
    date_to: Optional[str] = None
    amount_min: Optional[float] = None
    amount_max: Optional[float] = None
    recipient: Optional[str] = None
    sort_by: str = "date"
    sort_order: str = "desc"
    page: int = 1
    page_size: int = 50


class SettingsUpdate(BaseModel):
    """Schema for settings update."""

    openai_api_key: Optional[str] = None
    model_name: Optional[str] = None
    temperature: Optional[float] = None


class HealthResponse(BaseModel):
    """Schema for health check response."""

    status: str
    version: str
    transactions_loaded: int
    vector_store_ready: bool