# Armoniq REST API Documentation

Comprehensive technical specification and integration guide for the Armoniq RESTful ecommerce backend API.

---

## 1. Overview & Architecture

Armoniq provides a RESTful HTTP API built with NestJS, TypeScript, MongoDB Atlas (Mongoose), and Cloudinary. The API follows Richardson Maturity Model Level 3 principles by integrating **HATEOAS** (Hypermedia as the Engine of Application State), strict DTO-based input validation, centralized error handling, and dual-token JWT authentication.

### Core Specifications
- **Base URL:** `http://localhost:4000/api/v1` (configurable via `APP_PORT` and `API_PREFIX`)
- **API Versioning:** URI versioning (`/api/v1`)
- **Content Type:** `application/json; charset=utf-8`
- **Interactive Documentation (Swagger):** `http://localhost:4000/docs`
- **Security:** Helmet HTTP headers, CORS whitelisting, Throttler rate limiting (60s window / 10 req default, customized on sensitive endpoints).

---

## 2. API Conventions & Headers

### Standard Request Headers
| Header | Type | Description | Required |
|---|---|---|---|
| `Content-Type` | `string` | Must be `application/json` for mutation requests (`POST`, `PUT`, `PATCH`). | Yes (mutations) |
| `Authorization` | `string` | Bearer token formatted as `Bearer <access_token>`. | Protected endpoints |
| `Cookie` | `string` | Carries `refresh_token=<jwt>` for session rotation and logout. | Auth refresh/logout |

### Standard HTTP Status Codes
| Code | Meaning | Description |
|---|---|---|
| `200 OK` | Success | The request succeeded and payload is returned in response body. |
| `201 Created` | Resource Created | A new resource was successfully created (`POST`). |
| `204 No Content` | Success (No Body) | Action succeeded with no body returned. |
| `400 Bad Request` | Validation Error | Malformed request body, invalid data types, or domain rule violation. |
| `401 Unauthorized` | Authentication Failure | Missing, expired, or invalid JWT access token. |
| `403 Forbidden` | Authorization Failure | Authenticated user lacks required role permissions (`ADMIN` vs `CLIENT`). |
| `404 Not Found` | Resource Not Found | Target ID, slug, or route does not exist. |
| `409 Conflict` | State Conflict | Duplicate unique key (e.g., email already registered, item already in favorites). |
| `422 Unprocessable Entity` | Semantic Error | Valid syntax but invalid business semantics (e.g., insufficient stock). |
| `429 Too Many Requests` | Rate Limited | Throttling limit exceeded. |
| `500 Internal Server Error` | Unexpected Error | Centralized error handler captures and logs stack without leaking details. |
| `503 Service Unavailable` | Service Degraded | Health check probe reports database or integration connectivity failure. |

---

## 3. Standardized Response Structures

All API responses follow deterministic, strongly typed contracts for consistency across client applications.

### 3.1 Single Resource Response (with HATEOAS)
Single resource representations include domain attributes plus hypermedia navigation links under `_links`:

```json
{
  "id": "673f1234abcd5678ef012345",
  "name": "Fender Player Stratocaster Electric Guitar",
  "slug": "fender-player-stratocaster-electric-guitar",
  "sku": "FEN-STRAT-001",
  "price": 849.99,
  "stock": 14,
  "isActive": true,
  "isFeatured": true,
  "category": "673f1000abcd5678ef000001",
  "images": [
    {
      "url": "https://res.cloudinary.com/armoniq/image/upload/v1/products/strat-front.jpg",
      "publicId": "armoniq/products/strat-front",
      "isMain": true
    }
  ],
  "_links": {
    "self": {
      "href": "/api/v1/products/fender-player-stratocaster-electric-guitar",
      "rel": "self",
      "method": "GET",
      "title": "View product"
    },
    "update": {
      "href": "/api/v1/products/673f1234abcd5678ef012345",
      "rel": "update",
      "method": "PUT",
      "title": "Update product"
    },
    "delete": {
      "href": "/api/v1/products/673f1234abcd5678ef012345",
      "rel": "delete",
      "method": "DELETE",
      "title": "Delete product"
    },
    "category": {
      "href": "/api/v1/categories/673f1000abcd5678ef000001",
      "rel": "category",
      "method": "GET",
      "title": "Product category"
    },
    "reviews": {
      "href": "/api/v1/reviews/product/673f1234abcd5678ef012345",
      "rel": "reviews",
      "method": "GET",
      "title": "Product reviews"
    }
  }
}
```

