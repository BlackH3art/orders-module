# Orders Module

The Orders module of an e-commerce app. Customers identify by email, browse products, place orders priced by the server (discount coupons, UK/Ireland VAT), simulate successful or failed payments and request refunds. In the background, unpaid orders expire after 10 minutes, confirmation emails are sent with retries, and refunds are processed.

![Products page with cart](assets/ordersapp.png)

## GETTING STARTED

### Prerequisites
- **Git**
- **Node.js 24** and npm
- **Docker** with Docker Compose v2. All environments use it for Postgres and Redis.

### Environments
|   Env   |               Database / Redis                   |                         URLs                                |
|---------|--------------------------------------------------|-------------------------------------------------------------|
| `dev`   | test infra in Docker (`localhost:5432` / `6379`) | client http://localhost:5173, API http://localhost:3000/api |
| `stage` | test infra, shared with `dev`                    | client http://localhost:8080, API http://localhost:3001/api |
| `prod`  | separate prod infra (`localhost:5433` / `6380`)  | client http://localhost:8090, API http://localhost:3002/api |

### Installation
1. Clone the repository:
```bash
   git clone https://github.com/BlackH3art/orders-module.git ./
```

2. Create `.env.<env>` files for the environment you want to run. `dev` uses the test Postgres and Redis started by Docker Compose, so it also needs the `stage` files for the root and the server.
```bash
   # dev
   cp .env.example .env.stage
   cp client/.env.example client/.env.dev
   cp server/.env.example server/.env.dev
   cp server/.env.example server/.env.stage

   # stage
   cp .env.example .env.stage
   cp client/.env.example client/.env.stage
   cp server/.env.example server/.env.stage

   # prod
   cp .env.example .env.prod
   cp client/.env.example client/.env.prod
   cp server/.env.example server/.env.prod
```

3. Provide `.env.<env>` variables - empty cell means that variable is not used in environment.
**Root `.env.<env>`** (Docker Compose variables: which environment to build, and the host ports, bound to `127.0.0.1`)

|      Variable      | `stage` / `dev`   | `prod` |
|--------------------|-------------------|--------|
| `APP_ENV`          | `stage`           | `prod` |
| `CLIENT_VITE_MODE` | `stage`           | `prod` |
| `CLIENT_PORT`      | `8080`            | `8090` |
| `API_PORT`         | `3001`            | `3002` |
| `POSTGRES_PORT`    | `5432`            | `5433` |
| `REDIS_PORT`       | `6379`            | `6380` |

**`client/.env.<env>`** 

|    Variable    | `dev`  | `stage` | `prod` |
|----------------|--------|---------|--------|
| `VITE_APP_ENV` | `dev`  | `stage` | `prod` |
| `VITE_API_URL` | `/api` | `/api`  | `/api` |

**`server/.env.<env>`** 

|          Variable        |     `dev`     |    `stage`    |    `prod`     |
|--------------------------|---------------|---------------|---------------|
| `APP_ENV`                |     `dev`     |    `stage`    |   `prod`      |
| `NODE_ENV`               | `development` | `production`  | `production`  |
| `PORT`                   |    `3000`     |    `3000`     |   `3000`      |
| `POSTGRES_USER`          |               |   `orders`    | `orders`      |
| `POSTGRES_PASSWORD`      |               |   `orders`    | *your secret* |
| `POSTGRES_DB`            |               | `orders_test` | `orders_prod` |
| `DATABASE_URL`           | `postgresql://orders:orders@localhost:5432/orders_test` | `postgresql://orders:orders@postgres:5432/orders_test` | `postgresql://orders:<secret>@postgres:5432/orders_prod` |
| `REDIS_URL`              | `redis://localhost:6379` | `redis://redis:6379` | `redis://redis:6379` |
| `PAYMENT_EXPIRY_MINUTES` |    `10`       |     `10`       |      `10`    |
| `EMAIL_FAILURE_RATE`     |    `0.3`      |     `0.3`      |      `0`     |
| `REFUND_FAILURE_RATE`    |    `0.2`      |     `0.2`      |      `0`     |

4. Install dependencies (root, server and client).
   ```bash
   npm install
   npm --prefix server install
   npm --prefix client install
   ```

5. Start:
   **dev** - running Postgres and Redis in Docker, and apps locally
