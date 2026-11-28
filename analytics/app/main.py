"""
EquityLens Analytics Service — Python FastAPI
Provides technical indicator calculations, returns analysis,
volatility metrics, and drawdown computation.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import health, indicators

app = FastAPI(
    title="EquityLens Analytics",
    description="Technical analysis and financial calculations service",
    version="0.1.0",
)

# ── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ──────────────────────────────────────────────────────────────────
app.include_router(health.router, prefix="/api")
app.include_router(indicators.router, prefix="/api/analysis")


@app.on_event("startup")
async def startup():
    print("\n📊 EquityLens Analytics Service started")
    print("   → Endpoints: /api/health, /api/analysis/*\n")
