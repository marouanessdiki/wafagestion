"""
FastAPI ML Microservice for WafaGestion
Provides forecasting, clustering, and portfolio analysis ML models
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import joblib
import pandas as pd
import numpy as np
from sqlalchemy import create_engine
from typing import List, Optional
import logging

from forecasting import ForecastService
from clustering import ClusteringService
from portfolio_classifier import PortfolioClassifierService

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Load environment variables
from dotenv import load_dotenv
load_dotenv()

# Database connection
DB_URL = os.getenv(
    "DB_URL",
    f"postgresql://{os.getenv('DB_USER', 'postgres')}:{os.getenv('DB_PASSWORD', 'postgres')}@{os.getenv('DB_HOST', 'localhost')}:{os.getenv('DB_PORT', '5432')}/{os.getenv('DB_NAME', 'wafagestion')}"
)

try:
    engine = create_engine(DB_URL)
    logger.info("✅ Connected to PostgreSQL database")
except Exception as e:
    logger.error(f"❌ Failed to connect to database: {e}")
    engine = None

# Initialize FastAPI app
app = FastAPI(
    title="WafaGestion ML Service",
    description="ML models for portfolio analysis, forecasting, and clustering",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize ML services
forecast_service = ForecastService(engine)
clustering_service = ClusteringService(engine)
portfolio_classifier = PortfolioClassifierService(engine)

# Request/Response models
class ForecastRequest(BaseModel):
    fund_id: Optional[int] = None
    index_code: Optional[str] = None
    horizon_days: int = 20

class ForecastResponse(BaseModel):
    success: bool
    fund_id: Optional[int] = None
    index_code: Optional[str] = None
    horizon_days: int
    expected_return: Optional[float] = None
    expected_volatility: Optional[float] = None
    forecast_series: Optional[List[float]] = None
    error: Optional[str] = None

class SimilarFundsRequest(BaseModel):
    fund_id: int
    top_n: int = 5

class SimilarFundsResponse(BaseModel):
    success: bool
    fund_id: int
    cluster: Optional[int] = None
    similar_funds: Optional[List[dict]] = None
    error: Optional[str] = None

class PortfolioClassifyRequest(BaseModel):
    holdings: List[dict]  # [{fund_id, weight}]
    risk_free_rate: float = 0.02

class PortfolioClassifyResponse(BaseModel):
    success: bool
    style: Optional[str] = None
    confidence: Optional[float] = None
    metrics: Optional[dict] = None
    error: Optional[str] = None

# Health check
@app.get("/")
async def root():
    return {
        "service": "WafaGestion ML Service",
        "version": "1.0.0",
        "status": "running",
        "models": {
            "forecasting": "ARIMA",
            "clustering": "KMeans",
            "portfolio_classifier": "Rule-based + ML"
        }
    }

@app.get("/health")
async def health():
    db_status = "connected" if engine else "disconnected"
    return {
        "status": "healthy",
        "database": db_status
    }

# Forecasting endpoints
@app.post("/ml/forecast-fund", response_model=ForecastResponse)
async def forecast_fund(request: ForecastRequest):
    """
    Forecast fund or index returns and volatility for the next N days
    Provide either fund_id or index_code
    """
    if request.fund_id is None and request.index_code is None:
        return ForecastResponse(
            success=False,
            horizon_days=request.horizon_days,
            error="Must provide either fund_id or index_code"
        )
    
    try:
        result = forecast_service.forecast(
            fund_id=request.fund_id,
            index_code=request.index_code,
            horizon_days=request.horizon_days
        )
        return ForecastResponse(
            success=True,
            fund_id=result.get("fund_id"),
            index_code=result.get("index_code"),
            horizon_days=request.horizon_days,
            expected_return=result.get("expected_return"),
            expected_volatility=result.get("expected_volatility"),
            forecast_series=result.get("forecast_series")
        )
    except Exception as e:
        identifier = request.fund_id if request.fund_id else request.index_code
        logger.error(f"Forecast error for {identifier}: {e}")
        return ForecastResponse(
            success=False,
            fund_id=request.fund_id,
            index_code=request.index_code,
            horizon_days=request.horizon_days,
            error=str(e)
        )

# Clustering endpoints
@app.post("/ml/similar-funds", response_model=SimilarFundsResponse)
async def similar_funds(request: SimilarFundsRequest):
    """
    Find similar funds based on clustering analysis
    """
    try:
        result = clustering_service.get_similar_funds(
            fund_id=request.fund_id,
            top_n=request.top_n
        )
        return SimilarFundsResponse(
            success=True,
            fund_id=request.fund_id,
            cluster=result.get("cluster"),
            similar_funds=result.get("similar_funds")
        )
    except Exception as e:
        logger.error(f"Similar funds error for fund {request.fund_id}: {e}")
        return SimilarFundsResponse(
            success=False,
            fund_id=request.fund_id,
            error=str(e)
        )

@app.get("/ml/clusters")
async def get_all_clusters():
    """
    Get all fund clusters
    """
    try:
        clusters = clustering_service.get_all_clusters()
        return {
            "success": True,
            "clusters": clusters
        }
    except Exception as e:
        logger.error(f"Get clusters error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Portfolio classification endpoint
@app.post("/ml/classify-portfolio", response_model=PortfolioClassifyResponse)
async def classify_portfolio(request: PortfolioClassifyRequest):
    """
    Classify portfolio risk style (Très défensif, Défensif, Équilibré, Dynamique, Agressif)
    """
    try:
        result = portfolio_classifier.classify(
            holdings=request.holdings,
            risk_free_rate=request.risk_free_rate
        )
        return PortfolioClassifyResponse(
            success=True,
            style=result.get("style"),
            confidence=result.get("confidence"),
            metrics=result.get("metrics")
        )
    except Exception as e:
        logger.error(f"Portfolio classification error: {e}")
        return PortfolioClassifyResponse(
            success=False,
            error=str(e)
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

