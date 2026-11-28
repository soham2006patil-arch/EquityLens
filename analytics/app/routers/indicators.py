"""
Technical indicator calculation endpoints.
Phase 1: skeleton with basic validation.
Full calculations will be implemented in Phase 5.
"""

from typing import List, Optional
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException

import numpy as np

router = APIRouter()


# ── Request / Response models ────────────────────────────────────────────────

class PricePoint(BaseModel):
    date: str
    open: float
    high: float
    low: float
    close: float
    volume: Optional[int] = 0


class IndicatorRequest(BaseModel):
    prices: List[PricePoint] = Field(..., min_length=1)
    indicators: Optional[List[str]] = Field(
        default=["sma", "ema", "rsi"],
        description="Indicators to compute: sma, ema, rsi, macd, bollinger"
    )
    sma_period: int = Field(default=20, ge=2, le=500)
    ema_period: int = Field(default=20, ge=2, le=500)
    rsi_period: int = Field(default=14, ge=2, le=100)


class ReturnsRequest(BaseModel):
    prices: List[PricePoint] = Field(..., min_length=2)


class VolatilityRequest(BaseModel):
    prices: List[PricePoint] = Field(..., min_length=5)
    window: int = Field(default=20, ge=2, le=252)


class DrawdownRequest(BaseModel):
    prices: List[PricePoint] = Field(..., min_length=2)


# ── Helper functions ─────────────────────────────────────────────────────────

def _closes(prices: List[PricePoint]) -> np.ndarray:
    return np.array([p.close for p in prices], dtype=np.float64)


def _sma(closes: np.ndarray, period: int) -> list:
    if len(closes) < period:
        return [None] * len(closes)
    result = [None] * (period - 1)
    for i in range(period - 1, len(closes)):
        result.append(round(float(np.mean(closes[i - period + 1:i + 1])), 4))
    return result


def _ema(closes: np.ndarray, period: int) -> list:
    if len(closes) < period:
        return [None] * len(closes)
    multiplier = 2.0 / (period + 1)
    result = [None] * (period - 1)
    ema_val = float(np.mean(closes[:period]))
    result.append(round(ema_val, 4))
    for i in range(period, len(closes)):
        ema_val = (closes[i] - ema_val) * multiplier + ema_val
        result.append(round(ema_val, 4))
    return result


def _rsi(closes: np.ndarray, period: int = 14) -> list:
    if len(closes) < period + 1:
        return [None] * len(closes)
    deltas = np.diff(closes)
    gains = np.where(deltas > 0, deltas, 0.0)
    losses = np.where(deltas < 0, -deltas, 0.0)

    avg_gain = float(np.mean(gains[:period]))
    avg_loss = float(np.mean(losses[:period]))

    result = [None] * period
    if avg_loss == 0:
        result.append(100.0)
    else:
        rs = avg_gain / avg_loss
        result.append(round(100.0 - (100.0 / (1.0 + rs)), 4))

    for i in range(period, len(deltas)):
        avg_gain = (avg_gain * (period - 1) + gains[i]) / period
        avg_loss = (avg_loss * (period - 1) + losses[i]) / period
        if avg_loss == 0:
            result.append(100.0)
        else:
            rs = avg_gain / avg_loss
            result.append(round(100.0 - (100.0 / (1.0 + rs)), 4))
    return result


def _macd(closes: np.ndarray, fast=12, slow=26, signal=9) -> dict:
    ema_fast = _ema(closes, fast)
    ema_slow = _ema(closes, slow)
    macd_line = []
    for f, s in zip(ema_fast, ema_slow):
        if f is not None and s is not None:
            macd_line.append(round(f - s, 4))
        else:
            macd_line.append(None)

    macd_values = [v for v in macd_line if v is not None]
    if len(macd_values) >= signal:
        signal_line_raw = _ema(np.array(macd_values), signal)
        signal_line = [None] * (len(macd_line) - len(signal_line_raw)) + signal_line_raw
    else:
        signal_line = [None] * len(macd_line)

    histogram = []
    for m, s in zip(macd_line, signal_line):
        if m is not None and s is not None:
            histogram.append(round(m - s, 4))
        else:
            histogram.append(None)

    return {"macd": macd_line, "signal": signal_line, "histogram": histogram}


def _bollinger(closes: np.ndarray, period=20, num_std=2) -> dict:
    sma = _sma(closes, period)
    upper = []
    lower = []
    for i in range(len(closes)):
        if sma[i] is not None:
            std = float(np.std(closes[i - period + 1:i + 1]))
            upper.append(round(sma[i] + num_std * std, 4))
            lower.append(round(sma[i] - num_std * std, 4))
        else:
            upper.append(None)
            lower.append(None)
    return {"middle": sma, "upper": upper, "lower": lower}


# ── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/indicators")
async def compute_indicators(req: IndicatorRequest):
    closes = _closes(req.prices)
    dates = [p.date for p in req.prices]
    result = {"dates": dates}

    for ind in req.indicators:
        ind = ind.lower()
        if ind == "sma":
            result["sma"] = _sma(closes, req.sma_period)
        elif ind == "ema":
            result["ema"] = _ema(closes, req.ema_period)
        elif ind == "rsi":
            result["rsi"] = _rsi(closes, req.rsi_period)
        elif ind == "macd":
            result["macd"] = _macd(closes)
        elif ind == "bollinger":
            result["bollinger"] = _bollinger(closes)
        else:
            pass  # skip unknown indicators

    return result


@router.post("/returns")
async def compute_returns(req: ReturnsRequest):
    closes = _closes(req.prices)
    dates = [p.date for p in req.prices]

    daily = [None]
    for i in range(1, len(closes)):
        if closes[i - 1] != 0:
            daily.append(round(float((closes[i] - closes[i - 1]) / closes[i - 1]), 6))
        else:
            daily.append(None)

    cumulative = []
    base = closes[0]
    for c in closes:
        cumulative.append(round(float((c - base) / base), 6) if base != 0 else None)

    return {"dates": dates, "daily_returns": daily, "cumulative_returns": cumulative}


@router.post("/volatility")
async def compute_volatility(req: VolatilityRequest):
    closes = _closes(req.prices)
    dates = [p.date for p in req.prices]

    # Daily log returns
    log_returns = np.diff(np.log(closes))

    # Rolling volatility
    rolling = [None] * req.window
    for i in range(req.window, len(log_returns)):
        window_returns = log_returns[i - req.window:i]
        vol = float(np.std(window_returns) * np.sqrt(252))
        rolling.append(round(vol, 6))

    # Overall annualized volatility
    overall = round(float(np.std(log_returns) * np.sqrt(252)), 6)

    return {
        "dates": dates[1:],
        "rolling_volatility": rolling,
        "annualized_volatility": overall,
        "window": req.window
    }


@router.post("/drawdown")
async def compute_drawdown(req: DrawdownRequest):
    closes = _closes(req.prices)
    dates = [p.date for p in req.prices]

    running_max = np.maximum.accumulate(closes)
    drawdowns = (closes - running_max) / running_max
    drawdown_list = [round(float(d), 6) for d in drawdowns]

    max_dd = round(float(np.min(drawdowns)), 6)
    max_dd_idx = int(np.argmin(drawdowns))

    return {
        "dates": dates,
        "drawdowns": drawdown_list,
        "max_drawdown": max_dd,
        "max_drawdown_date": dates[max_dd_idx] if max_dd_idx < len(dates) else None
    }
