# Armoniq API - Security & Hardening Architecture

## 1. Overview & Security Philosophy

The Armoniq API implements defense-in-depth principles across all application layers to safeguard sensitive customer data, musical instrument inventory, financial transactions, and administrative operations. 

Security controls are enforced at:
- **Transport Layer**: Strict TLS/HSTS and secure HTTP response headers.
- **Network / Gateway Layer**: Named rate limiting profiles, CORS origin whitelisting, and DoS mitigation.
- **Application / Presentation Layer**: Global DTO validation pipes, NoSQL injection stripping, and Helmet protection.
- **Authentication Layer**: OWASP-recommended Argon2id password hashing, timing-attack mitigation, brute-force lockout, and dual-token rotation with secure HTTP-only cookies.
- **Authorization Layer**: Strict Role-Based Access Control (RBAC) and explicit resource ownership verification.
- **Data Layer**: Isolated MongoDB tenants, encrypted credentials, and cryptographic integrity verification.

---

## 2. Authentication & Credential Architecture

### 2.1 Password Hashing with Argon2id
Passwords are never stored in plaintext or with deprecated algorithms (MD5, SHA1, plain bcrypt). Armoniq uses **Argon2id**, the winner of the Password Hashing Competition (PHC) and the OWASP-recommended algorithm for resistance against GPU/ASIC cracking and side-channel timing attacks.

- **Type**: `argon2id` (v=19)
- **Memory Cost**: `65536 KB` (64 MiB)
- **Time Cost**: `3 iterations`
- **Parallelism**: `4 threads`
- **Test Mode Optimization**: Automatically scales down in CI/test environments (`4096 KB`, 1 iteration) to preserve sub-second test execution while keeping production cryptographically hardened.

### 2.2 Timing Attack Defense
When an authentication attempt references a non-existent email address, traditional systems return immediately, leaking account existence via execution time differences.

Armoniq eliminates user enumeration by executing a synthetic constant-time dummy verification (`dummyVerifyPassword`) when the user is not found. The response latency of a non-existent user is computationally indistinguishable from an incorrect password for an existing user.

### 2.3 Dual-Token Lifecycle & Rotation
Authentication utilizes dual tokens:
1. **Access Token (JWT)**:
   - Stateless, cryptographically signed with HMAC-SHA256 (`JWT_ACCESS_SECRET`).
   - Short lifespan: `15 minutes` (900 seconds).
   - Contains minimal claims (`sub: userId`, `role: UserRole`).
2. **Refresh Token (Opaque Hash in DB)**:
   - Cryptographically random 64-byte token.
   - Long lifespan: `7 days` (604,800 seconds).
   - The token hash is stored in MongoDB (`refresh_tokens` collection) using Argon2id.
   - **Single-Use Rotation**: On every `/api/v1/auth/refresh` request, the presented token is immediately revoked and replaced by a new token pair. If a revoked token is ever presented, the token family is flagged as compromised.

### 2.4 Secure Cookie Storage
Tokens are delivered via HTTP cookies to prevent Cross-Site Scripting (XSS) token extraction:
- `HttpOnly: true` (Inaccessible to `document.cookie` or client-side JavaScript).
- `Secure: true` in production (Transmitted only over HTTPS).
- `SameSite: 'lax'` (Guards against Cross-Site Request Forgery while allowing safe top-level navigations).
- `Path: '/'` (Explicitly scoped).

### 2.5 Brute-Force Lockout & Login Audit
All authentication attempts (successful and failed) are recorded in the `login_attempts` collection with IP address, user-agent, timestamp, and attempt reason.

- **Lockout Policy**: 5 failed login attempts within a 15-minute rolling window triggers an automatic account lockout.
- **Mitigation Response**: `429 Too Many Requests` with message: `"Account temporarily locked due to multiple failed login attempts. Please try again in 15 minutes."`
- **Reason Tracking**: `INVALID_CREDENTIALS`, `USER_NOT_FOUND`, `ACCOUNT_DISABLED`, `EMAIL_NOT_VERIFIED`, `RATE_LIMITED`.

---

## 3. Authorization & Access Control (RBAC)

Armoniq uses a role hierarchy defined in `UserRole`:
- `CUSTOMER`: Default role for registered shoppers. Access restricted to personal profile, addresses, cart, orders, and public catalog reviews.
- `ADMIN`: Store operations staff. Access to product management, category management, order fulfillment, banners, slides, and blog posts.
- `SUPER_ADMIN`: System administrators. Access to store settings, user role assignment, and financial audit logs.

### Enforcement Mechanism
- **`JwtAuthGuard`**: Validates JWT signature, expiration, and user account status (`isActive`, `isEmailVerified`).
- **`RolesGuard`**: Evaluates metadata set by the `@Roles(...)` decorator against `user.role`.
- **Resource Ownership Verification**: Even with a valid token, endpoints verifying personal data (e.g., `GET /orders/:id`, `PATCH /cart`, `DELETE /addresses/:id`) enforce `order.userId.toString() === currentUser.id` to prevent Insecure Direct Object References (IDOR).

---

## 4. API Rate Limiting

The application employs `@nestjs/throttler` with tiered limit profiles:

