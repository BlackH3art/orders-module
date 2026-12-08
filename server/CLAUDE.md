# CLAUDE.md
This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state
This is the `server` half of the Orders module. Business context, requirements, working assumptions and the status model are in `../CLAUDE.md`; read that first. The client is in `../client`.

NestJS 11 in **monorepo mode**. The apps boot, the libs are wired in and the data model exists (Prisma, see below), but there's no domain code yet. Environments (dev/stage/prod) and the root `docker-compose.yml` are described in `../CLAUDE.md`. Config is loaded and validated by `libs/config` (`@app/config`); every app imports `AppConfigModule` and `DatabaseModule`. No queue library is installed yet. Builds use webpack (Nest monorepo default) into `dist/apps/<app>/main.js`. Generate new libs with `nest g library <name>`. It prompts for a prefix (`@app`); non-interactively, run the schematic directly: `node node_modules/@angular-devkit/schematics-cli/bin/schematics.js @nestjs/schematics:library --name=<name> --prefix=@app --no-dry-run`. Add the new alias to each `apps/*/test/jest-e2e.json` `moduleNameMapper`.

## Folder structure in ./src for `apps` and `libs`
- `/configs` - for custom configurations also required by external libraries
- `/constants` - for constant variables
- `/data` - for seed data, mocks, etc.
- `/enums` - for enum declarations
- `/errors` - for custom errors
- `/utils` - for custom functions with reusable logic
- `/helpers` - for custom functions with reusable logic that require external libraries
- `/pipes` - for pipes declarations
- `/interceptors` - for interceptors declarations
- `/filters` - for filters declarations
- `/schemas` - for reusable schema shared between modules
- `/modules` - for Nest.js modules declarations
- `/settings` - for internal app settings
- `/scripts` - for scripts
- `/interfaces` - for TypeScript interfaces declarations
- `/types` - for TypeScript types declarations

## Example Module structure
- `[NAME].service.ts` - genereted by `nest g s ./src/modules/[NAME]` 
- `[NAME].service.spec.ts` - genereted by `nest g s ./src/modules/[NAME]` 
- `[NAME].controller.ts` - genereted by `nest g co ./src/modules/[NAME]` 
- `[NAME].controller.spec.ts` - genereted by `nest g co ./src/modules/[NAME]` 
- `[NAME].module.ts` - genereted by `nest g mo ./src/modules/[NAME]` 
- `[NAME].dto.schema.ts` - created for DTO declarations used by module
- `[NAME].types.ts` - created for types declarations used by module

## Architecture decision
**A modular monolith: domain modules in `libs/`, deployed as three processes by workload. Not per-domain microservices.**

| App | Responsibility | Imports | Scales by |
|---|---|---|---|
| `apps/api` | The only HTTP app. Stateless REST controllers for the client (catalog, quotes, orders, payment simulation, refund requests). Thin: delegates to lib services and enqueues jobs. | `OrdersModule`, `PaymentsModule` | HTTP traffic |
| `apps/worker` | Background processing, no HTTP: payment-expiry jobs, the overdue-order reconciliation sweep, refund processing, outbox → email-queue relay. | `OrdersModule` (+ `PaymentsModule` for refunds) | Queue depth |
| `apps/notifications` | Pure queue consumer, no HTTP: sends order-confirmation emails through the mock sender, with retries and backoff; failed jobs are kept as a DLQ. Never writes order or payment state. | (database/queue libs only) | Email volume |

| Lib (`@app/<name>`) | Owns |
|---|---|
| `libs/common` | `DomainError` and `ErrorCode` shared by all modules |
| `libs/database` | Prisma schema, migrations, `PrismaService` (global `DatabaseModule`), generated client and zod schemas, `SeedModule` (demo customers and products) |
| `libs/orders` | Orders domain: customer lookup, pricing, VAT, coupon eligibility, stock reservation, order/payment status transitions, expiry |
| `libs/payments` | Simulated payment provider adapter (success/failure, refunds), payment attempts, idempotency keys |

Add later as needed: `libs/queue` (queue names, typed job payloads, BullMQ config).

**Module boundaries:** all modules share one Postgres database, but a module only touches **its own tables**. Cross-module work goes through the other module's exported service interface, never its tables or repositories. When a single operation must be atomic across modules (a successful payment updates the order, the stock and the outbox), the caller owns the transaction and passes it to the services it calls. This keeps each lib extractable into its own service later.

