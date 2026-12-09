# CLAUDE.md
Shared context for the whole repository. App-specific guidance lives in `client/CLAUDE.md` and `server/CLAUDE.md`. Claude Code also loads this file when started inside either app.

## What this is
The Orders module of an e-commerce application. Customer and product management already exist elsewhere. **This repository implements the Orders module**: order creation, simulated payments, automatic payment expiry, confirmation emails and refunds. The UI is for browsing products and managing orders.

Guiding principle: **prefer a simple, well-justified solution over complexity.** Don't add infrastructure or abstractions that can't be justified in one sentence in the README. Reliability and maintainability come before polish or feature count.

- `client/`: React SPA (see `client/CLAUDE.md`)
- `server/`: NestJS backend (see `server/CLAUDE.md`)
- `.doc/`: original requirements document and `frontend-design-handoff/` (read-only). The design handoff (`DESIGN.md` + clickable prototype) is a **visual reference only**: where it conflicts with decisions in this repo (API contract, status model, folder structure, shadcn preset, tokens), the repo wins.
- `docker-compose.yml`, `.env.stage`, `.env.prod`, `package.json` (root): environment orchestration only (see below)

## Environments
| Env | Apps run | Database / Redis | Start | URLs |
|---|---|---|---|---|
| `dev` | locally via npm (watch / HMR) | **test** infra (compose project `orders-test`, `localhost:5432` / `6379`) | `npm run dev` (root) | client `:5173`, API `:3000` |
| `stage` | docker compose, project `orders-test` | **test** infra (same as dev) | `npm run stage` / `stage:down` / `stage:logs` | client `:8080`, API `:3001` |
| `prod` | docker compose, project `orders-prod` | **prod** infra (own Postgres/Redis/volumes, `:5433` / `6380`) | `npm run prod` / `prod:down` / `prod:logs` | client `:8090`, API `:3002` |

