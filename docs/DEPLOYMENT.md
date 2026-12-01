# Armoniq API - Deployment & Production Operations Guide

## 1. Overview

This document details local setup, environment configuration, production build verification, CI/CD automation, free-tier cloud deployment on **Render**, Docker containerization, health monitoring, and troubleshooting for the **Armoniq API** (NestJS + MongoDB Atlas).

---

## 2. Local Development Setup

### Prerequisites
- **Node.js**: `>= 22.0.0` (recommended: Node `24 LTS`)
- **pnpm**: `>= 10.0.0` (managed via `corepack enable`)
- **MongoDB Atlas** cluster (or local MongoDB instance)

### Steps
```bash
# 1. Install dependencies
pnpm install --frozen-lockfile

# 2. Configure local environment variables
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secrets, Cloudinary, Wompi, Resend, and Google Maps credentials

# 3. Populate sample database records (optional for local testing)
pnpm seed

# 4. Run development server with hot-reload
pnpm start:dev
```

The API listens on `http://localhost:4000/api/v1` and Swagger UI is exposed at `http://localhost:4000/docs`.

---

## 3. Environment Variables Reference

All variables are validated at startup via `src/config/env.validation.ts`.

### Core Application
| Variable | Required | Default | Production Recommendation | Description |
| :--- | :---: | :--- | :--- | :--- |
| `NODE_ENV` | Yes | `development` | `production` | Runtime environment (`development`, `staging`, `production`, `test`) |
| `PORT` | No | `4000` | *(Assigned by Render)* | HTTP listening port (bound to `0.0.0.0`) |
| `API_PREFIX` | No | `api` | `api` | Global API route prefix |
| `APP_VERSION` | No | `1.0.0` | `1.0.0` | Semantic version exposed in `/api/v1/health` |
| `FRONTEND_URLS` | Yes | `http://localhost:3000,http://localhost:3001` | `https://your-storefront.vercel.app,https://your-admin.vercel.app` | Comma-separated CORS allowlist |
| `TRUST_PROXY` | No | `true` in prod, `false` in dev | `true` | Enables Express `trust proxy` behind Render/PaaS load balancers (required for real client IP in rate limiting and `Secure` cookies) |
| `LOG_LEVEL` | No | `log` in prod, `debug` in dev | `log` | NestJS log verbosity (`error`, `warn`, `log`, `debug`, `verbose`) |
| `SWAGGER_ENABLED` | No | `false` in prod, `true` in dev | `true` (portfolio) or `false` (strict prod) | Explicitly toggles Swagger UI at `/docs` |

### Database & Authentication
| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `MONGODB_URI` | Yes | — | MongoDB Atlas SRV connection string |
| `JWT_ACCESS_SECRET` | Yes | — | High-entropy secret (32+ chars) for signing access JWTs |
| `JWT_REFRESH_SECRET` | Yes | — | High-entropy secret (32+ chars) for signing refresh JWTs |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m` | Access token TTL |
| `JWT_REFRESH_EXPIRES_IN` | No | `30d` | Refresh token TTL |

### External Integrations
| Variable | Required | Description |
| :--- | :---: | :--- |
| `CLOUDINARY_CLOUD_NAME` | Optional* | Cloudinary account cloud name for media uploads |
| `CLOUDINARY_API_KEY` | Optional* | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional* | Cloudinary API secret |
| `WOMPI_PUBLIC_KEY` | Optional* | Wompi Sandbox/Production public key (`pub_test_...`) |
| `WOMPI_PRIVATE_KEY` | Optional* | Wompi private key (`prv_test_...`) |
| `WOMPI_BASE_URL` | No | Default: `https://sandbox.wompi.co/v1` |
| `WOMPI_EVENTS_SECRET` | Optional* | Wompi webhook signature verification secret |
| `WOMPI_INTEGRITY_SECRET` | Optional* | Wompi checkout integrity signature secret |
| `RESEND_API_KEY` | Optional* | Resend API key for transactional emails (disabled cleanly if unset) |
| `MAIL_FROM` | No | Sender address (default: `noreply@armoniq.com`) |
| `MAIL_FROM_NAME` | No | Sender display name (default: `Armoniq`) |
| `GOOGLE_MAPS_API_KEY` | Optional* | Google Maps Geocoding & Places API key |
| `SWAGGER_TITLE` | No | Swagger document title |
| `SWAGGER_DESCRIPTION` | No | Swagger document description |
| `SWAGGER_VERSION` | No | Swagger spec version |

