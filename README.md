# BillCraft

BillCraft is a full-stack GST-ready invoicing and business billing web application built with **React + Vite**, **Node.js + Express**, and **MongoDB Atlas**. It helps businesses manage clients, product/service catalogs, business & tax settings, invoices, quotations, and recurring billing schedules with authoritative server-side calculations.

---

## Features

### Implemented
- **Authentication & User Profile:** User registration, JWT-based login, protected routes, and user profile inspection integrated with saved business details.
- **Dashboard Analytics:** Live metrics derived from persisted invoices (total invoices, paid, unpaid, partially paid, overdue, total revenue, outstanding balance, status distribution, payment completion gauge, recent invoices table, and CSV export).
- **Client Management:** Create, view, search, edit, and delete clients with billed totals computed from invoices.
- **Products & Services Catalog:** Create, view, search, filter, edit, activate/deactivate, and delete products and services with HSN/SAC codes, units, prices, and GST rates.
- **Invoice Creation & Live Preview:** Multi-step invoice builder with saved client/catalog selection or manual line items, GST / IGST tax calculation, discounts, draft creation & editing, backend-verified totals, and client-side PDF export (`jsPDF`).
- **Invoice History & Tracking:** Searchable and filterable invoice history, detail modal, draft editing/deletion, status timeline visualization (`draft`, `sent`, `partially_paid`, `paid`, `overdue`, `cancelled`), overdue day/balance indicators, and permitted status transitions (`sent`, `cancelled`).
- **Quotation Management:** Create, edit, filter, update status (`draft`, `sent`, `accepted`, `rejected`, `expired`, `cancelled`), delete draft quotations, and convert `accepted` quotations into `draft` invoices on the backend.
- **Recurring Invoices:** Configure `weekly`, `monthly`, `quarterly`, `half-yearly`, and `yearly` billing schedules, filter active/upcoming/paused/completed/cancelled schedules, pause/resume/complete/cancel schedules, and manually generate due draft invoices with backend duplicate-prevention.
- **Invoice Settings:** Dedicated horizontal settings navigation covering Business Profile, GST / Tax Settings, and Bank / UPI Payment Preferences persisted to MongoDB, plus additional UI configuration tabs.
- **Notifications View:** Actionable alerts derived on the frontend from overdue invoices and upcoming recurring billing schedules.

### Not Yet Implemented / Postponed
- **Payment Recording & Expense Modules:** Postponed; no `/api/payments` or `/api/expenses` backend endpoints or frontend pages exist.
- **Automated Background Cron Execution:** Recurring invoice generation is currently triggered manually via `POST /api/recurring-invoices/:id/generate`; no background job runner is active yet.
- **Server-Side Email / PDF Services:** `server/services/emailService.js`, `server/services/pdfService.js`, and `server/utils/validators.js` exist as empty placeholder files; PDF generation currently runs on the frontend via `jsPDF`.
- **Account Profile Mutation & Standalone Reports:** `PUT /api/users/profile`, password updates, and dedicated `/api/dashboard` or `/api/reports` endpoints are not implemented.

---

## Technology Stack

### Frontend (`client/`)
- **Framework:** React 19 + Vite 8
- **Routing:** React Router DOM 7
- **HTTP Client:** Axios
- **Icons & PDF:** Lucide React, jsPDF
- **Linting:** Oxlint

### Backend (`server/`)
- **Runtime & Framework:** Node.js + Express 5
- **Database & ODM:** MongoDB Atlas + Mongoose 9
- **Authentication & Security:** JSON Web Tokens (`jsonwebtoken`), `bcrypt`, `cors`, `dotenv`

---

## Project Folder Structure

