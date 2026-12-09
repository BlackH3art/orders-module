# Orders Module

## GETTING STARTED

### Prerequisites
- **Git**
- **Node.js 24** and npm (only needed for `dev`)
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

2. Create `.env.<env>` files.
```bash
   cp .env.example .env.stage
   cp client/.env.example client/.env.dev
   cp server/.env.example server/.env.dev
```

3. Provide `.env.<env>` variables - empty cell means that variable is not used in environment.
**Root `.env.<env>`** (Docker Compose variables: which environment to build, and the host ports, bound to `127.0.0.1`)

|      Variable      | `stage` / `dev`   | `prod` |
|--------------------|-------------------|--------|
| `APP_ENV`          | `stage` / `dev`   | `prod` |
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
### Initial data
- **dev / stage**: when the API starts and the database has no customers or products, it seeds them automatically. Nothing to run by hand.
- **prod**: never seeded. The database starts empty.

To try the app, enter one of the seeded customer emails at checkout:

| Email | Delivery country / currency | Coupons |
|---|---|---|
| `alex@example.com` | GB / GBP | `SPRING10` (10% furniture), `WELCOME5` (5% all), `TECH15` (expired) |
| `siobhan@example.ie` | IE / EUR | `ELEC20` (20% electronics), `OLD10` (expired) |
| `jordan@example.com` | GB / GBP | none |
