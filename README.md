# EquityLens

**Global Stock Market Research & Analytics Platform**

EquityLens is an informational and analytical platform engineered for discovering global equities, conducting fundamental and quantitative technical research, benchmarking cross-border market returns, and tracking personalized watchlists across major international stock exchanges.

---

## 🏛 System Architecture

```
                      ┌────────────────────────────────────┐
                      │   AngularJS 1.8 Frontend (:4200)   │
                      │  TradingView + Chart.js Terminal   │
                      └─────────────────┬──────────────────┘
                                        │ HTTP REST
                                        ▼
                      ┌────────────────────────────────────┐
                      │    Express.js API Gateway (:3000)   │
                      │ Caching · Rate-Limits · Validation │
                      └────────┬───────────────────┬───────┘
                               │                   │
                     /api/stocks/**          /api/analysis/**
                               │                   │
                               ▼                   ▼
           ┌─────────────────────────────┐   ┌───────────────────────────┐
           │ Spring Boot Backend (:8080) │   │  FastAPI Analytics (:8000)│
           │  Java 21 / Reactive Netty   │   │  NumPy Quant & Returns    │
           └──────────────┬──────────────┘   └───────────────────────────┘
                          │
                          ▼
           ┌─────────────────────────────┐
           │   Alpha Vantage Remote API  │
           │ Rate-Limit Aware & Protected│
           └─────────────────────────────┘
```

---

## 🚀 Service Ports & Responsibilities

| Service | Port | Technology | Primary Responsibilities |
|---------|------|------------|---------------------------|
| **Frontend** | `4200` | AngularJS 1.8.3, HTML5, CSS3, TradingView Lightweight Charts, Chart.js | Terminal UI, dark theme, candlestick & volume charts, search autocomplete, watchlist state |
| **API Gateway** | `3000` | Node.js, Express.js | Reverse proxy, request aggregation, memory TTL cache, rate-limit protection, error normalization |
| **Backend** | `8080` | Java 21, Spring Boot 3.4.1, Reactive Netty WebClient | External Alpha Vantage client, quote & search provider, multi-period financial filings |
| **Analytics** | `8000` | Python 3.12, FastAPI, NumPy | Quantitative technical indicators (SMA, EMA, RSI, MACD, Bollinger Bands), returns, volatility, max drawdown |

---

## 🌐 Global Market Equities Support

The system preserves provider ticker formats exactly across international exchanges:

| Test Ticker | Company Name | Exchange | Country | Currency |
|-------------|--------------|----------|---------|----------|
| `IBM` | International Business Machines Corp | NYSE | United States | USD |
| `TSCO.LON` | Tesco PLC | LSE | United Kingdom | GBX |
| `SHOP.TRT` | Shopify Inc | TSX | Canada | CAD |
| `GPV.TRV` | GreenPower Motor Company Inc | TSXV | Canada | CAD |
| `MBG.DEX` | Mercedes-Benz Group AG | DAX / XETRA | Germany | EUR |
| `RELIANCE.BSE` | Reliance Industries Limited | BSE | India | INR |
| `600104.SHH` | SAIC Motor Corporation Limited | SSE | China | CNY |
| `000002.SHZ` | China Vanke Co Ltd | SZSE | China | CNY |

---

## ⚡ Quick Start

### Start all services simultaneously

```bash
chmod +x scripts/start-all.sh
./scripts/start-all.sh
```

Then open **`http://localhost:4200`** in your browser.

### Starting services individually:

1. **Spring Boot Backend**:
   ```bash
   cd backend
   export MONGODB_URI="mongodb+srv://<Atlas-user>:<Atlas-password>@<cluster-host>/?retryWrites=true&w=majority"
   export JWT_SECRET="<a private random value of at least 32 characters>"
   # For HTTPS deployments set SECURE_COOKIES=true; local HTTP keeps it false.
   export SECURE_COOKIES=false
   export ALPHA_VANTAGE_API_KEY="your_api_key_here"  # Optional: falls back gracefully if not set
   ./mvnw spring-boot:run
   ```

2. **Python FastAPI Analytics**:
   ```bash
   cd analytics
   source venv/bin/activate
   python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```

3. **Express.js Gateway**:
   ```bash
   cd gateway
   npm start
   ```

4. **AngularJS Frontend**:
   ```bash
   cd frontend
   npx http-server . -p 4200 -c-1 --cors
   ```

---

## 🔍 Features & Modules

