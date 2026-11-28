"""Pydantic models for analytics request/response objects."""

from typing import List, Optional
from pydantic import BaseModel, Field


class PricePoint(BaseModel):
    """Single OHLCV price data point."""
    date: str
    open: float
    high: float
    low: float
    close: float
    volume: Optional[int] = 0


class IndicatorResult(BaseModel):
    """Result of technical indicator calculation."""
    dates: List[str]
    sma: Optional[List[Optional[float]]] = None
    ema: Optional[List[Optional[float]]] = None
    rsi: Optional[List[Optional[float]]] = None
    macd: Optional[dict] = None
    bollinger: Optional[dict] = None
