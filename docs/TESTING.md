# Testing Strategy & Execution Guide — Armoniq API

This document establishes the testing architecture, conventions, tools, environments, and guidelines for the **Armoniq API** backend (NestJS 11 + Mongoose 9 + TypeScript).

---

## 1. Testing Pyramid & Philosophy

Armoniq API implements a multi-tier testing strategy adhering to the classic Testing Pyramid. Each layer serves a dedicated purpose with clear isolation boundaries:

```
          / \
         /   \      E2E Tests (End-to-End API Workflows)
        / E2E \     - Supertest + In-Memory MongoDB + Full Nest Application
       /-------\
      /         \   Integration Tests (Repository & Service Persistence)
     /   INT     \  - Real MongoDB queries, indices, schemas, and transactions
    /-------------\
   /               \  Unit Tests (Controllers, Services, Utilities, Guards, Filters)
  /      UNIT       \ - Isolated business logic, fast execution, mocked dependencies
 /-------------------\
```

| Layer | Scope | Tooling | Execution Speed | DB Dependency |
| :--- | :--- | :--- | :--- | :--- |
| **Unit** | Isolated classes, handlers, math, validation, and domain logic | Vitest + SWC + Mocked Dependencies | Lightning Fast (< 10ms per test) | In-Memory Mocks |
| **Integration** | Repositories, Mongoose schemas, unique indexes, database operations | Vitest + MongoDB Memory Server / Testcontainers | Fast (~ 1-2s per suite) | Real In-Memory MongoDB |
| **End-to-End (E2E)** | Complete HTTP request lifecycle (Guards -> Interceptors -> Controllers -> DB) | Supertest + TestAppHelper + In-Memory MongoDB | Realistic (~ 2-3s per suite) | Real In-Memory MongoDB |

---

## 2. Tools & Technology Stack