```bash
   npm run dev
```
   **stage** - running whole stack in Docker with test setup
```bash
   npm run stage
```
   **prod** - running whole stack in Docker with prod setup
```bash
   npm run prod
```

6. Logs and commands
   **stage** 
      - `npm run stage:logs` to see logs
      - `npm run stage:down` to stop
   **prod** 
      - `npm run prod:logs` to see logs
      - `npm run prod:down` to stop

### Testing
#### 1. Trying the app
**dev** and **stage** environments are seeded with initial data when the API starts on an empty database (**prod** is never seeded). Since only registered customers are allowed to place orders, to test app you can use one of these accounts:

|           Email      | Country / Currency |                             Coupons                                 |
|----------------------|----------|---------------------------------------------------------------------|
| `alex@example.com`   | GB / GBP           | `SPRING10` (10% furniture), `WELCOME5` (5% all), `TECH15` (expired) |
| `siobhan@example.ie` | IE / EUR           | `ELEC20` (20% electronics), `OLD10` (expired)                       |
| `jordan@example.com` | GB / GBP           |                                -                                    |

#### 2. Unit testing
Server only (no tests on client side):
```bash
   npm --prefix server test
```

#### 3. e2e testing
Runs the real API, worker and notifications apps against the test Postgres and Redis, using `server/.env.dev`. Tests create their own throwaway customers and products, so the seed data is not consumed.
```bash
   npm run infra:test:up              # start test Postgres and Redis
   npm --prefix server run db:deploy  # apply migrations (already done if you ran `npm run dev`)
   npm --prefix server run test:e2e
```

### Test approach
The tests were prioritized to cover crucial business logic while also ensuring fair and predictable behavior from customer's perspective.
- **Money math** (unit):
   - VAT per country (GB 20%, IE 23%) - bugs here may cause tax issues.
   - discount before VAT - VAT must be charged on the discounted price.
   - half-up rounding on integer minor units - same amounts everywhere, no float errors.
   - category coupons - discounting not desired categories may hurt business.
- **Status rules** (unit):
   - allowed actions per status - customer sees only valid actions.
   - payment refused at the deadline - no payments after 10 minutes.
- **API contract** (e2e):
   - server-computed quote and order totals - customer pays what they saw.
   - documented error codes - clear error messages for the customer.
- **Concurrency** (e2e):
   - concurrent orders for the last item - no overselling.
   - concurrent payments - no double charge.
   - payment racing the expiry - order is never both paid and expired.
- **Idempotency** (e2e):
   - retried order creation or payment - no duplicate orders or charges.
   - repeated refund requests - no double refund.
- **Background work** (e2e):
   - payment expiry - reserved stock is released.
   - sweeps of missed jobs - no order or refund stuck forever.
   - refund and email retries - temporary failures lose nothing.

## ARCHITECTURE

### Production architecture
The target architecture should be able to run each service in as many copies as its load needs and scaling it independently, so a spike in orders, background jobs or emails doesn't slow down the rest. It should also keep orders and payments correct through restarts, failures and concurrent requests, with background work running without depending on the customer's browser and failed jobs retried without losing anything.

```mermaid
flowchart TB
  user([Customers])

  subgraph k8s[Kubernetes: traffic, load balancing, autoscaling]
    client[Client<br/>UI]:::impl
    api[API x N<br/>orders, payments, refunds]:::impl
    worker[Worker x N<br/>expiry, refunds, outbox]:::impl
    notif[Notifications x N<br/>confirmation emails]:::impl
    others[Customers, Products, Auth<br/>services]:::assumed
  end

  subgraph data[Data]
    pg[(PostgreSQL)]:::impl
    redis[(Redis + BullMQ<br/>job queues)]:::impl
  end

  pay[Payment provider<br/>charges, refunds]:::sim
  mail[Email provider<br/>delivery]:::sim
  sentry[Sentry<br/>monitoring, alerts]:::needed

  user --> client
  client -->|/api| api
  api -->|customers, products, stock| others
  api --> pg
  api -->|jobs| redis
  redis --> worker
  redis --> notif
  worker --> pg
  worker -->|email jobs| redis
  notif --> pg
  api -.->|charge| pay
  worker -.->|refund| pay
  notif -.->|send| mail
  k8s -.-> sentry

  classDef impl fill:#1f6f43,stroke:#2ea043,color:#fff
  classDef sim fill:#7a5b00,stroke:#d29922,color:#fff
  classDef assumed fill:#1f4f7a,stroke:#388bfd,color:#fff
  classDef needed fill:#444,stroke:#888,color:#fff,stroke-dasharray:4 3
```
Green: implemented. Yellow: simulated. Blue: assumed to exist. Grey dashed: needed for production.

