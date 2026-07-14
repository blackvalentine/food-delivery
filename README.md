# Food Delivery

A full-stack food delivery platform with three roles — **Customer**, **Restaurant Owner**, and **Driver** — built as a pnpm monorepo.

## Features

### Customer
- Browse and search restaurants
- View menus, add items to cart, and place orders
- Pay with Stripe
- Track order status in real time (Socket.IO)
- Rate restaurants and drivers after delivery

### Restaurant Owner
- Create and manage restaurant profile
- Manage menu categories and items (with image uploads via UploadThing)
- Receive and update order status
- View basic analytics

### Driver
- Go online/offline and accept delivery jobs
- Navigate active deliveries with live location updates
- View delivery history and profile

## Tech Stack

| Layer | Technology |
| --- | --- |
| Mobile | Expo 56, React Native, Expo Router |
| API | NestJS 11 |
| Database | PostgreSQL (Neon) + Drizzle ORM |
| Cache / realtime location | Upstash Redis |
| Auth | JWT + bcrypt |
| Payments | Stripe |
| File uploads | UploadThing |
| Realtime | Socket.IO |
| Shared types | `@food-delivery/types` |
| Maps | `react-native-maps` + Google Maps API |

## Monorepo Structure

```
food-delivery/
├── apps/
│   ├── api/          # NestJS backend (REST + WebSockets)
│   └── mobile/       # Expo React Native app
├── packages/
│   └── types/        # Shared TypeScript types & enums
├── package.json
└── pnpm-workspace.yaml
```

## Prerequisites

- Node.js 20+
- [pnpm](https://pnpm.io/) 10+
- iOS Simulator / Android Emulator (or a physical device with Expo Go / a dev build)
- Accounts / credentials for:
  - [Neon](https://neon.tech/) (Postgres)
  - [Upstash Redis](https://upstash.com/)
  - [Stripe](https://stripe.com/)
  - [UploadThing](https://uploadthing.com/)
  - Google Maps API key (for mobile maps)

## Getting Started

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

#### API — `apps/api/.env`

```env
PORT=8080
NODE_ENV=development

DATABASE_URL=postgresql://...
JWT_SECRET=your-jwt-secret

UPLOADTHING_TOKEN=...

STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...
```

#### Mobile — `apps/mobile/.env`

```env
EXPO_PUBLIC_API_URL=http://localhost:8080/api
EXPO_PUBLIC_SERVER_URL=http://localhost:8080
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
GOOGLE_MAPS_API_KEY=...
```

> On a physical device, replace `localhost` with your machine’s LAN IP so the app can reach the API.

### 3. Push the database schema

```bash
pnpm --filter api db:push
```

Useful database commands:

```bash
pnpm --filter api db:generate   # Generate migrations
pnpm --filter api db:studio     # Open Drizzle Studio
```

### 4. Run the apps

From the repo root:

```bash
# API only
pnpm dev:api

# Mobile only (iOS by default in root script)
pnpm dev:mobile

# Both (API + mobile)
pnpm dev
```

Or run them separately:

```bash
pnpm --filter api start:dev
pnpm --filter mobile start
# Then press i / a for iOS / Android
```

The API listens on `http://localhost:8080` with a global prefix of `/api`.

## User Roles

| Role | Value | App group |
| --- | --- | --- |
| Customer | `CUSTOMER` | `(customer)` |
| Restaurant Owner | `RESTAURANT_OWNER` | `(owner)` |
| Driver | `DRIVER` | `(driver)` |

Register via the mobile app and choose a role. The app routes you into the matching flow after login.

## Order Lifecycle

```
PENDING → CONFIRMED → PREPARING → READY → PICKED_UP → DELIVERED
                                              ↘ CANCELLED
```

Status updates are pushed over Socket.IO so customers, owners, and drivers stay in sync.

## API Overview

Base URL: `http://localhost:8080/api`

| Module | Responsibility |
| --- | --- |
| `auth` | Register / login, JWT |
| `restaurants` | Restaurant CRUD & listing |
| `menu` | Categories & menu items |
| `orders` | Create orders & update status |
| `payments` | Stripe PaymentIntents / webhooks |
| `driver` | Driver availability & assignments |
| `location` | Live driver location (Redis) |
| `reviews` | Restaurant & driver ratings |
| `gateway` | Socket.IO realtime events |
| `uploadthing` | Image upload endpoint |

Health check: `GET /api` (or use the mobile `health` route during development).

## Scripts

| Command | Description |
| --- | --- |
| `pnpm install` | Install all workspace dependencies |
| `pnpm dev` | Start API + mobile together |
| `pnpm dev:api` | Start NestJS in watch mode |
| `pnpm dev:mobile` | Start Expo (iOS) |
| `pnpm --filter api build` | Build the API |
| `pnpm --filter api db:push` | Sync Drizzle schema to the database |
| `pnpm --filter mobile lint` | Lint the mobile app |

## License

ISC