**Why not separate microservices (or services sharing one DB):** the Orders module is a single bounded context, and payment, stock and order status must change **in one DB transaction**. Separate services with their own databases would need sagas, outboxes on every side and a "paid after expiry → auto-refund" flow. Separate processes sharing one database (a distributed monolith) add network hops and failure modes but still can't change or deploy independently. The process split is by **workload** (HTTP vs background jobs vs email), which covers the architecture constraints: independent scaling, work independent of requests, and survival across restarts. The README should name payments (once a real provider exists) as the next extraction candidate.

## Infrastructure (local via `docker compose`)
- **PostgreSQL**: system of record. Use transactions and row locks or conditional updates for stock and status changes.
- **Redis + BullMQ** (`@nestjs/bullmq`): durable queues, delayed jobs, retries with exponential backoff, failed-job retention (works as a DLQ).
- **Mail**: a simulated sender with a configurable failure rate (env var) to show retries, optionally capturing messages in Mailpit or a `sent_emails` table so they can be inspected.

## Database (Prisma 7)
- **Schema**: `libs/database/prisma/schema.prisma`; migrations live in `libs/database/prisma/migrations`. CLI config is in `prisma.config.ts` (server root), which loads `.env.<APP_ENV>` the same way the apps do.
- **Models**: `Customer`, `DiscountCoupon` and `Product` mirror the documented seed structures (`priceList` is flattened into `priceGbpMinor`/`priceEurMinor`). **Every primary key is a uuid v7 (`@default(uuid(7)) @db.Uuid`) generated by Prisma on create**, and all foreign keys are `uuid`. There's no DB-side default, so never set ids yourself (the seed doesn't either). `Order` and `OrderLine` hold snapshots plus integer totals and the `vatRateBps` basis points. Also `PaymentAttempt`, `Refund` (one per order: full refunds only), `OutboxEvent` (transactional outbox) and `Notification` (email delivery state, unique per order and type). Status enums use the shared vocabulary from `../CLAUDE.md`. DB tables, columns and enum types are snake_case via `@map`/`@@map`.
- **Client**: generator `prisma-client` (not the legacy `prisma-client-js`) with `moduleFormat = "cjs"`, output to `libs/database/src/generated/prisma`. It uses the `@prisma/adapter-pg` driver adapter. `PrismaService` extends the client and runs `SELECT 1` on init, so an unreachable DB stops the app at startup.
- **Zod**: `prisma-zod-generator` (config `libs/database/prisma/zod-generator.config.json`) emits **only** pure model and enum schemas into `libs/database/src/generated/zod`. Field rules come from `/// @zod.…` comments in the schema (for example `/// @zod.nonnegative()` on money, `/// @zod.email()`). Don't use `zod-prisma-types`: it imports `@prisma/client/runtime/library`, which Prisma 7 removed.
- **Import everything from `@app/database`**: the client, model types, Prisma enums, the `Prisma` namespace and the `*Schema` zod schemas. Generated code is gitignored, unlinted and rebuilt by `npm run db:generate` (also part of `build` and `dev`).
- **Migrations in Docker**: compose's one-off `migrate` service runs `prisma migrate deploy` from the Dockerfile's `build` stage, which keeps the Prisma CLI. The apps start only after it exits successfully.
- **Seed**: `SeedModule` (imported by `apps/api` only) seeds the demo customers (with coupons) and products from `libs/database/src/seed/seed.data.ts` in `onApplicationBootstrap`. It runs only when `APP_ENV` is `dev` or `stage`, and only if **both** `customers` and `products` are empty, so effectively once, at the first bootstrap against a fresh DB; **prod is never seeded**. A transaction-scoped `pg_advisory_xact_lock` serialises concurrent bootstraps (several api instances, dev and stage on the shared test DB), so exactly one process seeds. The data comes from the design prototype's demo data and covers every UI case (GB/IE, active, expired and category coupons, low stock, backorder, out of stock, EUR-only). Booting `AppModule` in e2e tests also triggers it against the test DB. To re-seed, empty those tables (or reset the test DB, with consent) and restart the api.
- **Destructive commands**: Prisma refuses `migrate reset` (and other data-destroying commands) from AI agents unless the user explicitly consents. Always ask first, naming the exact command and the target DB, and never run them against prod.

