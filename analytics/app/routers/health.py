"""Health check endpoint for the analytics service."""

from datetime import datetime, timezone
import platform
import sys
import time

from fastapi import APIRouter

router = APIRouter()

_start_time = time.time()


@router.get("/health")
async def health():
    return {
        "service": "equitylens-analytics",
        "status": "UP",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "uptime": f"{int(time.time() - _start_time)}s",
        "python": sys.version.split()[0],
        "platform": platform.system(),
    }
