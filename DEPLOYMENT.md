# Deploy EquityLens on Render and Vercel

The frontend runs on Vercel. Render runs three services: Java backend, Python analytics, and Node gateway. MongoDB Atlas stores accounts and preferences.

## Current deployment (28 November 2026)

- Website: https://equitylens-indol.vercel.app
- Platform health: https://equitylens-indol.vercel.app/api/health/all
- Render services: [backend](https://dashboard.render.com/web/srv-dc5ctvc9v7es73a3r6a0), [analytics](https://dashboard.render.com/web/srv-dc5ctvc9v7es73a3r69g), [gateway](https://dashboard.render.com/web/srv-dc5dis15efls73f4f010)
- Source: https://github.com/soham2006patil-arch/EquityLens (`main`)

The public website and platform health endpoint returned HTTP 200. The health response reported gateway, analytics, and backend UP; the backend reported MongoDB UP. IBM symbol search, the CSRF cookie, and unauthenticated account protection also responded as expected. Interactive browser and device checks remain to be done. The Render Blueprint has automatic infrastructure sync disabled, so changes to `render.yaml` require a manual Blueprint plan and approval. Code pushes still use each service's Git auto-deploy setting.

## 1. Put the project in a Git repository

The repository is already on GitHub. For a new installation, create and push a Git repository before importing it into Render/Vercel. Include both package-lock.json files, render.yaml, and frontend/vercel.json. Do not commit .env files, node_modules, backend/target, or frontend/dist. Example environment files contain placeholders only.

## 2. Deploy Render services

Import the repository as a Render Blueprint using the root `render.yaml`. It creates:

| Service | Directory | Runtime | Health check |
| --- | --- | --- | --- |
| equitylens-backend | backend | Docker / Java 21 | /api/health |
| equitylens-analytics | analytics | Python 3.12 | /api/health |
| equitylens-gateway | gateway | Node 22 | /api/health |

Supply these prompted values:

- Backend `MONGODB_URI`: your Atlas connection URI. The application uses the `equitylens` database. URL-encode special characters in the database password and allow the backend's Render outbound IP ranges in Atlas Network Access.
- Backend `ALPHA_VANTAGE_API_KEY`: your provider key. `your_api_key` intentionally enables existing fallback/demo behavior; use a valid key for provider data. Existing fallback fixtures are not live prices.
- Gateway `CORS_ORIGINS`: the exact Vercel production origin, such as `https://your-project.vercel.app` (no trailing slash). Comma-separate any custom domains. You can update this once Vercel assigns the domain.

Render generates `JWT_SECRET`; keep it stable across deployments or existing logins will expire. `SECURE_COOKIES=true` is already configured. The gateway's upstream URLs are linked automatically to the backend and analytics service URLs. Do not copy backend secrets into Vercel.

The Blueprint selects free instances. Render free services spin down when idle; waking multiple services can exceed the app's request timeouts. For reliable production response times, select always-on paid instances for all three services before launch. Review the current plan limits and pricing yourself before provisioning. All three services are public web services in this starter configuration; account endpoints still require authentication/CSRF.

Wait for each service's `/api/health` to return HTTP 200. The backend check includes MongoDB connectivity. Then verify the gateway's `/api/health/all` returns HTTP 200 with `status: UP` and all services UP.

## 3. Deploy Vercel

1. Confirm the gateway origin in `frontend/vercel.json` matches the Render gateway service. Keep `/api/:path*` on the destination. Commit any change.
2. Import the same repository into Vercel with **Root Directory: frontend** and **Framework Preset: Other**.
3. Use Node **22.x**. The checked-in config sets install to `npm ci`, build to `npm run build`, and output to `dist`.
4. Deploy, then set the gateway's `CORS_ORIGINS` to the assigned Vercel origin if it changed.

The production browser calls `/api` on its own origin. Vercel proxies those calls to Render, preserving the same-origin cookie flow. Keep this architecture: directly calling an unrelated Render origin from the browser would require different cookie/CSRF handling and can fail under third-party cookie restrictions. Authentication and preference responses have `Cache-Control: no-store`.

The UI uses hash routes (`/#/explorer`), so it does not need an all-path SPA rewrite. The production build copies only the HTML, app, assets, and required vendor libraries into `dist`.

## 4. Verify the deployed site

- Open `https://YOUR-VERCEL-DOMAIN/api/health/all`: HTTP 200, all services UP.
- Register a test account, log out, log in, refresh, change a preference, refresh again, then log out. Confirm protected pages no longer show the signed-in user.
- Search for IBM, open its chart, fundamentals and technical analysis. Compare two symbols and test watchlist actions.
- Test dashboard, explorer, stock detail, comparison, settings, login and registration at widths 320, 375, 390, 768, 1024, and 1440 pixels. Check portrait/landscape and 200% browser zoom.
- On an actual iPhone/Safari and Android/Chrome, verify menu opening/closing, search, chart gestures, horizontally scrolling tables/tabs, and login persistence. The page itself should not require sideways scrolling.
- Test the same flows on laptop Chrome/Firefox/Safari as applicable. Confirm no missing assets or JavaScript errors in developer tools.

Local checks completed during preparation: production frontend build; backend clean verification (18 tests); gateway mock-upstream integration tests (3 tests); analytics app import and four calculation smoke checks; JavaScript syntax and bundled asset checks. Automated visual browser QA was unavailable because the browser access host could not be reached. Atlas connectivity and the hosted service health checks have since passed. Interactive registration, login, preferences, and actual device rendering still require the above checks.

## Local development

Continue using the existing four-service startup workflow. `localhost` and `127.0.0.1` frontend URLs use port 3000 for the gateway; hosted URLs use same-origin `/api`. If using 127.0.0.1 instead of localhost, add `http://127.0.0.1:4200` to local gateway `CORS_ORIGINS`. Secure cookies must be false for local HTTP and true on hosted HTTPS.

References: [Render Blueprint specification](https://render.com/docs/blueprint-spec), [Vercel external rewrites](https://vercel.com/docs/routing/rewrites), [Render free service limits](https://render.com/docs/free).