### 3.2 Paginated Collection Response (`PaginatedResponseDto<T>`)
Collection endpoints return a standard wrapper containing `data`, `meta`, and collection-level `_links`:

```json
{
  "data": [
    {
      "id": "673f1234abcd5678ef012345",
      "name": "Fender Player Stratocaster",
      "slug": "fender-player-stratocaster",
      "price": 849.99,
      "_links": {
        "self": {
          "href": "/api/v1/products/fender-player-stratocaster",
          "rel": "self",
          "method": "GET"
        }
      }
    }
  ],
  "meta": {
    "page": 2,
    "limit": 10,
    "total": 45,
    "pages": 5,
    "hasNextPage": true,
    "hasPreviousPage": true
  },
  "_links": {
    "self": {
      "href": "/api/v1/products?page=2&limit=10",
      "rel": "self",
      "method": "GET",
      "title": "Current page"
    },
    "first": {
      "href": "/api/v1/products?page=1&limit=10",
      "rel": "first",
      "method": "GET",
      "title": "First page"
    },
    "prev": {
      "href": "/api/v1/products?page=1&limit=10",
      "rel": "prev",
      "method": "GET",
      "title": "Previous page"
    },
    "next": {
      "href": "/api/v1/products?page=3&limit=10",
      "rel": "next",
      "method": "GET",
      "title": "Next page"
    },
    "last": {
      "href": "/api/v1/products?page=5&limit=10",
      "rel": "last",
      "method": "GET",
      "title": "Last page"
    }
  }
}
```

### 3.3 Mutation / Action Response (`MessageResponseDto`)
Endpoints that perform mutations without returning a full entity return a confirmed status message:

```json
{
  "message": "Cart cleared successfully"
}
```

---

## 4. Centralized Error Handling

All uncaught exceptions and HTTP errors are intercepted by `HttpExceptionFilter` and formatted according to `ApiErrorResponse`.

### 4.1 Error Response Schema
```json
{
  "statusCode": 400,
  "timestamp": "2026-11-30T22:15:00.000Z",
  "path": "/api/v1/products",
  "error": "Bad Request",
  "message": "Validation failed",
  "errors": [
    "price must be a positive number",
    "name should not be empty"
  ]
}
```

### 4.2 Error Categories & Payload Examples

#### Validation Error (400 Bad Request)
Emitted by `ValidationPipe` with `whitelist: true, forbidNonWhitelisted: true, transform: true`:
```json
{
  "statusCode": 400,
  "timestamp": "2026-11-30T22:15:00.000Z",
  "path": "/api/v1/cart/items",
  "error": "Bad Request",
  "message": "Validation failed",
  "errors": [
    "quantity must not be less than 1",
    "productId must be a valid MongoDB ObjectId"
  ]
}
```

#### Authentication Error (401 Unauthorized)
Emitted when access token is missing, expired, or signature is invalid:
```json
{
  "statusCode": 401,
  "timestamp": "2026-11-30T22:15:00.000Z",
  "path": "/api/v1/orders/me",
  "error": "Unauthorized",
  "message": "Unauthorized"
}
```

#### Authorization Error (403 Forbidden)
Emitted when an authenticated user does not have required role (`CLIENT` attempting admin operations):
```json
{
  "statusCode": 403,
  "timestamp": "2026-11-30T22:15:00.000Z",
  "path": "/api/v1/orders/admin",
  "error": "Forbidden",
  "message": "Forbidden resource"
}
```

#### Resource Not Found (404 Not Found)
Emitted when an entity does not exist:
```json
{
  "statusCode": 404,
  "timestamp": "2026-11-30T22:15:00.000Z",
  "path": "/api/v1/products/gibson-les-paul-custom",
  "error": "Not Found",
  "message": "Product with slug \"gibson-les-paul-custom\" not found"
}
```

#### Conflict Error (409 Conflict)
Emitted on unique index violations:
```json
{
  "statusCode": 409,
  "timestamp": "2026-11-30T22:15:00.000Z",
  "path": "/api/v1/auth/register",
  "error": "Conflict",
  "message": "User with this email already exists"
}
```

