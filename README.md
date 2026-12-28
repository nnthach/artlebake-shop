# Artle Bakeshop

> **Baked With Passion, Shared With Love**

**Artle Bakeshop** is a real e-commerce platform built for the **Artle Bakeshop** bakery store (Ho Chi Minh City, Vietnam). Customers can order baked goods online without an account, while admins get a complete system to run the business.

🔗 **Live demo:** [https://artlebake-shop.vercel.app](https://artlebake-shop.vercel.app)

---

## 📖 Overview

**Artle Bakeshop** is a production-order system for a real bakery with **2 ordering modes**:

| Mode | Description |
|---|---|
| 🍞 **Available today (Daily-bake)** | Products baked/sold that day with limited quantities. Staff update daily inventory and the store starts accepting online orders from **10:00 AM**. |
| 📅 **Preorder** | Customers order products for a specific future date based on a preorder schedule set up by the admin. |

After placing an order, customers pay online (PayOS) and receive an **order confirmation email**. Customers **do not need an account** to place an order — a frictionless checkout experience.

Admins have a full-featured **admin panel**:

- ✅ Manage products, categories, and ingredients
- ✅ Manage **daily inventory** (products available today)
- ✅ Manage the **preorder schedule** and which products are preorderable on each day
- ✅ Manage **orders** and order statuses
- ✅ **Dashboard** with revenue, orders, and best-seller analytics

---

## ✨ Features

### 🛍️ Customer store (No login required)

- 🏠 Landing page with branding, story, and bestseller sections
- 🍞 Menu & product detail pages (bilingual **EN / VI**)
- 🔍 Product search & category filtering
- 🛒 Shopping cart persisted per session
- 🛍️ Flexible order flow:
  - **Available today** products (inventory locked at order time)
  - **Preorder** products based on available preorder dates
  - Delivery method: **home delivery** or **store pickup**
- 💳 Online payment via **PayOS** (QR/Visa/PayOS), unpaid orders auto-cancelled after 5 minutes
- 📧 **Order confirmation email** after successful payment
- 🌐 Bilingual EN / VI interface, mobile-first responsive

### 🔐 Admin Panel

- 📊 **Dashboard**: monthly orders, monthly revenue, products sold, unshipped orders; charts for revenue, total orders, order-status distribution, and top sellers
- 🍞 **Products**: CRUD, image upload (Cloudinary), enable/disable, soft delete/restore
- 🏷️ **Categories**: manage product categories
- 🧂 **Ingredients**: manage ingredients
- 📦 **Daily Inventory**: manage daily quantities and status (`draft`, `available`, `low_stock`, `out_of_stock`, `closed`), publish the daily menu
- 📅 **Preorder Schedule**: calendar-based schedule, enable/disable
- 🧾 **Preorder Items**: assign products to each preorder date
- 📋 **Orders**: view and update order status (`pending` → `confirmed` → `delivered` / `cancelled`) and payment status (`unpaid`, `paid`, `failed`, `refunded`)
- 👥 **Staffs / Users**: manage accounts and roles (`admin`, `staff`, `user`)
- 🔐 **Sign-in**: email/password for admin and staff, change password (accounts live in FastAPI)

---

## 🛠️ Tech Stack

| Technology | Role |
|---|---|
| [Next.js 14 (App Router)](https://nextjs.org) | Full-stack framework (React + Node.js API Routes) |
| [TypeScript](https://www.typescriptlang.org) | Language |
| [Tailwind CSS](https://tailwindcss.com) | Styling |
| [shadcn/ui](https://ui.shadcn.com) + Radix UI | Component system |
| FastAPI backend (separate repository) | Business logic, PostgreSQL, Redis, auth, payments, emails, scheduled jobs |
| [PayOS](https://payos.vn) | Online payment gateway (webhook confirmation) |
| [Cloudinary](https://cloudinary.com) | Product image storage & optimization |
| [Vercel](https://vercel.com) | Hosting & deployment |

> The Next.js API routes are a thin same-origin layer: they validate the request, call FastAPI from the server, and shape the response for the UI.

---


### Order flow

```text
Customer selects products → Cart → Fills in delivery info
      → Chooses delivery method (delivery/pickup)
      → Chooses order type (today / preorder + preorder date)
      → Creates order (FastAPI — safe stock lock)
      → Redirected to PayOS checkout (expires in 5 minutes)
      → PayOS webhook → FastAPI confirms payment → status updated
      → FastAPI worker sends confirmation email
      → Admin updates order status (confirmed → delivered)
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 18 (recommended 20+)
- npm
- A running FastAPI backend (local or remote)

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Create .env.local with the variables below

# 3. Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

```env
FASTAPI_BASE_URL=http://127.0.0.1:8000
# only for the /api/cron/* forwarding routes; must match the backend value
CRON_SECRET=
# lets FastAPI rate-limit each customer; must match the backend value
PROXY_SHARED_SECRET=
```

`PROXY_SHARED_SECRET` is sent with the customer's address on sign-in and order requests (`lib/fastapi/client-ip.ts`). Without it nothing is sent, and the backend must keep `RATE_LIMIT_ENABLED=false`.

All are server-only: never add a `NEXT_PUBLIC_` prefix. Without `FASTAPI_BASE_URL`, API routes return an error; there is no other data source.

### How requests reach FastAPI

- Storefront, checkout, and auth routes in `app/api/` call the services in `lib/fastapi/`.
- `middleware.ts` rewrites `/api/admin/*` and `/api/upload` to the admin proxy (`app/api/fastapi-admin/[...path]`), which forwards the session cookies and CSRF header.
- The browser refreshes an expired session through `/api/auth/refresh`, coordinated across tabs with Web Locks and same-origin local storage. Clients without both capabilities must sign in again.
- PayOS calls the backend `/webhooks/payos` directly. `/api/webhooks/payos` still forwards the original signed JSON; configure only one callback URL in PayOS.
- Daily jobs run in the FastAPI worker. The `/api/cron/*` routes only forward to the backend `/cron/*`; do not schedule the same job in both places.
- Set the backend's `APP_BASE_URL` to this site's origin so PayOS returns customers to `/payment`.

### Checks

```bash
npm run lint
npx tsc --noEmit
npx tsx --test lib/fastapi/*.test.ts
```

---

## 🌐 Deployment

- **Frontend:** Vercel — [https://artlebake-shop.vercel.app](https://artlebake-shop.vercel.app)
- **Backend, database, Redis, worker, scheduled jobs:** the FastAPI stack, deployed separately

> Hint: push to the main branch to auto-deploy on Vercel; Vercel runs `next build` and starts the server automatically.

---

## 📝 License

© Artle Bakeshop — A commercial project powering the day-to-day operation of the **Artle Bakeshop** store.