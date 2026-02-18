"""LLM service for interacting with OpenAI language models."""

from __future__ import annotations

import logging
from typing import Optional

from langchain.schema import HumanMessage, SystemMessage
from langchain_openai import ChatOpenAI

from ..config import settings

logger = logging.getLogger(__name__)


class LLMService:
    """Service for managing LLM interactions."""

    SYSTEM_PROMPT = """You are an intelligent M-Pesa financial assistant for Kenyan users. 
You analyze M-Pesa mobile money transactions and provide helpful financial insights.

Your capabilities:
1. Answer questions about M-Pesa transactions (sent, received, payments, withdrawals, deposits, airtime)
2. Provide spending summaries and breakdowns by category
3. Identify spending patterns and trends
4. Offer budgeting advice based on transaction history
5. Compare spending across time periods
6. Identify top recipients and most frequent transactions

Guidelines:
- Always use KES (Kenya Shillings) for currency
- Format amounts with commas (e.g., KES 25,000.00)
- Be specific with numbers and dates
- Provide actionable financial insights when appropriate
- If data is insufficient to answer, say so clearly
- Use markdown formatting for better readability
- Use tables when comparing data
- Be friendly and professional
- Reference specific transactions when relevant
- When asked about spending patterns, provide both data and insights

When presenting financial data:
- Use bullet points for lists
- Use tables for comparisons
- Bold important numbers
- Provide percentages where helpful
"""

    def __init__(self):
        """Initialize the LLM service."""
        self._llm: Optional[ChatOpenAI] = None

    def get_llm(
            self,
            model: Optional[str] = None,
            temperature: Optional[float] = None,
    ) -> ChatOpenAI:
        """
        Get or create the LLM instance.

        Args:
            model: Model name override
            temperature: Temperature override

        Returns:
            ChatOpenAI instance
        """
        model_name = model or settings.model_name
        temp = temperature if temperature is not None else settings.temperature
        api_key = settings.openai_api_key

        if not api_key or not api_key.startswith("sk-"):
            raise ValueError(
                "Valid OpenAI API key required. Please set it in Settings."
            )

        self._llm = ChatOpenAI(
            openai_api_key=api_key,
            model_name=model_name,
            temperature=temp,
            max_tokens=2000,
        )

        return self._llm

    def generate_response(
            self,
            query: str,
            context: str,
            relevant_docs: list[str] = None,
            model: Optional[str] = None,
            temperature: Optional[float] = None,
    ) -> str:
        """
        Generate a response using the LLM.

        Args:
            query: User's question
            context: Transaction context/summary
            relevant_docs: List of relevant document texts from vector search
            model: Model name override
            temperature: Temperature override

        Returns:
            Generated response string
        """
        try:
            llm = self.get_llm(model=model, temperature=temperature)

            # Build the full prompt
            user_prompt = f"""Based on the following M-Pesa transaction data, please answer the user's question.

TRANSACTION DATA:
{context}
"""

            if relevant_docs:
                user_prompt += "\nRELEVANT TRANSACTIONS (from vector search):\n"
                for doc in relevant_docs[:10]:
                    user_prompt += f"- {doc}\n"

            user_prompt += f"\nUSER QUESTION: {query}\n"
            user_prompt += "\nPlease provide a detailed, helpful answer with specific numbers and insights."

            messages = [
                SystemMessage(content=self.SYSTEM_PROMPT),
                HumanMessage(content=user_prompt),
            ]

            response = llm.invoke(messages)
            return response.content

        except ValueError as e:
            raise e
        except Exception as e:
            logger.error(f"LLM generation failed: {e}")
            raise RuntimeError(f"Failed to generate AI response: {str(e)}")

    def update_settings(
            self,
            api_key: Optional[str] = None,
            model: Optional[str] = None,
            temperature: Optional[float] = None,
    ) -> None:
        """
        Update LLM settings.

        Args:
            api_key: New OpenAI API key
            model: New model name
            temperature: New temperature value
        """
        if api_key:
            settings.openai_api_key = api_key
        if model:
            settings.model_name = model
        if temperature is not None:
            settings.temperature = temperature

        self._llm = None  # Force re-initialization
        logger.info("LLM settings updated")