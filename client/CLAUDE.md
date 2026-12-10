# CLAUDE.md
This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state
This is the `client` half of the Orders module. Business context, requirements, assumptions and the status model are in `../CLAUDE.md`; read that first. The backend is a NestJS app in `../server` (see `../server/CLAUDE.md`). The client is a Vite `react-ts` app with Tailwind v4, shadcn/ui, React Router (data mode) and TanStack Query set up. All screens are implemented: Products (`/products`; `/` redirects there), Checkout (`/checkout`), Orders (`/orders`) and Order details (`/orders/:id`). The design's "Demo controls" card is not implemented (it needs dev-only API endpoints that don't exist).

## What the client must do
The customer-facing UI for the Orders module. There is no auth; the customer identifies by email.
- **Product catalog + cart**: browse products and add them with quantities. The cart lives in a zustand store (persisted to `localStorage`). Show stock state (out of stock but still sellable vs unavailable).
- **Checkout**: email, optional coupon code, then a **server-computed quote** showing lines, discount, VAT and total, before placing the order. Show the server's errors clearly: unknown email, ineligible or expired coupon, insufficient stock, product not priced in the customer's currency.
- **Orders list**: filtered by the entered email (see the assumption in `../CLAUDE.md`).
- **Order details**: snapshot lines, discount, VAT, total, order status and payment status, payment attempts, a countdown to `expiresAt` while payment is pending, and the **actions available in the current status**: "Simulate successful payment" and "Simulate failed payment" while pending, "Request refund" when paid.