1. **Global Market Dashboard (`#/`)**:
   - Live surveillance of international benchmark equities.
   - Quick reference symbol chips for single-click navigation.
   - Top watchlist items preview with latest prices.
   - Session-based recently viewed equities.
   - Real-time data freshness timestamps.

2. **Global Stock Explorer (`#/explorer`)**:
   - SYMBOL_SEARCH with autocomplete and keyword matching.
   - International exchange & country region filtering.
   - Match score and instrument verification.
   - One-click watchlist addition.

3. **Stock Detail & Interactive Terminal (`#/stock/:symbol`)**:
   - Real-time quote banner (Price, Day Change, Change %, Volume, Market Cap).
   - High-performance **TradingView Lightweight Candlestick Chart** with volume histogram.
   - Date range selector: `1M`, `3M`, `6M`, `1Y`, `ALL`.
   - Tabbed navigation between Chart, Fundamentals, and Technical Analysis.

4. **Company Fundamentals (`#/fundamentals/:symbol`)**:
   - Valuation & operational ratios: Market Cap, P/E, P/B, PEG, Diluted EPS, ROE, Margins, Beta.
   - Tabbed financial statements: **Income Statement**, **Balance Sheet**, **Cash Flow**, **Earnings**.
   - **Annual** vs. **Quarterly** reporting period toggle.
   - Local statutory currency reporting with missing metrics tagged as *Unavailable*.

5. **Technical Analysis & Quantitative Models (`#/technical/:symbol`)**:
   - Computed via Python FastAPI and NumPy:
     - Simple Moving Average (SMA)
     - Exponential Moving Average (EMA)
     - Relative Strength Index (RSI 14) with overbought (>70) and oversold (<30) detection
     - Moving Average Convergence Divergence (MACD 12, 26, 9) with Signal line and Histogram
     - Bollinger Bands (20-period, 2.0 std dev)
     - Cumulative and daily percentage returns
     - Rolling and annualized volatility ($\sigma$)
     - Maximum drawdown percentage and peak date identification
   - Visualized with interactive Chart.js oscillator charts.

6. **Personal Watchlist (`#/watchlist`)**:
   - Interactive watchlist persisted in browser local storage.
   - Grouping modes: **Flat List**, **By Exchange**, **By Country**.
   - Dynamic real-time quote refresh.

7. **Multi-Stock Comparison (`#/compare`)**:
   - Benchmark 2 to 4 global equities side-by-side.
   - Normalized cumulative percentage return trajectories on a unified Chart.js canvas.
   - Cross-border fundamental ratio matrix with currency awareness.

---

## 🛡 API Reliability & Database

- **MongoDB Atlas**: Spring Data MongoDB stores users, preferences, watchlists, alerts, saved comparisons, recently viewed items, and revoked JWTs in the `equitylens` database. User-owned records are queried using the authenticated user's database ID.
- **Secrets**: Set `MONGODB_URI` and `JWT_SECRET` in the backend process environment. Keep both values out of source control and frontend code. `JWT_SECRET` must contain at least 32 characters. Set `SECURE_COOKIES=true` behind HTTPS; keep it false for local HTTP.
- **Authentication API**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, and `POST /api/auth/logout`. JWTs are carried in an HttpOnly cookie; state-changing requests include the CSRF token.
- **Watchlist API**: Authenticated `GET /api/watchlists`, `GET /api/watchlists/{name}`, `PUT /api/watchlists/{name}`, and `DELETE /api/watchlists/{name}`. The JWT cookie supplies the authenticated user identity.
- **Connection check**: `GET /api/health` returns a `database` field and runs a MongoDB ping.
- **Rate-Limit Defense**:
  - Alpha Vantage free-tier limit of 25 requests/day is actively guarded.
  - Gateway-level in-memory TTL caching prevents duplicate outbound calls.
  - Backend `MockDataFixtures` provides fallback data for the 8 reference symbols when quotas are exhausted or keys are omitted.
  - Error boundaries detect `Note`, `Information`, and `Error Message` before parsing.

---

## 🧪 Testing

Run backend tests:
```bash
cd backend && ./mvnw test
```

Run gateway integration tests (uses local mock upstreams):
```bash
cd gateway && npm test
```

Build the production frontend:
```bash
cd frontend && npm ci && npm run build
```

See [deployment instructions](DEPLOYMENT.md) for Render, Vercel, and the post-deployment smoke checks.
