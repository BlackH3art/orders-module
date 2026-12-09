# Orders Module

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
The tests focus on the places where a bug would cost money or break an order's state, not on coverage:
- **Money math** (unit): VAT per country (GB 20%, IE 23%), discount before VAT, half-up rounding on integer minor units, category coupons that discount only matching lines.
- **Status rules** (unit): which actions an order allows in each status, and that payment is refused at the deadline even if the expiry job hasn't run yet.
- **API contract** (e2e): quotes, order creation and errors (unknown customer, expired coupon, product not priced in the customer's currency, validation) return the documented codes.
- **Concurrency** (e2e): concurrent orders for the last item never oversell; concurrent payments charge once; a payment racing the expiry job leaves exactly one winner with consistent stock and counters.
- **Idempotency** (e2e): retrying order creation or payment with the same `Idempotency-Key` returns the original result; repeated refund requests create one refund.
- **Background work** (e2e): expiry cancels the order, releases stock and counts it as abandoned; sweeps catch jobs that were missed; refunds and confirmation emails are retried on failure without changing the payment or order status, and each email is sent once.

E2E tests run against real Postgres and Redis instead of mocks, because the guarantees above rely on database locks, conditional updates and queue behaviour that a mock can't reproduce.