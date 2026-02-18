"""Chat service managing conversation history and AI interactions."""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Optional

from ..models.schemas import ChatMessage, ChatResponse
from .llm_service import LLMService
from .transaction_analyzer import TransactionAnalyzer
from .vector_store import VectorStoreService

logger = logging.getLogger(__name__)


class ChatService:
    """Service for managing chat interactions with the AI."""

    def __init__(
            self,
            llm_service: LLMService,
            analyzer: TransactionAnalyzer,
            vector_store: VectorStoreService,
    ):
        """
        Initialize the chat service.

        Args:
            llm_service: LLM service for generating responses
            analyzer: Transaction analyzer for context
            vector_store: Vector store for semantic search
        """
        self.llm_service = llm_service
        self.analyzer = analyzer
        self.vector_store = vector_store
        self._history: list[ChatMessage] = []

    def process_message(
            self,
            user_message: str,
            model: Optional[str] = None,
            temperature: Optional[float] = None,
    ) -> ChatResponse:
        """
        Process a user message and generate an AI response.

        Args:
            user_message: The user's question
            model: Optional model override
            temperature: Optional temperature override

        Returns:
            ChatResponse with the AI's answer
        """
        # Add user message to history
        user_msg = ChatMessage(
            role="user",
            content=user_message,
            timestamp=datetime.now().isoformat(),
        )
        self._history.append(user_msg)

        try:
            # Check if we have transactions
            transactions = self.analyzer.get_transactions()
            if not transactions:
                response_text = (
                    "📭 **No transactions loaded yet!**\n\n"
                    "Please upload an M-Pesa statement PDF first, or load the sample data "
                    "from the Upload page to get started.\n\n"
                    "Once you have transactions loaded, I can help you with:\n"
                    "- 💰 Spending analysis\n"
                    "- 📊 Financial summaries\n"
                    "- 🔍 Transaction search\n"
                    "- 📈 Trend insights\n"
                    "- 💡 Budgeting tips"
                )
                sources = []
            else:
                # Get context from analyzer
                context = self.analyzer.get_context_for_query(user_message)

                # Get relevant documents from vector store
                relevant_docs = []
                try:
                    docs = self.vector_store.similarity_search(user_message, k=10)
                    relevant_docs = [doc.page_content for doc in docs]
                except Exception as e:
                    logger.warning(f"Vector search failed, using context only: {e}")

                # Generate response
                response_text = self.llm_service.generate_response(
                    query=user_message,
                    context=context,
                    relevant_docs=relevant_docs,
                    model=model,
                    temperature=temperature,
                )

                sources = [doc.metadata.get('transaction_id', '') for doc in docs] if docs else []

        except ValueError as e:
            response_text = (
                f"⚠️ **Configuration Required**\n\n"
                f"{str(e)}\n\n"
                f"Please go to **Settings** and enter your OpenAI API key to enable AI responses."
            )
            sources = []
        except Exception as e:
            logger.error(f"Chat processing failed: {e}")
            response_text = (
                f"❌ **Error generating response**\n\n"
                f"Something went wrong: {str(e)}\n\n"
                f"Please check your settings and try again."
            )
            sources = []

        # Add assistant response to history
        timestamp = datetime.now().isoformat()
        assistant_msg = ChatMessage(
            role="assistant",
            content=response_text,
            timestamp=timestamp,
        )
        self._history.append(assistant_msg)

        return ChatResponse(
            response=response_text,
            sources=sources,
            timestamp=timestamp,
        )

    def get_history(self) -> list[ChatMessage]:
        """Get the full chat history."""
        return self._history

    def clear_history(self) -> None:
        """Clear the chat history."""
        self._history = []
        logger.info("Chat history cleared")