## How the key requirements are met
- **10-minute expiry**: on order creation, enqueue a delayed `payment-expiry` job (`delay = expiresAt - now`, `jobId = orderId` for dedupe). The worker runs a guarded update (`WHERE payment_status = 'pending' AND expires_at <= now()`), releases reserved stock and bumps `abandonedOrdersCount`. A **reconciliation cron** in the worker (every minute, `@nestjs/schedule` or a BullMQ repeatable job) expires any overdue pending orders the queue missed, for example after Redis data loss. The API also refuses payment when `expires_at <= now()` regardless of job timing.
- **Email must not block or break payment**: the payment transaction also writes an `outbox` row (`OrderPaid`). The worker relays outbox rows to the `email` queue; `apps/notifications` consumes it and retries with backoff. Delivery state is tracked on a `notifications` record (`pending`/`sent`/`failed`, attempts, lastError), never on the order. Jobs must be **idempotent**: skip if already sent.
- **Concurrency and multiple instances**: no in-memory state in `api`. Stock is reserved with an atomic conditional decrement (`WHERE in_stock >= qty OR allow_selling_when_out_of_stock`). Every status change is a compare-and-set. Order creation and payment accept an `Idempotency-Key` header.
- **Refunds**: `POST /orders/:id/refund` moves `paid` → `refund_pending` and enqueues a `refund` job. The worker simulates the provider (short delay) and sets `refunded`.
- **Restarts**: BullMQ jobs live in Redis and the outbox and DB state live in Postgres, so nothing is held only in process memory. Use graceful shutdown (`app.enableShutdownHooks()`, close workers).

## API (prefix `/api`)
| Endpoint | Purpose | Status |
|---|---|---|
| `GET /health` | Liveness + DB check | done |
| `GET /products` | Catalogue (documented `priceList` shape; stock never below 0) | done |
| `GET /customers/lookup?email=` | Identify the customer (no auth): country, currency, coupons | done |
| `POST /orders/quote` | Server-side pricing, no side effects (`200`) | done |
| `POST /orders` | Place an order: reserve stock, payment due in `PAYMENT_EXPIRY_MINUTES`; optional `Idempotency-Key` (`201` new, `200` replay) | done |
| `GET /orders?email=&status=&paymentStatus=&page=&pageSize=` | A customer's orders, newest first, paginated | done |
| `GET /orders/:id` | Full order view (also the `POST /orders` response) | done |
| `POST /orders/:id/payments` `{ outcome }` | Simulated payment | planned (`ft/payments-endpoints`) |
| `POST /orders/:id/refund` | Full refund request | planned |

- **Errors**: always `{ code, message, details? }`. Domain code throws `DomainError(ErrorCode.X, …)` from `@app/common` (libs stay HTTP-agnostic). `apps/api/src/common/http-exception.filter.ts` is the only place codes map to statuses: `400` request validation (`VALIDATION_FAILED`, with `details.issues`), `404` unknown customer/order/route, `422` business rules (stock, currency, coupon, product, idempotency-key reuse), `409` invalid status transitions and expired orders, `500` anything unexpected (logged, never leaked).
- **Order view** (`toOrderResponse`): `reference` (`ORD-<number>`, numbers start at 1001), statuses, server-derived `allowedActions` (`pay` while pending **and** before `expiresAt`; `refund` when paid), `lastPaymentAttempt` (a failed attempt keeps the order `pending`), `emailStatus`, `refund` and `events` (activity timeline derived from stored records, newest first). Clients render actions from `allowedActions`, never from statuses.
- **Order creation**: one transaction: price with `calculateQuote`, reserve stock with a guarded `updateMany` decrement (`in_stock >= qty OR allow_selling_when_out_of_stock`) in product-id order, store snapshot lines. A losing concurrent request gets `INSUFFICIENT_STOCK`; nothing is reserved when anything fails.

