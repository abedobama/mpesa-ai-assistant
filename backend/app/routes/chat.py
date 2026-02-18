"""Chat routes for AI-powered conversation about transactions."""

from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException

from ..core.rag_pipeline import get_pipeline
from ..models.schemas import ChatHistory, ChatRequest, ChatResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
async def send_message(request: ChatRequest) -> ChatResponse:
    """
    Send a message to the AI assistant and get a response.

    The AI uses RAG to search relevant transactions and
    provide contextual answers about the user's M-Pesa history.

    Args:
        request: ChatRequest with the user's message

    Returns:
        ChatResponse with the AI's answer and source references
    """
    if not request.message or not request.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    pipeline = get_pipeline()

    response = pipeline.chat_service.process_message(
        user_message=request.message.strip(),
        model=request.model,
        temperature=request.temperature,
    )

    return response


@router.get("/history", response_model=ChatHistory)
async def get_chat_history() -> ChatHistory:
    """
    Get the full chat history.

    Returns:
        ChatHistory with all messages
    """
    pipeline = get_pipeline()
    messages = pipeline.chat_service.get_history()
    return ChatHistory(messages=messages)


@router.delete("/history")
async def clear_chat_history():
    """
    Clear the chat history.

    Returns:
        Success message
    """
    pipeline = get_pipeline()
    pipeline.chat_service.clear_history()
    return {"success": True, "message": "Chat history cleared."}