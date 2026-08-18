# Pet Clinic Management System (Desktop)

Electron + React + Express + MySQL desktop application for managing a pet clinic: auth, products, billing, and vaccination (UI-only).

## Prerequisites

- **Node.js** (v18+)
- **MySQL** (local server running)
- Create database and tables using `database/schema.sql`

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. MySQL database

1. Start your local MySQL server.
2. Create the database and tables:

```bash
mysql -u root -p < database/schema.sql
```

Or open MySQL and run the contents of `database/schema.sql`.

3. (Optional) Copy `.env.example` to `.env` and set your MySQL credentials:

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=pet_clinic
PORT=3001
JWT_SECRET=your-secret-key
```

### 3. How to run

**Option A – All-in-one (dev)**

```bash
npm run dev
```

This starts the backend (Express on port 3001), the Vite dev server (port 5173), and then Electron. Use this for development.

**Option B – Manual (two terminals)**

**Terminal 1 – Backend**

```bash
npm run backend
```

**Terminal 2 – Frontend + Electron**

```bash
npm run dev:renderer
```

Then in a third terminal (or after Vite is ready):

```bash
npm start
```

**Option C – Production-style (built renderer)**

1. Build the React app: `npm run build`
2. Start backend: `npm run backend`
3. Start Electron: `npm start`

Electron will load the built files from `dist/renderer`.

## Demo flow

1. **Sign up** – Create an account (name, email, password).
2. **Login** – Log in with that account.
3. **Dashboard** – See total products, total bills, today’s revenue (after you add data).
4. **Products** – Add products (name, price, stock). List and delete products.
5. **Billing** – Select products, set quantity, add to bill. Save bill (creates bill + bill_items, reduces product stock).
6. **Vaccination** – Pet name, vaccine name, date; Submit shows an alert (UI only, no DB).

## Project structure

- `src/main/main.js` – Electron main process
- `src/backend/` – Express server, MySQL, auth/product/billing routes & controllers
- `src/renderer/` – React app (pages, components, services)
- `database/schema.sql` – MySQL schema (users, products, bills, bill_items)

## Tech stack

- **Electron** – Desktop shell
- **React** – UI (Vite)
- **Express** – API
- **MySQL** – Database (local)
- **JWT** – Auth
- **bcryptjs** – Password hashing