## Testing priorities (meaningful scenarios over coverage %)
- Unit (`libs/orders`, `libs/payments`): VAT per country, coupon eligibility (expired, other customer's, category mismatch, `null` category), rounding, stock rules, allowed and forbidden status transitions.
- Integration and e2e (real Postgres and Redis via compose): order creation happy path and rejections, payment success and failure and retry, expiry job plus a race with a concurrent payment, email failure → retry → order stays `paid`, refund flow, duplicate `Idempotency-Key`.
- Use fake timers or an injectable clock for expiry; don't sleep for 10 minutes.

## Commands
- `npm run dev`: starts the test infra, then all three apps in watch mode (`concurrently`) against `.env.dev`.
- `npm run start:api` / `start:worker` / `start:notifications`: one app in watch mode. The API listens on `PORT` (default 3000) under the global prefix `/api`.
- `npm run infra:test:up` / `infra:test:down`: test Postgres 17 + Redis 7.4 (delegates to the root scripts). Redis runs with AOF and `maxmemory-policy noeviction`, as BullMQ requires.
- `Dockerfile`: one image containing all three apps; compose picks the app with `command: node dist/apps/<app>/main`.
- `npm run db:generate` (client + zod), `db:migrate` (`migrate dev`: create and apply a migration on the test DB), `db:deploy` (apply pending migrations), `db:reset`, `db:studio`.
- `npm run build`: runs `prisma generate`, then builds all three apps. `npm run start:prod:<app>` runs a build.
- `npm run lint` (ESLint 9 + Prettier, `--fix`, over `apps` and `libs`), `npm run format`
- `npm test` (Jest unit tests, `*.spec.ts` under `apps/` and `libs/`), `npm run test:e2e` (each app's `test/jest-e2e.json`; tests that boot an app need the test infra running), `npm run test:cov`. The scripts run Jest with `node --experimental-vm-modules`, because Prisma 7 loads its query compiler with a dynamic `import()`; call Jest through the scripts, not bare `npx jest`.

## Conventions
- TypeScript **6.0** (same as the client), `module: nodenext`, decorators enabled. TS 6 needs explicit `types: ["node", "jest"]` and `rootDir` in `tsconfig.json`. `baseUrl` is deprecated in TS 6 but Nest's webpack path resolution still needs it, hence `ignoreDeprecations: "6.0"`. `strictNullChecks` is on but `noImplicitAny` is off. Still write explicit types for domain code.
- Prettier: single quotes, trailing commas. ESLint uses `recommendedTypeChecked`, and floating promises are flagged, so `await` or explicitly `void` them.
- Domain logic (pricing, eligibility, transitions) goes in plain, framework-free functions and classes in `libs/orders`, so it can be unit-tested without Nest. Controllers and processors stay thin.
- Money is always integer minor units with an explicit currency. Never use floats for amounts.
- **Request/response contracts are zod**: per HTTP module, `apps/api/src/<module>/<module>.dto.schema.ts` holds request schemas (validated with `new ZodValidationPipe(Schema)` on `@Body`/`@Query`/`@Param`; `@IdempotencyKey()` for the header) and response schemas **derived from the generated Prisma zod schemas** (`OrderSchema.pick(...).extend(...)`), plus `to<X>Response` mappers. Types inferred from them use `z.infer`. Shared input schemas (email, uuid param, idempotency key) are in `apps/api/src/common/common.dto.schema.ts`. Domain types live in `libs/<module>/src/<module>.types.ts`, and Prisma `include` shapes in `<module>.queries.ts`. `class-validator` is not used.
- **libs/orders layout**: `pricing.ts` and `order-state.ts` are pure functions (unit tested without Nest); `customers.service.ts`, `products.service.ts` and `orders.service.ts` do the I/O. E2E tests (`apps/api/test`) boot the real app with `createTestApp()` against the test DB and use `createOrderFixtures()` (throwaway customer and products, cleaned up) so they never consume seeded stock.
- Config: every variable is declared and validated by the **zod** schema `envSchema` in `libs/config/src/env.validation.ts`. `EnvironmentVariables` is `z.infer` of it, numbers use `z.coerce`, and the app fails fast with a readable error on invalid config. Read it with `ConfigService<EnvironmentVariables, true>` and `{ infer: true }`, never `process.env`. When adding a variable, update the schema, `.env.dev`, `.env.stage` and `.env.prod.example`.
- Keep `@nestjs/config` on **4.x**: 12.x is ESM-only and breaks Jest (`ts-jest`, CommonJS).
