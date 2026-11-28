#!/usr/bin/env bash
# EquityLens — Start All Services
# Usage: ./scripts/start-all.sh

set -e

pids=()
cleanup() {
    for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
    wait || true
}
trap cleanup EXIT
trap 'exit 130' INT TERM

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
echo "════════════════════════════════════════════════"
echo "  EquityLens — Starting All Services"
echo "════════════════════════════════════════════════"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

# ── 1. Spring Boot Backend (port 8080) ────────────────────────────────────
echo -e "\n${BLUE}[1/4]${NC} Starting Spring Boot backend on :8080..."
cd "$ROOT/backend"
./mvnw spring-boot:run -q &
SPRING_PID=$!
pids+=("$SPRING_PID")
echo "       PID: $SPRING_PID"

# ── 2. Python FastAPI Analytics (port 8000) ───────────────────────────────
echo -e "\n${BLUE}[2/4]${NC} Starting FastAPI analytics on :8000..."
cd "$ROOT/analytics"
if [ -d "venv" ]; then
    source venv/bin/activate
fi
python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload &
FASTAPI_PID=$!
pids+=("$FASTAPI_PID")
echo "       PID: $FASTAPI_PID"

# ── 3. Express.js Gateway (port 3000) ────────────────────────────────────
echo -e "\n${BLUE}[3/4]${NC} Starting Express gateway on :3000..."
cd "$ROOT/gateway"
node src/server.js &
GATEWAY_PID=$!
pids+=("$GATEWAY_PID")
echo "       PID: $GATEWAY_PID"

# ── 4. AngularJS Frontend (port 4200) ────────────────────────────────────
echo -e "\n${BLUE}[4/4]${NC} Starting AngularJS frontend on :4200..."
cd "$ROOT/frontend"
./node_modules/.bin/http-server . -p 4200 -c-1 --cors &
FRONTEND_PID=$!
pids+=("$FRONTEND_PID")
echo "       PID: $FRONTEND_PID"

# The account endpoints need both Spring and MongoDB. Wait for the gateway
# to reach them before directing users to the frontend.
deadline=$((SECONDS + 90))
until curl -fsS --max-time 4 http://localhost:3000/api/health/all >/dev/null 2>&1 &&
      curl -fsS --max-time 3 http://localhost:3000/api/auth/csrf >/dev/null 2>&1 &&
      curl -fsS --max-time 3 http://localhost:4200/ >/dev/null 2>&1; do
    for pid in "${pids[@]}"; do
        if ! kill -0 "$pid" 2>/dev/null; then
            echo "A service exited during startup. See its error above." >&2
            exit 1
        fi
    done
    if (( SECONDS >= deadline )); then
        echo "Startup timed out. Check the service logs and the configured MongoDB connection." >&2
        exit 1
    fi
    sleep 1
done

# ── Summary ──────────────────────────────────────────────────────────────
echo -e "\n${GREEN}════════════════════════════════════════════════${NC}"
echo -e "${GREEN}  All services started!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════${NC}"
echo ""
echo "  Frontend:    http://localhost:4200"
echo "  Gateway:     http://localhost:3000"
echo "  Backend:     http://localhost:8080"
echo "  Analytics:   http://localhost:8000"
echo ""
echo "  Health:      http://localhost:3000/api/health/all"
echo ""
echo -e "${YELLOW}  Press Ctrl+C to stop all services${NC}"
echo ""

wait