### Components
| Component                         | Responsibility                  | Status                    |
|-----------------------------------|---------------------------------|---------------------------|
| **Client**                        | UI                              | implemented               |
| **API**                           | HTTP server                     | implemented               |
| **Worker**                        | interval, background jobs       | implemented               |
| **Notifications**                 | confirmation emails             | implemented               |
| **PostgreSQL**                    | database                        | implemented               |
| **Redis + BullMQ**                | job queues                      | implemented               |
| **Payments**                      | external services               | simulated                 |
| **Customers, Products, Auth**     | existing services               | assumed (seed data today) |
| **Kubernetes**                    | traffic, load balancing         | needed                    |
| **Sentry**                        | monitoring, alerts              | needed                    |

## TECHNICAL DECISIONS AND ASSUMPTIONS

### Key decisions
- **Architecture** - modular monolith for easy and fast pace development 
- **Responsibility split** - to make sure certain part can be scaled up pretty easily 

### Technology choices
| Technology               | Why                                                                                   |
|--------------------------|---------------------------------------------------------------------------------------|
| **NestJS**               | dependency injection by default + bunch of ready to use solutions                     |
| **PostgreSQL + Prisma**  | typed queries, easy preview in studio, compatibility with zod and generated types     |
| **Redis + BullMQ**       | jobs, queues, cache, etc.                                                             |
| **Zod + OpenAPI**        | validation and automatic api documentation                                            |
| **React + Vite**         | fast, simple single-page app                                                          |
| **TanStack Query**       | caching, polling, refetching, error handling out of the box                           |
| **Orval**                | generating TanStack Query request hooks                                               |
| **Zustand**              | simple, object oriented and framework agnostic store                                  |
| **Tailwind + shadcn/ui** | ready to use accessible components and styles                                         |
| **Docker Compose**       | one environemnt and fastest, easiest way to spin up db                                |

### Business assumptions
- Stock of the product handling
- Customers have assigned discount coupons _(different policies may be applied to make them global e.g.)_
- Counting abandoned order _(future marketing campaigns?)_
- No restock on refund

### Known limitations
- **Reusable coupons** - different policies may be applied.
- **Payments** - simulated, no real providers.
- **Refund fails** - after all automatic retrys fail needs manual handling.
- **No restock on refund** - and no partial refunds.
- **Client tests** - missing UI tests.

## PRODUCTION READINESS

### How the app scales
The app is split into parts that each do one job, so each part can be scaled on its own:

| Part | What it does | How to scale it |
|---|---|---|
| **Client** | static website | serve it from a CDN; no servers to scale |
| **API** | answers customer requests | run more copies behind a load balancer; it keeps no data in memory, so any copy can answer any request |
| **Worker** | expires orders, processes refunds, hands events to the email queue | run more copies; the queue gives each job to one copy only |
| **Notifications** | sends confirmation emails | run more copies when emails pile up; the queue shares the work |
| **Postgres** | stores all orders, stock and payments | a bigger managed database, a connection pooler (PgBouncer), read replicas for order lists |
| **Redis** | holds the job queues | a managed Redis with a standby copy |

It's already safe to run many copies at once:
- Status changes only apply if the order is still in the expected status.
- Stock is reserved in a single database operation.
- Repeated requests and repeated jobs change nothing.

### What's still needed before going live
- **Real providers:** a payment provider (with its webhooks) and an email service, in place of the simulations.
- **Login:** customers are now identified by email only, so anyone who knows an email can see its orders.
- **Security:** HTTPS, secrets in a secrets manager instead of `.env` files, rate limiting.
- **Hosting:** managed Postgres and Redis with automatic backups, a container platform (e.g. Kubernetes or ECS) that restarts and scales the apps.
- **Delivery:** a CI/CD pipeline that runs the tests, builds the images and applies database migrations on each release.
- **Monitoring:** central logs, metrics and alerts, e.g. for jobs that keep failing, emails marked `failed` and refunds stuck in `refund_pending`.
