"""FastAPI main application module for M-Pesa AI Assistant."""

from __future__ import annotations

import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import settings
from .core.rag_pipeline import get_pipeline
from .models.schemas import HealthResponse, SettingsUpdate
from .routes import chat, transactions, upload

# Configure logging
logging.basicConfig(
    level=logging.DEBUG if settings.debug else logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "AI-powered M-Pesa transaction assistant. Upload your M-Pesa statement "
        "and ask questions about your transactions in plain English."
    ),
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(upload.router)
app.include_router(transactions.router)
app.include_router(chat.router)


@app.on_event("startup")
async def startup_event():
    """Initialize services on application startup."""
    logger.info(f"Starting {settings.app_name} v{settings.app_version}")
    # Initialize the pipeline (lazy - creates on first use)
    pipeline = get_pipeline()
    logger.info("Application started successfully")


@app.get("/api/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """
    Health check endpoint.

    Returns:
        Application health status including:
        - Overall status
        - Version
        - Number of loaded transactions
        - Vector store readiness
    """
    pipeline = get_pipeline()
    tx_count = len(pipeline.analyzer.get_transactions())
    vs_ready = pipeline.vector_store.is_ready

    return HealthResponse(
        status="healthy",
        version=settings.app_version,
        transactions_loaded=tx_count,
        vector_store_ready=vs_ready,
    )


@app.post("/api/settings")
async def update_settings(update: SettingsUpdate):
    """
    Update application settings.

    Args:
        update: Settings to update (API key, model, temperature)

    Returns:
        Success message with current settings
    """
    pipeline = get_pipeline()

    if update.openai_api_key is not None:
        pipeline.llm_service.update_settings(api_key=update.openai_api_key)
        pipeline.embedding_service.update_api_key(update.openai_api_key)

    if update.model_name is not None:
        pipeline.llm_service.update_settings(model=update.model_name)

    if update.temperature is not None:
        pipeline.llm_service.update_settings(temperature=update.temperature)

    return {
        "success": True,
        "message": "Settings updated successfully.",
        "settings": {
            "model_name": settings.model_name,
            "temperature": settings.temperature,
            "api_key_set": bool(settings.openai_api_key and len(settings.openai_api_key) > 10),
        }
    }


@app.get("/api/settings")
async def get_settings():
    """
    Get current application settings (safe - no API key exposed).

    Returns:
        Current settings
    """
    return {
        "model_name": settings.model_name,
        "temperature": settings.temperature,
        "api_key_set": bool(settings.openai_api_key and len(settings.openai_api_key) > 10),
        "api_key_preview": (
            settings.openai_api_key[:8] + "..." + settings.openai_api_key[-4:]
            if settings.openai_api_key and len(settings.openai_api_key) > 12
            else ""
        ),
    }


# Serve frontend static files (for single-server deployment)
frontend_path = os.path.join(os.path.dirname(__file__), "..", "..", "frontend")
if os.path.exists(frontend_path):
    app.mount("/", StaticFiles(directory=frontend_path, html=True), name="frontend")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
    )