## Client rules
- Visual reference: `../.doc/frontend-design-handoff/DESIGN.md` and its prototype. Follow its look, screens and flows, but this file, `../CLAUDE.md` and the server contract take precedence (folder structure, shadcn `b27GcrRo` preset with Base UI, semantic tokens, status model).
- Server state goes through **TanStack Query**. Use it for polling non-terminal orders, too (`refetchInterval` per query). The single `queryClient` is in `src/lib/query-client.ts` (defaults in `src/configs/query-client.config.ts`: `staleTime` 30s, one query retry, no mutation retries); `src/main.tsx` provides it (`QueryClientProvider`) and shows the devtools in `dev` only.
- Routing: **React Router in data mode**. `src/router/router.tsx` (`createBrowserRouter`, route objects with `Component`/`ErrorBoundary`), paths in `src/router/paths.ts` (`Paths`, build links with `generatePath`). `AppLayout` (`src/layouts`) renders the nav and `<Outlet />`; each route renders a page from `src/pages`. Import from `react-router` (there is no `react-router-dom`).
- **Client state is zustand, persisted to localStorage** (`src/stores`): `cart.store.ts` holds only `{ productId, quantity }` lines, never prices; `customer.store.ts` holds only the identified email. Everything else (customer details, products, prices, totals) is server state from TanStack Query: `useCustomer()` (store email + `useLookupCustomer`), `useCartQuote()` (debounced `POST /orders/quote`, generated as a query because it has no side effects).
- Checkout: a coupon is applied only after `queryClient.fetchQuery` of the quote with it succeeds, so a bad code is reported on the coupon card instead of breaking the summary. `usePlaceOrder()` wraps `useCreateOrder` with one `Idempotency-Key` per checkout attempt (renewed after success), clears the cart and navigates to the order. Toasts: `sonner` (`toast.success` / `toast.error`), `<Toaster />` in `main.tsx`; `components/ui/sonner.tsx` is pinned to the dark theme (no `next-themes`).
- Orders list: filters (`email`, `paymentStatus`, `page`) live in the URL query string (`useOrdersFilters`); the email defaults to the identified customer's; the list refetches every 10s. Status tabs are payment statuses (the design's "Failed" tab is not a status: a failed attempt keeps the order `pending`, shown as a red "Failed" badge). Status badges: `OrderStatusBadge`, `PaymentStatusBadge` (labels and tones in `constants/status.constants.ts`).
- Order details: polls every 5s while `isOrderSettling(order)` (payment pending, refund pending and not failed, or paid with the email not yet sent/failed), and refetches once when the countdown hits 0. Actions render from `allowedActions` only; `useOrderActions` wraps `usePayOrder` (new `Idempotency-Key` per click) and `useRefundOrder` (behind an `AlertDialog`), puts the returned order in the cache, and refetches on errors such as a `409`.
- **The server is the source of truth for money and status.** Never compute prices, VAT, discounts or totals client-side. Only display them. Format minor units with `Intl.NumberFormat` using the order's currency (`amountMinor / 100`).
- Decide which actions to show from the status returned by the API. The server still enforces every transition. Handle `409`-style conflicts, such as paying an order that just expired, by refetching and showing the new state.
- Expiry and refund completion happen in the background on the server, so **poll** order details while the order is in a non-terminal state (`pending`, `refund_pending`). The countdown is cosmetic; when it hits zero, refetch rather than assuming the order expired.
- Send an `Idempotency-Key` header (`crypto.randomUUID()`) on order creation and payment requests, so double clicks and retries are safe.
- Responsive and usable on mobile and desktop. Visual polish is not a priority.
- **API layer is generated by Orval** from `../server/openapi.json` (config `src/configs/orval.config.ts`): TanStack Query hooks per tag in `src/api/generated/endpoints/<tag>/` (`useListProducts`, `useGetOrder`, `useCreateOrder`, `usePayOrder`, …) and DTO types plus `as const` status objects in `src/api/generated/models`. Use them instead of hand-written DTO types; `src/ts/*` is for client-only types. `src/api/generated` is gitignored and never edited: `npm install` generates it (`postinstall`), and the Docker build generates it from `../server/openapi.json` (compose passes `server/` as the extra build context `server`).
- Every request goes through `src/api/api-client.ts`: the axios instance (`baseURL` = `VITE_API_URL`, so generated paths have the server's `/api` prefix stripped) and the `apiRequest` mutator. Hook errors are `AxiosError<ErrorResponse>`: read `error.response?.data.code`.

## Commands
- `npm run dev` — Vite dev server with HMR (`--mode dev`, `.env.dev`)
- `npm run build` / `npm run build:prod` — type-check (`tsc -b`), then production build to `dist/` (`--mode prod`, `.env.prod`). Vite still does an optimized production build for any `--mode`.
- `npm run build:stage` — same with Vite mode `stage` (`.env.stage`)
- Env: `VITE_APP_ENV` and `VITE_API_URL` are typed in `src/ts/global/env.d.ts` and read through `src/configs/env.ts`; don't use `import.meta.env` elsewhere. API calls go to the same-origin `/api` (the Vite dev proxy targets `localhost:3000`; in Docker, nginx in `nginx.conf`). Full environment matrix: `../CLAUDE.md`.
- `npm run api:sync` — regenerate `../server/openapi.json` from the server code, then the hooks; `npm run api:generate` — hooks only, from the existing `openapi.json`. Run after any API change.
- `npm run lint` — ESLint over the whole project
- `npm run preview` — serve the built `dist/`
- Type-check only: `npx tsc -b`

No test runner is configured yet (no Vitest/Jest in `package.json`).

## Folder structure in ./src
- `/api` - for api clients instances declared with axios
- `/assets` - for _.jpg_, _.png_, _.svg_, _.jpeg_ files
- `/components` - for custom components containing logic
- `/components/ui` - for installed components from @shadcn
- `/configs` - for configurations of the app and of additional libraries only (`env.ts`, `orval.config.ts`, `query-client.config.ts`)
- `/constants` - for constant values (`UPPER_SNAKE_CASE`), e.g. limits, localStorage keys, labels
- `/context` - for react context components
- `/layouts` - for components displaying certain route general layout and rendering *Page* components
- `/lib` - for using additional libraries in dedicated files
- `/utils` - for custom functions with reusable logic
- `/hooks` - for custom, reusable react hooks
- `/pages` - for components displaying certain page general layout and rendering custom components
- `/router` - for _@react-router_ declaration in **data-mode**
- `/styles` - for _.css_ files
- `/stores` - for _@zustand_ stores used by certain parts of the application
- `/ts`:
  - `/enums` - for enum-like `as const` objects and string-literal unions (real TS `enum` is forbidden by `erasableSyntaxOnly`), e.g. `export const OrderStatus = { Pending: 'pending', Shipped: 'shipped' } as const; export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];`
  - `/global` - for global `*.d.ts` typescript declarations
  - `/interfaces` - for typescript `interface` declarations
  - `/types` - for typescript `type` declarations

## UI: shadcn/ui (dark theme only)
- Initialized from preset `b27GcrRo` (style `base-rhea`, neutral, Inter font, lucide icons). Primitives are **Base UI** (`@base-ui/react`), not Radix: custom triggers use the `render` prop, not `asChild`.
- Add components with `npx shadcn@latest add <name>`; they land in `src/components/ui` and are not hand-edited beyond deliberate restyles. Re-apply/update the preset with `npx shadcn@latest apply b27GcrRo` (`--only theme,font` to skip component reinstall).
- `cn()` comes from the `cn` package (shadcn's clsx + tailwind-merge replacement), re-exported in `src/lib/utils.ts`; import it from `@/lib/utils`.
- Import aliases (`@/*`, `@pages/*`, `@shadcn/*`, `@lib/*`, …) are declared once in tsconfig `paths`; Vite reads them via `resolve.tsconfigPaths`. Add a new alias to both `tsconfig.json` and `tsconfig.app.json`.
- The app is **dark-only**: `class="dark"` is set statically on `<html>` in `index.html`, and `color-scheme: dark` is set in `src/styles/index.css`. Don't add a theme toggle or `prefers-color-scheme` logic. The light `:root` tokens in `index.css` exist only so the shadcn CLI can keep updating them; edit colors in the `.dark` block.
- Tailwind v4 with no config file: theme tokens live in `src/styles/index.css` (`@theme inline`). Use semantic tokens (`bg-background`, `text-muted-foreground`), not raw colors.
- ESLint's `react-refresh/only-export-components` is disabled for `src/components/ui/**` because shadcn files export variants (e.g. `buttonVariants`).

## Toolchain notes

- **React 19 + React Compiler**: `vite.config.ts` runs `babel-plugin-react-compiler` via `@rolldown/plugin-babel` with `reactCompilerPreset()`. Components are auto-memoized, so manual `useMemo`/`useCallback`/`React.memo` is generally unnecessary. Code must follow the Rules of React for the compiler to optimize it; `eslint-plugin-react-hooks` (flat `recommended`) surfaces violations.
- **Vite 8** (Rolldown-based), **TypeScript ~6.0**, **ESLint 10** flat config (`eslint.config.js`).
- TypeScript uses project references: `tsconfig.app.json` covers `src/` (browser code), `tsconfig.node.json` covers Vite and Orval config.
- Strict-ish compiler flags in `tsconfig.app.json` that affect how code must be written:
  - `verbatimModuleSyntax` — type-only imports must use `import type`.
  - `erasableSyntaxOnly` — no `enum`, `namespace`, or constructor parameter properties; use union types / `as const` objects instead.
  - `noUnusedLocals` / `noUnusedParameters` — unused symbols fail the build.
  - `allowImportingTsExtensions` — imports include the `.tsx`/`.ts` extension (e.g. `import App from './App.tsx'`).
- **One component per file**, named after it (`OrderSummaryRow.tsx` exports `OrderSummaryRow`); split a sub-component into its own file instead of declaring it next to its parent.
- `eslint-plugin-react-refresh` (vite config) warns when a module exports non-components alongside components, which breaks HMR — keep component files exporting only components.
- Static assets in `public/` are served from root (e.g. `/icons.svg#id` sprite references); assets in `src/assets/` are imported as modules.