*\*Optional at startup: the API boots cleanly without crashing if third-party keys are omitted, disabling only the affected integration until configured.*

---

## 4. Build Process & Quality Verification

Before promoting any release, execute the full verification suite:

```bash
# 1. Static code analysis & formatting check
pnpm lint
pnpm format:check

# 2. TypeScript compilation verification
pnpm typecheck

# 3. Automated test suites
pnpm test:coverage       # Unit tests + >=80% coverage thresholds + lcov.info
pnpm test:integration    # Repository & persistence tests (MongoDB Memory Server)
pnpm test:e2e            # End-to-end HTTP workflows

# 4. Production bundle build
pnpm build

# 5. Start compiled production bundle
pnpm start:prod
```

---

## 5. Production Configuration Highlights

- **Network Binding (`0.0.0.0`)**: `src/main.ts` binds explicitly to `0.0.0.0` on `process.env.PORT` for container and PaaS health probes.
- **Reverse Proxy Support**: `app.set('trust proxy', 1)` activates when `TRUST_PROXY=true` (default in production), ensuring accurate IP extraction for `@nestjs/throttler`, login audit trails, and HTTPS cookie flags.
- **Graceful Shutdown**: `app.enableShutdownHooks()` handles `SIGTERM`/`SIGINT` signals from Render or Kubernetes to close active HTTP requests and MongoDB connections cleanly.
- **Structured Logging**: `LoggingInterceptor` attaches an `X-Request-Id` correlation header to every response and emits single-line JSON log entries in production (`{ requestId, method, url, statusCode, durationMs, ip }`) without leaking `Authorization` headers, cookies, or request bodies.
- **Security Hardening**: Helmet headers (HSTS, `X-Frame-Options: DENY`, `nosniff`, `Permissions-Policy`, CSP when Swagger is disabled), `MongoSanitizeMiddleware`, strict DTO whitelisting, Argon2id password hashing, and tiered rate limiting. See [SECURITY.md](./SECURITY.md) for full details.

---

## 6. Deploying to Render (Free Tier)

The repository includes an Infrastructure-as-Code Render Blueprint at `render.yaml`.

