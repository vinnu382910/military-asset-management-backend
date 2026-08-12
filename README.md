# Kristallball Military Asset Management Backend API

Express Node.js Backend API for the Kristallball Military Asset Management System.

## Stack
- Node.js & Express
- PostgreSQL / Supabase
- JSON Web Tokens (JWT) & BcryptJS
- Helmet & CORS

## Setup Instructions

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables in `.env`:
   ```env
   PORT=5000
   JWT_SECRET=your_jwt_secret
   DATABASE_URL=postgresql://postgres.xxx:password@aws-0-ap-south-1.pooler.supabase.com:5432/postgres
   ```

3. Start server:
   ```bash
   npm run dev
   ```

## Routes
- `POST /auth/login`
- `GET /auth/me`
- `GET /dashboard/metrics`
- `GET /dashboard/bases`
- `GET /dashboard/equipment-types`
- `GET /purchases`, `POST /purchases`
- `GET /transfers`, `POST /transfers`
- `GET /assignments`, `POST /assignments`
- `GET /expenditures`, `POST /expenditures`
- `GET /audit-logs`