```text
BillCraft/
├── .gitignore
├── README.md
├── client/
│   ├── .env.example
│   ├── .gitignore
│   ├── .oxlintrc.json
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── public/
│   └── src/
│       ├── components/        # Reusable UI, charts, navbar, sidebar, dialogs, invoice steps
│       ├── context/           # AuthContext and useAuth hook
│       ├── layouts/           # MainLayout wrapper
│       ├── pages/             # Login, Register, Dashboard, Invoices, Quotations, Recurring, Settings, etc.
│       ├── services/          # Axios instance and API service modules
│       ├── utils/             # Token storage, invoice calculation helpers, settings config
│       ├── App.css
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
└── server/
    ├── .env.example
    ├── package.json
    ├── server.js              # Express app entrypoint and route registration
    ├── config/
    │   └── db.js              # MongoDB Atlas connection setup
    ├── controllers/           # Auth, client, product, settings, invoice, quotation, recurring controllers
    ├── middleware/            # JWT protect middleware
    ├── models/                # Mongoose schemas
    ├── routes/                # Express route definitions
    ├── services/              # Placeholder files (emailService.js, pdfService.js)
    └── utils/                 # Number generators, GST calculations, recurring scheduler
```

---

## Prerequisites & MongoDB Atlas Requirement

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB Atlas account & cluster (Required):** The backend connects exclusively via `MONGO_URI` in `server/.env` and exits on startup if the MongoDB connection fails. Make sure your Atlas cluster is running, a database user exists, and your IP address (or `0.0.0.0/0` for development) is allowed in Atlas Network Access.

---

## Installation & Setup

### 1. Clone the Repository
```bash
git clone <your-repository-url>
cd BillCraft
```

### 2. Backend Setup (`server/`)
```bash
cd server
npm install
```

Create `server/.env` from `server/.env.example`:
```bash
cp .env.example .env
```
*(On PowerShell: `Copy-Item .env.example .env`)*

Update `server/.env` with your actual credentials:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/billcraft?retryWrites=true&w=majority
JWT_SECRET=your_strong_random_jwt_secret
```

### 3. Frontend Setup (`client/`)
```bash
cd ../client
npm install
```

Create `client/.env` from `client/.env.example`:
```bash
cp .env.example .env
```
*(On PowerShell: `Copy-Item .env.example .env`)*

Default value in `client/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Commands to Run the Application

Open two terminals from the repository root:

### Start the Backend Server
```bash
cd server
npm start
```
The API server starts on `http://localhost:5000` (or the `PORT` configured in `server/.env`).

### Start the Frontend Development Server
```bash
cd client
npm run dev
```
Vite serves the frontend locally (typically at `http://localhost:5173`).

### Additional Frontend Checks
```bash
cd client
npm run lint     # Run Oxlint checks
npm run build    # Create production bundle in client/dist/
```

---

## API Module Overview

All protected routes require `Authorization: Bearer <token>`.

| Module | Base Path | Endpoints |
| :--- | :--- | :--- |
| Health Check | `/api/health` | `GET /` |
| Authentication | `/api/auth` | `POST /register`, `POST /login` |
| User Profile | `/api/users` | `GET /profile` |
| Settings | `/api/settings` | `GET /`, `PUT /` |
| Clients | `/api/clients` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id` |
| Products & Services | `/api/products` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id` |
| Invoices | `/api/invoices` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `PATCH /:id/status`, `DELETE /:id` |
| Quotations | `/api/quotations` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `PATCH /:id/status`, `POST /:id/convert`, `DELETE /:id` |
| Recurring Invoices | `/api/recurring-invoices` | `POST /`, `GET /`, `GET /upcoming`, `GET /:id`, `PUT /:id`, `PATCH /:id/status`, `POST /:id/generate`, `DELETE /:id` |

---

## Screenshots

> Replace these placeholders with actual application screenshots before publishing.

| Screen | Preview |
| :--- | :--- |
| **Dashboard** | `![Dashboard Screenshot](./docs/screenshots/dashboard.png)` |
| **Create Invoice & Live Preview** | `![Create Invoice Screenshot](./docs/screenshots/create-invoice.png)` |
| **Invoice History & Tracking** | `![Invoice Tracking Screenshot](./docs/screenshots/invoice-tracking.png)` |
| **Quotations & Recurring Invoices** | `![Quotations Screenshot](./docs/screenshots/quotations.png)` |
| **Settings** | `![Settings Screenshot](./docs/screenshots/settings.png)` |