- A single root `docker-compose.yml` defines `postgres`, `redis`, a one-off `migrate` (Prisma `migrate deploy`; the apps wait for it), `api`, `worker`, `notifications` and `client`. Each environment is a separate compose **project** (`-p`), so stage and prod never share containers, networks or volumes. Root `.env.stage` / `.env.prod` are compose-only variables (`APP_ENV`, host ports, Vite mode). All ports bind to `127.0.0.1`.
- `npm run infra:test:up` / `infra:test:down` (root, or proxied from `server/`) start or stop only the test Postgres and Redis for dev. `stage:down` stops the whole test environment, including the infra dev uses.
- dev and stage share the test DB **and** the test Redis, so their workers compete for the same queues. That's intentional: it behaves like multiple instances.
- Server runtime config: `server/.env.<APP_ENV>` (`.env.dev` for local runs, read by `@nestjs/config`; `.env.stage` / `.env.prod` injected by compose `env_file`, and also supplying the `POSTGRES_*` credentials to that environment's Postgres). **No `.env*` file is ever committed**: all of them (root, `client/`, `server/`) are gitignored; only one `.env.example` template per folder (root, `client/`, `server/`) is committed; the values for each environment are documented in the README "Configuration" section. `npm run prod` refuses to start without `server/.env.prod`.
- Client config: Vite modes `dev` / `stage` / `prod` (named after the environments, passed with `--mode`) → `client/.env.dev|.stage|.prod` (`VITE_APP_ENV`, `VITE_API_URL`), baked in at build time. The client always calls a same-origin `/api`: in dev the Vite proxy forwards to `localhost:3000`, in stage/prod nginx forwards to the `api` container. The server uses the global prefix `api`.

Out of scope: registration, authentication, access management, customer management and product management. Customers and products are **seed data** only (seeded automatically in dev and stage; see `server/CLAUDE.md`). There is no login; the customer identifies themselves by email.

## Existing data (seed), which encodes business rules
**Customer**: `id`, `name`, `email`, `deliveryCountry: 'GB' | 'IE'`, `orderCurrency: 'GBP' | 'EUR'`, `completedOrdersCount`, `abandonedOrdersCount`, `discountCoupons: DiscountCoupon[]`
**DiscountCoupon**: `code`, `expired: boolean`, `discountPercentage`, `category: 'furniture' | 'electronics' | null`
**Product**: `id`, `name`, `shortDescription`, `inStock`, `allowSellingWhenOutOfStock`, `category: 'furniture' | 'electronics' | null`, `priceList: { gbpMinor?: number; eurMinor?: number }`

Prices are **integer minor units, excluding VAT**. We may extend these structures where justified.

## Business requirements
1. **Order creation**: the customer picks one or more products with quantities and gives an email. If no customer has that email, the order is rejected. One eligible coupon may be applied. Only UK (GB) and Ireland (IE) are supported. Every product carries the **standard VAT rate of the delivery country**. Before and after creation the customer can review products, quantities, discounts, VAT and the total payable.
2. **Payments**: simulated success and failure. An order still unpaid **10 minutes after creation** must get payment status `expired`, **independently of the browser or any customer activity** (server-side background processing).
3. **Confirmation email**: sent after successful payment, with the order details. Email work must **not delay** payment completion. Email failures must **not affect** payment or order status. Temporary failures must be retried **without losing notifications**. Delivery is simulated.
4. **Refunds**: the customer can request a **full** refund for a paid order. Processing is simulated. No partial refunds.
5. **Order management**: list orders, view an order's details, see the current order and payment status, and perform the actions available in that status.

## Architecture constraints
Runs locally, but is designed for production. Assume multiple instances, different workloads per component, operations that run independently of API requests, concurrent customers, restarts and transient failures, and future growth. Queues, schedulers and workers may be local or simulated, but they must visibly demonstrate their intended behaviour.

## Working assumptions (document in README; change here if revised)
These are defaults chosen where the requirements are silent. Keep this list and the README "Assumptions" section in sync.
- **Customer lookup**: email is trimmed and matched case-insensitively.
- **Currency and VAT come from the customer**: price in `customer.orderCurrency` and VAT by `customer.deliveryCountry` (GB 20%, IE 23%). A product without a price in the customer's currency cannot be ordered by that customer.
- **Stock**: a line is allowed if `inStock >= qty` or `allowSellingWhenOutOfStock`. Stock is reserved (decremented atomically) at order creation and released when payment expires. A refund does not restock (assumption: goods return handling is out of scope).
- **Coupons**: at most one per order. It must belong to the customer and have `expired === false`. `category: null` discounts every line. A category coupon discounts only lines of that category, and is ineligible if the order has none. Coupons can be reused, because the seed data has no "used" flag. This is a known limitation.
- **Money math**: integers only, never floats. Per line: `net = unitPrice * qty`, then the discount (on net, rounded half-up), then VAT on the discounted net (rounded half-up). Order totals are sums of lines. The order **snapshots** unit prices, product names, VAT rate, currency and coupon at creation time.
- **Payment**: a failed attempt leaves the order payable, so the customer can retry until it expires. Paying after expiry is rejected. Every attempt is recorded.
- **Customer counters**: `completedOrdersCount` goes up on successful payment and `abandonedOrdersCount` goes up on expiry.
- **Order list**: there's no auth, so the list is filtered by customer email (entered in the UI). This is a known limitation, not access control.

## Status model (shared vocabulary for client and server)
- Payment status: `pending` → `paid` | `expired`. A failed attempt is a `failed` payment-attempt record; the order stays `pending`. `paid` → `refund_pending` → `refunded`.
- Order status: `awaiting_payment` → `confirmed` (paid) | `cancelled` (expired). `confirmed` → `refunded`.
- Every transition is a guarded conditional update (`UPDATE … WHERE status = <expected>`), so races between the expiry job, a payment and a refund resolve safely.

## Documentation
The root README covers setup steps (including the seed), a production architecture diagram (implemented vs simulated vs needed for production), technical decisions and assumptions, known limitations, test approach and production-readiness notes. Keep it concise and update it alongside the code.