### Option A: Blueprint Deploy (Recommended)
1. Push your repository to GitHub (`main` branch).
2. Sign in to [Render](https://render.com) with GitHub.
3. Click **New + → Blueprint** and select the `Armoniq-api` repository.
4. Render automatically reads `render.yaml` (`armoniq-api`, Node 24, Free plan, health check `/api/v1/health/live`).
5. Fill in the prompted `sync: false` environment variables (`MONGODB_URI`, `FRONTEND_URLS`, Cloudinary, Wompi, Resend, Google Maps). Render auto-generates `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` if left on auto-generate.
6. Click **Apply** and wait for the build to go **Live**.

### Option B: Manual Web Service Setup
1. In Render, click **New + → Web Service** and connect `Armoniq-api`.
2. Configure:
   - **Runtime**: `Node`
   - **Branch**: `main`
   - **Build Command**: `corepack enable && pnpm install --frozen-lockfile && pnpm build`
   - **Start Command**: `pnpm start:prod`
   - **Instance Type**: `Free`
   - **Health Check Path** (Advanced): `/api/v1/health/live`
3. Add all environment variables from Section 3 (`NODE_VERSION=24`, `NODE_ENV=production`, `TRUST_PROXY=true`, `MONGODB_URI`, etc.).
4. Click **Create Web Service**.

### MongoDB Atlas Network Access
Because Render Free Tier uses dynamic outbound IPs, allow access in **MongoDB Atlas → Network Access → Add IP Address → Allow Access From Anywhere (`0.0.0.0/0`)** (protected by strong MongoDB credentials and TLS).

### Keeping the Free Instance Warm (Cron-Job Keep-Alive)
Render's Free Tier spins down web services after **15 minutes of inactivity**, causing a ~30–50 second cold start on the next request. For portfolio demos, configure a free uptime ping:
1. Create a free account on [cron-job.org](https://cron-job.org) (or UptimeRobot).
2. Create a new cron job:
   - **URL**: `https://<your-service>.onrender.com/api/v1/health/live`
   - **Method**: `GET`
   - **Schedule**: Every **14 minutes** (`*/14 * * * *`)
3. Enable email alerts on failure to monitor uptime automatically.

---

## 7. Alternative Deployment with Docker

A production multi-stage `Dockerfile` is included in the repository root:

```bash
# Build production image
docker build -t armoniq-api:latest .

# Run container with environment file
docker run -d \
  --name armoniq-api \
  -p 4000:4000 \
  --env-file .env \
  -e NODE_ENV=production \
  armoniq-api:latest
```

The container runs as the non-root `node` user and includes a built-in Docker `HEALTHCHECK` probing `/api/v1/health/live`.

---

## 8. CI/CD Pipeline & Quality Gates

Every push and pull request to `main` triggers `.github/workflows/build.yml`:

1. **Install dependencies**: Validates `pnpm-lock.yaml` with `pnpm install --frozen-lockfile`.
2. **Lint**: Runs `pnpm lint` (ESLint + Prettier).
3. **Typecheck**: Runs `pnpm typecheck` (`tsc --noEmit`).
4. **Unit tests**: Runs `pnpm test:coverage` (enforces $\ge 80\%$ lines, statements, functions, and branches) and uploads coverage artifacts.
5. **Integration tests**: Runs `pnpm test:integration` against an isolated in-memory MongoDB.
6. **E2E API tests**: Runs `pnpm test:e2e` exercising full HTTP lifecycles and security headers.
7. **SonarCloud analysis**: Scans `src/` using `sonar-project.properties` and uploads `coverage/lcov.info`.
8. **Build**: Runs `pnpm build` and archives the `dist/` artifact.

---

## 9. API Monitoring & Health Endpoints

All health endpoints are excluded from rate limiting (`@SkipThrottle()`) and return standardized JSON payloads:

| Endpoint | Purpose | HTTP 200 | HTTP 503 |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/health/live` | Lightweight liveness probe for Render, Docker, Kubernetes, and keep-alive cron jobs (zero DB overhead) | Process is alive | Process unresponsive |
| `GET /api/v1/health/ready` | Readiness probe verifying active MongoDB ping latency | DB connected and responsive | DB disconnected or ping failed |
| `GET /api/v1/health` | Full diagnostic health report (`status`, `uptime`, `environment`, `version`, MongoDB latency, heap & RSS memory) | `ok` or `degraded` | `error` |

---

## 10. Troubleshooting

| Symptom | Likely Cause | Fix |
| :--- | :--- | :--- |
| Render deploy times out on port scan | App bound to `localhost` or wrong `PORT` | Verify `src/main.ts` listens on `process.env.PORT` with host `'0.0.0.0'` and Health Check Path is `/api/v1/health/live` |
| `MongooseServerSelectionError` in production | MongoDB Atlas blocks Render's outbound IP | Add `0.0.0.0/0` in MongoDB Atlas → Network Access |
| CORS blocked from storefront/admin | Missing origin or trailing slash in `FRONTEND_URLS` | Set exact origins without trailing slashes, e.g. `https://armoniq.vercel.app,https://admin-armoniq.vercel.app` |
| Cookies not saved cross-domain in browser | `NODE_ENV` not `production` or `TRUST_PROXY` disabled | Ensure `NODE_ENV=production` and `TRUST_PROXY=true` in Render env vars |
| Rate limiter blocking all users together | Express seeing proxy IP instead of client IP | Ensure `TRUST_PROXY=true` |
| Wompi webhook fails signature validation | Wrong `WOMPI_EVENTS_SECRET` or URL pointing to localhost | Set `WOMPI_EVENTS_SECRET` in Render and configure Wompi Events URL to `https://<your-service>.onrender.com/api/v1/payments/webhook/wompi` |