#### Server Error (500 Internal Server Error)
Unhandled exceptions never leak database credentials or internal stack traces in production:
```json
{
  "statusCode": 500,
  "timestamp": "2026-11-30T22:15:00.000Z",
  "path": "/api/v1/orders",
  "error": "Internal Server Error",
  "message": "Internal server error"
}
```

---

## 5. HATEOAS Conventions

The API integrates hypermedia links using standard IANA relation semantics and domain-specific verbs.

### 5.1 Link Structure (`HateoasLinkDto`)
Each link contains:
- `href`: Absolute path including API prefix (e.g., `/api/v1/products/123`).
- `rel`: Link relation name.
- `method`: Recommended HTTP method (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`).
- `title` *(optional)*: Descriptive action label.

### 5.2 Relation Matrix
| Relation | Purpose | Applied To |
|---|---|---|
| `self` | Canonical URL to retrieve the resource or page. | All single resources & collection pages |
| `first` | Navigate to page 1 of the collection. | Paginated collections |
| `prev` | Navigate to page $n-1$ of the collection. | Paginated collections (when `hasPreviousPage`) |
| `next` | Navigate to page $n+1$ of the collection. | Paginated collections (when `hasNextPage`) |
| `last` | Navigate to page $N$ of the collection. | Paginated collections |
| `update` | Modify or replace resource details (`PUT`/`PATCH`). | Products, categories, orders, reviews, addresses, etc. |
| `delete` | Remove resource (`DELETE`). | Products, categories, reviews, addresses, etc. |
| `category` | Navigate to associated parent category. | Products |
| `subcategories` | List subcategories of a category. | Categories |
| `products` | List products assigned to category. | Categories |
| `reviews` | List customer reviews for product. | Products |
| `product` | Navigate to referenced product. | Reviews, favorites, order items |
| `checkout` | Finalize cart into an order (`POST`). | Shopping Cart |
| `clear` | Empty shopping cart (`DELETE`). | Shopping Cart |
| `validate` | Validate stock and price freshness (`POST`). | Shopping Cart |
| `cancel` | Cancel order when eligible (`PATCH`). | Orders (pending/confirmed) |
| `status` | Transition order lifecycle status (`PATCH`). | Orders (Admin) |
| `tracking` | Update carrier tracking number (`PATCH`). | Orders (Admin) |
| `setDefault` | Set address as customer default (`PATCH`). | Customer addresses |
| `myOrders` | View authenticated customer order history. | User profile |

---

## 6. Query Parameters: Pagination, Filtering & Sorting

Collection endpoints support standardized query parameters:

| Parameter | Type | Default | Description |
|---|---|---|---|
| `page` | `number` | `1` | 1-based page index. |
| `limit` | `number` | `10` | Maximum items per page (maximum `100`). |
| `search` | `string` | — | Text search query across names, descriptions, and SKUs. |
| `sortBy` | `string` | `createdAt` | Property to sort by (e.g. `price`, `name`, `createdAt`, `rating`). |
| `sortOrder` | `string` | `desc` | Sort direction (`asc` or `desc`). |
| `category` | `string` | — | Filter by category ObjectId or slug. |
| `minPrice` | `number` | — | Filter items with price $\ge \text{minPrice}$. |
| `maxPrice` | `number` | — | Filter items with price $\le \text{maxPrice}$. |
| `status` | `string` | — | Filter by lifecycle status (orders, banners, slides, posts). |

---

## 7. Endpoint Catalog by Module

### 7.1 Authentication (`/api/v1/auth`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register new customer account and send verification email. |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user, returns access token, sets HTTP-only refresh cookie. |
| `POST` | `/api/v1/auth/logout` | Protected (`CLIENT`/`ADMIN`) | Revoke refresh token and clear cookies. |
| `POST` | `/api/v1/auth/refresh` | Cookie Auth | Rotate refresh token and issue new access token. |
| `GET` | `/api/v1/auth/verify-email` | Public | Verify account email using cryptographically signed token. |
| `POST` | `/api/v1/auth/resend-verification` | Public | Resend email verification token. |
| `POST` | `/api/v1/auth/forgot-password` | Public | Request password reset email token. |
| `POST` | `/api/v1/auth/reset-password` | Public | Reset password using valid reset token. |

### 7.2 Users (`/api/v1/users`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/users/profile` | Protected (`CLIENT`/`ADMIN`) | Get current authenticated user profile. |
| `PUT` | `/api/v1/users/profile` | Protected (`CLIENT`/`ADMIN`) | Update current user profile (first/last name, phone). |
| `PATCH` | `/api/v1/users/password` | Protected (`CLIENT`/`ADMIN`) | Change user password with current password confirmation. |
| `GET` | `/api/v1/users` | Admin (`ADMIN`) | List all users with pagination and role filters. |
| `GET` | `/api/v1/users/:id` | Admin (`ADMIN`) | Get user details by ID. |
| `PUT` | `/api/v1/users/:id` | Admin (`ADMIN`) | Update user account (role, active status). |
| `DELETE` | `/api/v1/users/:id` | Admin (`ADMIN`) | Soft delete user account. |

### 7.3 Products (`/api/v1/products`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/products` | Public | Search and list products with pagination and filters. |
| `GET` | `/api/v1/products/featured` | Public | List curated featured products for storefront homepage. |
| `GET` | `/api/v1/products/slug/:slug` | Public | Retrieve product details by SEO slug. |
| `GET` | `/api/v1/products/:id` | Public | Retrieve product details by ID. |
| `POST` | `/api/v1/products` | Admin (`ADMIN`) | Create new product catalog entry. |
| `PUT` | `/api/v1/products/:id` | Admin (`ADMIN`) | Update product attributes, pricing, stock, images. |
| `DELETE` | `/api/v1/products/:id` | Admin (`ADMIN`) | Soft or hard delete product. |
| `PATCH` | `/api/v1/products/:id/featured` | Admin (`ADMIN`) | Toggle product featured status. |

### 7.4 Categories (`/api/v1/categories`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/categories` | Public | List root categories with populated subcategories. |
| `GET` | `/api/v1/categories/slug/:slug` | Public | Get category details by SEO slug. |
| `GET` | `/api/v1/categories/:id` | Public | Get category by ID. |
| `GET` | `/api/v1/categories/:id/subcategories` | Public | List subcategories of a category. |
| `POST` | `/api/v1/categories` | Admin (`ADMIN`) | Create new category. |
| `PUT` | `/api/v1/categories/:id` | Admin (`ADMIN`) | Update category name, description, image. |
| `DELETE` | `/api/v1/categories/:id` | Admin (`ADMIN`) | Soft delete category. |
| `POST` | `/api/v1/categories/:id/subcategories` | Admin (`ADMIN`) | Create subcategory under parent category. |
| `PUT` | `/api/v1/categories/subcategories/:id` | Admin (`ADMIN`) | Update subcategory. |
| `DELETE` | `/api/v1/categories/subcategories/:id` | Admin (`ADMIN`) | Delete subcategory. |

### 7.5 Shopping Cart (`/api/v1/cart`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/cart` | Protected (`CLIENT`/`ADMIN`) | Retrieve customer active cart with totals. |
| `POST` | `/api/v1/cart/items` | Protected (`CLIENT`/`ADMIN`) | Add product item and quantity to cart. |
| `PATCH` | `/api/v1/cart/items/:productId` | Protected (`CLIENT`/`ADMIN`) | Update specific item quantity. |
| `DELETE` | `/api/v1/cart/items/:productId` | Protected (`CLIENT`/`ADMIN`) | Remove item from cart. |
| `DELETE` | `/api/v1/cart` | Protected (`CLIENT`/`ADMIN`) | Clear all items from cart. |
| `POST` | `/api/v1/cart/validate` | Protected (`CLIENT`/`ADMIN`) | Validate cart items against live inventory and prices. |

### 7.6 Orders (`/api/v1/orders`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `POST` | `/api/v1/orders` | Protected (`CLIENT`/`ADMIN`) | Create new order from validated cart snapshot. |
| `GET` | `/api/v1/orders/me` | Protected (`CLIENT`/`ADMIN`) | Retrieve current customer order history. |
| `GET` | `/api/v1/orders/admin` | Admin (`ADMIN`) | List all store orders with administrative filters. |
| `GET` | `/api/v1/orders/:id` | Protected (`CLIENT`/`ADMIN`) | Get order details by ID (ownership enforced). |
| `PATCH` | `/api/v1/orders/:id/cancel` | Protected (`CLIENT`/`ADMIN`) | Cancel order if in pending or confirmed status. |
| `PATCH` | `/api/v1/orders/:id/status` | Admin (`ADMIN`) | Update order lifecycle status (transitions validated). |
| `PATCH` | `/api/v1/orders/:id/tracking` | Admin (`ADMIN`) | Set carrier tracking number and notes. |

### 7.7 Payments (`/api/v1/payments`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `POST` | `/api/v1/payments/initiate` | Protected (`CLIENT`/`ADMIN`) | Initialize payment using strategy (Wompi Sandbox / COD). |
| `GET` | `/api/v1/payments/order/:orderId` | Protected (`CLIENT`/`ADMIN`) | List payments associated with order. |
| `GET` | `/api/v1/payments/:id` | Protected (`CLIENT`/`ADMIN`) | Retrieve payment transaction record. |
| `POST` | `/api/v1/payments/webhook/wompi` | Public (Signature Verified) | Process automated transaction updates from Wompi. |

### 7.8 Reviews & Ratings (`/api/v1/reviews`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/reviews/product/:productId` | Public | List approved reviews for product (paginated). |
| `GET` | `/api/v1/reviews/product/:productId/aggregation` | Public | Get average rating and 1–5 star distribution. |
| `GET` | `/api/v1/reviews/:id` | Public | Get review by ID. |
| `POST` | `/api/v1/reviews` | Protected (`CLIENT`/`ADMIN`) | Create rating and review for purchased product. |
| `PUT` | `/api/v1/reviews/:id` | Protected (`CLIENT`/`ADMIN`) | Edit customer review (ownership enforced). |
| `DELETE` | `/api/v1/reviews/:id` | Protected (`CLIENT`/`ADMIN`) | Delete review (customer owner or admin). |

### 7.9 Favorites / Wishlist (`/api/v1/favorites`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/favorites` | Protected (`CLIENT`/`ADMIN`) | List customer favorited products (paginated). |
| `GET` | `/api/v1/favorites/check/:productId` | Protected (`CLIENT`/`ADMIN`) | Check if a product is in customer wishlist. |
| `POST` | `/api/v1/favorites` | Protected (`CLIENT`/`ADMIN`) | Add product to favorites (duplicate prevented). |
| `DELETE` | `/api/v1/favorites/:productId` | Protected (`CLIENT`/`ADMIN`) | Remove product from favorites. |

### 7.10 Addresses & Geocoding (`/api/v1/addresses`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `POST` | `/api/v1/addresses` | Protected (`CLIENT`/`ADMIN`) | Create address with auto-geocoding and normalization. |
| `GET` | `/api/v1/addresses` | Protected (`CLIENT`/`ADMIN`) | List all saved addresses for current customer. |
| `GET` | `/api/v1/addresses/default` | Protected (`CLIENT`/`ADMIN`) | Get customer default shipping address. |
| `POST` | `/api/v1/addresses/validate` | Protected (`CLIENT`/`ADMIN`) | Validate and normalize postal address. |
| `GET` | `/api/v1/addresses/geocode` | Protected (`CLIENT`/`ADMIN`) | Forward geocoding query to coordinates. |
| `GET` | `/api/v1/addresses/reverse-geocode` | Protected (`CLIENT`/`ADMIN`) | Reverse geocode coordinates to structured address. |
| `GET` | `/api/v1/addresses/autocomplete` | Protected (`CLIENT`/`ADMIN`) | Predictive address suggestions (Google Places API). |
| `GET` | `/api/v1/addresses/place-details/:placeId` | Protected (`CLIENT`/`ADMIN`) | Fetch place details and coordinates by placeId. |
| `GET` | `/api/v1/addresses/:id` | Protected (`CLIENT`/`ADMIN`) | Get address details by ID. |
| `PUT` | `/api/v1/addresses/:id` | Protected (`CLIENT`/`ADMIN`) | Update address information and recalculate geocoding. |
| `DELETE` | `/api/v1/addresses/:id` | Protected (`CLIENT`/`ADMIN`) | Delete customer address. |
| `PATCH` | `/api/v1/addresses/:id/default` | Protected (`CLIENT`/`ADMIN`) | Set address as customer default. |

### 7.11 Media (`/api/v1/media`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/media/signature` | Admin (`ADMIN`) | Generate Cloudinary cryptographic upload signature. |
| `GET` | `/api/v1/media/details` | Admin (`ADMIN`) | Retrieve remote asset metadata from Cloudinary. |
| `DELETE` | `/api/v1/media` | Admin (`ADMIN`) | Delete single media asset by publicId. |
| `POST` | `/api/v1/media/batch-delete` | Admin (`ADMIN`) | Batch delete multiple assets from Cloudinary. |

### 7.12 Banners & Slides (`/api/v1/banners`, `/api/v1/slides`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/banners` | Public | List active promotional banners ordered by displayOrder. |
| `GET` | `/api/v1/banners/admin` | Admin (`ADMIN`) | List all banners including drafts. |
| `GET` | `/api/v1/banners/:id` | Public | Get banner details. |
| `POST` | `/api/v1/banners` | Admin (`ADMIN`) | Create promotional banner. |
| `PUT` | `/api/v1/banners/:id` | Admin (`ADMIN`) | Update banner image, title, link, status, order. |
| `DELETE` | `/api/v1/banners/:id` | Admin (`ADMIN`) | Delete promotional banner. |
| `GET` | `/api/v1/slides` | Public | List active homepage carousel slides. |
| `GET` | `/api/v1/slides/admin` | Admin (`ADMIN`) | List all slides including inactive. |
| `GET` | `/api/v1/slides/:id` | Public | Get slide details. |
| `POST` | `/api/v1/slides` | Admin (`ADMIN`) | Create hero slide. |
| `PUT` | `/api/v1/slides/:id` | Admin (`ADMIN`) | Update slide media, CTA, status, order. |
| `DELETE` | `/api/v1/slides/:id` | Admin (`ADMIN`) | Delete homepage slide. |

### 7.13 Blog (`/api/v1/blog`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/blog/posts` | Public | List published blog posts (paginated). |
| `GET` | `/api/v1/blog/posts/slug/:slug` | Public | Read published blog article by SEO slug. |
| `GET` | `/api/v1/blog/posts/admin` | Admin (`ADMIN`) | List all posts with administrative filters. |
| `GET` | `/api/v1/blog/posts/:id` | Admin (`ADMIN`) | Get post by ID. |
| `POST` | `/api/v1/blog/posts` | Admin (`ADMIN`) | Create new blog post (WordPress-style rich content). |
| `PATCH` | `/api/v1/blog/posts/:id` | Admin (`ADMIN`) | Update blog article, status, author, or tags. |
| `DELETE` | `/api/v1/blog/posts/:id` | Admin (`ADMIN`) | Delete blog post. |

### 7.14 Store Settings & Branding (`/api/v1/store-settings`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/store-settings` | Public | Retrieve store branding, name, logos, isotipo, social links. |
| `PATCH` | `/api/v1/store-settings` | Admin (`ADMIN`) | Update store configuration, contact info, branding assets. |

### 7.15 Health & Monitoring (`/api/v1/health`)
| Method | Path | Auth / Role | Description |
|---|---|---|---|
| `GET` | `/api/v1/health` | Public | Detailed health check (MongoDB connection, uptime, memory). |
| `GET` | `/api/v1/health/live` | Public | Kubernetes liveness probe (status `200 OK`). |
| `GET` | `/api/v1/health/ready` | Public | Kubernetes readiness probe (verifies database readiness). |

---

## 8. Interactive Swagger / OpenAPI UI

When running in development or staging (`NODE_ENV !== 'production'`), interactive documentation is available at:

```
http://localhost:4000/docs
```

### Features
1. **Live Request Execution:** Send queries directly against your local or development server.
2. **Authentication Simulator:** Click **Authorize** to submit a Bearer JWT or inspect HTTP-only cookies.
3. **Schema Explorer:** Inspect data models, field constraints, examples, and HATEOAS link schemas.
4. **Error Matrix:** Inspect expected HTTP status codes, error payloads, and validation details for every endpoint.