- **Test Runner:** [Vitest](https://vitest.dev/) (v4+) — Native ESM, blazing-fast SWC transformation, watch mode, thread pooling.
- **Compiler/Transformer:** `@swc/core` & `unplugin-swc` — High-performance TypeScript and decorator transpilation.
- **HTTP Assertion:** [Supertest](https://github.com/ladjs/supertest) — Fluent HTTP request assertions for NestJS HTTP servers.
- **Isolated MongoDB Engines:**
  - **MongoDB Memory Server** (`mongodb-memory-server`): Spawns an ephemeral binary in memory, perfect for rapid local development and automated CI.
  - **Testcontainers** (`@testcontainers/mongodb`): Docker-based containerized MongoDB for true production parity in CI pipelines with Docker daemon.
- **Coverage Tool:** Vitest Coverage v8 (`@vitest/coverage-v8`).

---

## 3. Directory Layout & File Conventions

All test files are organized under the root `/test` directory:

```
api/
├── test/
│   ├── helpers/
│   │   ├── mongo-memory.helper.ts       # Central lifecycle manager for MongoMemoryServer
│   │   ├── testcontainers.helper.ts     # Central manager for Docker Testcontainers MongoDB
│   │   └── test-app.helper.ts           # Factory for NestJS test applications & auth tokens
│   ├── unit/                            # Unit tests (*.spec.ts)
│   │   ├── addresses/
│   │   ├── auth/
│   │   ├── banners/
│   │   ├── blog/
│   │   ├── cart/
│   │   ├── categories/
│   │   ├── favorites/
│   │   ├── filters/
│   │   ├── integrations/
│   │   ├── interceptors/
│   │   ├── media/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── products/
│   │   ├── reviews/
│   │   ├── slides/
│   │   ├── store-settings/
│   │   ├── users/
│   │   └── utils/
│   ├── integration/                     # Integration tests (*.int-spec.ts)
│   │   ├── database/
│   │   │   └── mongo-environment.int-spec.ts
│   │   ├── repositories/
│   │   │   ├── cart.repository.int-spec.ts
│   │   │   ├── order.repository.int-spec.ts
│   │   │   ├── product.repository.int-spec.ts
│   │   │   └── user.repository.int-spec.ts
│   │   └── services/
│   │       └── auth-persistence.int-spec.ts
│   └── e2e/                             # End-to-end tests (*.e2e-spec.ts)
│       ├── auth.e2e-spec.ts             # Auth registration, cookie rotation, profile, logout
│       ├── categories.e2e-spec.ts       # RBAC category & subcategory management
│       ├── orders.e2e-spec.ts           # Cart checkout, COD payment, tracking workflow
│       └── products.e2e-spec.ts         # Catalog search, filtering, and stock updates
├── vitest.config.mjs                    # Vitest configuration with path aliases & SWC
```

### Naming Conventions:
- **Unit Tests:** `<name>.spec.ts`
- **Integration Tests:** `<name>.int-spec.ts`
- **E2E Tests:** `<name>.e2e-spec.ts`

---

## 4. Test Environments

### 4.1 In-Memory MongoDB (`MongoMemoryTestHelper`)
Located in `test/helpers/mongo-memory.helper.ts`.
- Automatically starts a local `mongod` binary on an open loopback port.
- Provides `MongoMemoryTestHelper.start()`, `clearDatabase()`, and `stop()`.
- Guarantees zero data leaks between test runs.
- **Zero Configuration:** No external database or Docker container required.

```typescript
import { MongoMemoryTestHelper } from '../helpers/mongo-memory.helper';

beforeAll(async () => {
  await MongoMemoryTestHelper.start();
});

afterAll(async () => {
  await MongoMemoryTestHelper.stop();
});

beforeEach(async () => {
  await MongoMemoryTestHelper.clearDatabase();
});
```

### 4.2 Testcontainers Helper (`TestcontainersMongoHelper`)
Located in `test/helpers/testcontainers.helper.ts`.
- Intended for environments with Docker available.
- Spawns a real `mongo:7.0` container instance.
- Safely degrades with clear error messaging if Docker is not running.

### 4.3 NestJS E2E Test Application (`TestAppHelper`)
Located in `test/helpers/test-app.helper.ts`.
- Bootstraps the full `AppModule` overriding `MongoConnection` with the in-memory URI.
- Disables throttling (`ThrottlerGuard`) to prevent transient `429 Too Many Requests` during fast test execution.
- Enables validation pipes, versioning (`/api/v1`), cookie parser, and standard filters.
- Provides `TestAppHelper.generateToken(app, userId)` for creating signed admin/client JWTs without calling login endpoints.

---

## 5. Execution Commands

All testing tasks are mapped to `pnpm` scripts in `package.json`:

```bash
# 1. Run all unit tests (730+ tests, fast execution)
pnpm test:unit

# 2. Run integration tests (real MongoDB in-memory)
pnpm test:integration

# 3. Run end-to-end API tests (HTTP routes, auth cookies, full workflows)
pnpm test:e2e

# 4. Run all test suites combined
pnpm test:all

# 5. Run test coverage report
pnpm test:coverage

# 6. Interactive test watcher mode
pnpm test:watch
```

---

## 6. Coverage Goals & Quality Standards

Armoniq enforces rigorous test coverage standards across all domains:

- **Target Coverage:** $\ge 80\%$ across Statements, Branches, Functions, and Lines.
- **Critical Paths Target:** $100\%$ on Authentication, Payments (Wompi & Cash on Delivery), Cart totals, and Order state transitions.
- **Coverage Exclusions:** DTOs, interfaces, constants, Swagger configuration, seed scripts, and main entry point (`src/main.ts`).

---

## 7. Writing New Tests: Practical Examples

### 7.1 Writing a Unit Test (Isolated with Mocks)
```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProductsService } from '../../../src/services/products.service';
import { ProductRepository } from '../../../src/repositories/product.repository';

describe('ProductsService', () => {
  let service: ProductsService;
  let mockRepo: Partial<ProductRepository>;

  beforeEach(() => {
    mockRepo = {
      findById: vi.fn(),
      create: vi.fn(),
    };
    service = new ProductsService(mockRepo as ProductRepository);
  });

  it('should return product when found', async () => {
    mockRepo.findById = vi.fn().mockResolvedValue({ id: '123', name: 'Guitar' });
    const result = await service.findById('123');
    expect(result.name).toBe('Guitar');
  });
});
```

### 7.2 Writing an Integration Test (Real Mongoose Repository)
```typescript
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryTestHelper } from '../../helpers/mongo-memory.helper';
import { ProductRepository } from '../../../src/repositories/product.repository';
import { Product, ProductSchema } from '../../../src/database/schemas/product.schema';

describe('ProductRepository (Integration)', () => {
  let repository: ProductRepository;

  beforeAll(async () => {
    await MongoMemoryTestHelper.start();
    const model = mongoose.models.Product || mongoose.model<Product>('Product', ProductSchema);
    repository = new ProductRepository(model);
  });

  afterAll(async () => {
    await MongoMemoryTestHelper.stop();
  });

  afterEach(async () => {
    await MongoMemoryTestHelper.clearDatabase();
  });

  it('should persist and query products', async () => {
    const item = await repository.create({ name: 'Drums', slug: 'drums', price: 500, stock: 2, categoryId: new mongoose.Types.ObjectId().toString() });
    expect(item.id).toBeDefined();
  });
});
```

### 7.3 Writing an E2E Test (Supertest + Real Nest App)
```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { MongoMemoryTestHelper } from '../helpers/mongo-memory.helper';
import { TestAppHelper } from '../helpers/test-app.helper';

describe('Health E2E', () => {
  let app: any;

  beforeAll(async () => {
    const uri = await MongoMemoryTestHelper.start();
    app = await TestAppHelper.create(uri);
  });

  afterAll(async () => {
    await app.close();
    await MongoMemoryTestHelper.stop();
  });

  it('GET /api/v1/health returns 200', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(res.body.status).toBe('ok');
  });
});
```

---

## 8. Continuous Integration (CI)

In CI workflows (such as GitHub Actions):
1. **Lint & Typecheck:** Run `pnpm lint` and `pnpm typecheck` to prevent runtime regressions.
2. **Unit Tests:** Run `pnpm test:unit` in parallel threads.
3. **Integration & E2E Tests:** Execute against isolated MongoDB instances created dynamically on runner nodes.
4. **Build Verification:** Run `pnpm build` to verify clean production distribution output.