| Profile Name | Window (TTL) | Max Requests | Target Routes |
| :--- | :--- | :--- | :--- |
| **`default`** | 60 seconds | 100 requests | General public & protected endpoints |
| **`auth`** | 60 seconds | 5 requests | `/auth/login`, `/auth/register`, `/auth/resend-verification` |
| **`passwordReset`** | 15 minutes (900s) | 3 requests | `/auth/forgot-password`, `/auth/reset-password` |

### Throttler Exemptions
- **`HealthController` (`/health`, `/health/live`, `/health/ready`)**: Decorated with `@SkipThrottle()` for Kubernetes and infrastructure health probes.
- **`PaymentsController` (`/payments/webhook/wompi`)**: Decorated with `@SkipThrottle()` to allow payment gateways to deliver concurrent asynchronous status callbacks without packet loss. Webhook authenticity is instead guaranteed cryptographically.

---

## 5. HTTP Security Headers

Helmet is configured to inject security headers according to current web standards:

| Header | Value / Policy | Purpose |
| :--- | :--- | :--- |
| **`X-Frame-Options`** | `DENY` | Prevents framing and clickjacking attacks. |
| **`X-Content-Type-Options`** | `nosniff` | Disables MIME type sniffing by browsers. |
| **`Strict-Transport-Security`** | `max-age=31536000; includeSubDomains; preload` | Enforces HTTPS connections for 1 year. |
| **`Referrer-Policy`** | `strict-origin-when-cross-origin` | Protects sensitive paths and query strings from referrer leakage. |
| **`Permissions-Policy`** | `camera=(), microphone=(), geolocation=(self)` | Restricts hardware access to authorized features. |
| **`Cross-Origin-Opener-Policy`** | `same-origin` | Isolates browsing contexts to prevent Spectre attacks. |
| **`Cross-Origin-Resource-Policy`** | `cross-origin` | Allows legitimate frontend applications to consume API assets. |
| **`X-Powered-By`** | *Removed* | Conceals Express / NestJS backend signature. |
| **`Content-Security-Policy`** | Restricted directives | Enforced in production (`default-src 'self'`). |

---

## 6. Input Validation & Injection Prevention

### 6.1 DTO Whitelisting
All incoming request payloads pass through NestJS `ValidationPipe`:
```ts
new ValidationPipe({
  whitelist: true,              // Strips undeclared properties automatically
  forbidNonWhitelisted: true,  // Rejects requests with unexpected fields (400 Bad Request)
  transform: true,              // Automatically coerces payloads to DTO class instances
  transformOptions: { enableImplicitConversion: true }
})
```

### 6.2 NoSQL Injection Sanitization
To prevent MongoDB operator injection (e.g. `{ "$gt": "" }` or `{ "$ne": null }`), the `MongoSanitizeMiddleware` recursively scans:
- `req.body`
- `req.query`
- `req.params`

Any object property starting with `$` or containing `.` is automatically stripped before reaching controllers or Mongoose repositories.

### 6.3 Cryptographic Webhook Integrity
External webhooks from Wompi are verified using SHA-256 HMAC integrity signatures:
1. Concatenate event properties specified in `event.signature.properties`.
2. Append `WOMPI_EVENTS_SECRET`.
3. Compute SHA-256 checksum and compare against `event.signature.checksum`.
4. Discard invalid or unsigned payloads with `400 Bad Request`.

---

## 7. Cross-Origin Resource Sharing (CORS)

Cross-Origin requests are strictly restricted:
- **Allowed Origins**: Configured dynamically via `FRONTEND_URLS` in `.env` (e.g., `http://localhost:3000,http://localhost:3001,https://armoniq.izzyverse.com`).
- **Credentials Support**: `credentials: true` enables authenticated cookie transmission.
- **Allowed HTTP Methods**: `GET, POST, PUT, PATCH, DELETE, OPTIONS`.
- **Allowed Headers**: `Content-Type, Authorization`.

---

## 8. Secrets Management & Environment Hygiene

- **Configuration Isolation**: All secrets are managed via `@nestjs/config` and validated at startup using `class-validator` in `src/config/env.validation.ts`.
- **Source Control Safety**: `.env` and `.env.local` files are strictly excluded via `.gitignore`.
- **Entropy Standards**:
  - `JWT_ACCESS_SECRET`: Minimum 32 characters high entropy.
  - `JWT_REFRESH_SECRET`: Minimum 32 characters high entropy.
  - `WOMPI_INTEGRITY_SECRET` & `WOMPI_EVENTS_SECRET`: Cryptographically strong keys provided by payment partner.
- **Graceful Test Fallbacks**: In CI pipelines where external secrets are not mounted, safe deterministic fallback tokens are scoped strictly to `NODE_ENV === 'test'`.

---

## 9. Vulnerability Disclosure & Security Inquiries

If you discover a security vulnerability within the Armoniq API:
1. **Do not** file a public GitHub issue.
2. Contact the security team at `security@armoniq.com` or Izzyverse infrastructure team.
3. Include detailed steps to reproduce, sample payload, and estimated impact.
4. We acknowledge reports within 24 hours and provide remediation timelines within 72 hours.
