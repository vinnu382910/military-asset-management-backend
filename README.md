# Kristallball - Military Asset Management System

An enterprise-grade **Military Asset Management System** built to track critical defense assets (vehicles, weapons, ammunition, gear) across multiple bases. The system ensures end-to-end inventory visibility, operational accountability, role-based access control (RBAC), atomic database transfer transactions, and automated central audit logging.

---

## Live Links & Repository Links

- **Live Frontend Dashboard**: [https://military-asset-management-fronted.vercel.app/login](https://military-asset-management-fronted.vercel.app/login) (Deployed on Vercel)
- **Live Backend API**: [https://military-asset-management-backend-p69f.onrender.com](https://military-asset-management-backend-p69f.onrender.com) (Deployed on Render)
- **Frontend GitHub Repository**: [https://github.com/vinnu382910/military-asset-management-fronted](https://github.com/vinnu382910/military-asset-management-fronted)
- **Backend GitHub Repository**: [https://github.com/vinnu382910/military-asset-management-backend](https://github.com/vinnu382910/military-asset-management-backend)

---

## Core Objectives & System Features

1. **End-to-End Inventory Visibility**:
   Calculates real-time opening balances, net movements (purchases + transfers in - transfers out), personnel assignments, expenditures, and closing balances dynamically without data duplication.
2. **Operational Accountability & Atomic Transfers**:
   Executes cross-base stock transfers atomically using PostgreSQL database transactions (`BEGIN ... COMMIT / ROLLBACK`).
3. **Granular Security (RBAC)**:
   - **Admin**: Global unrestricted access across all military installations.
   - **Base Commander**: Automatically restricted to their assigned base (Fort Alpha #1). Backend API parameter validation blocks IDOR attempts to access or mutate other bases.
   - **Logistics Officer**: Restricted strictly to stock acquisitions and cross-base transfers.
4. **Auditability**:
   Automatically logs every mutation operation (purchases, transfers, assignments, expenditures) into a central `audit_logs` table.

---

## Core Mathematical Model

The system dynamically computes stock levels using Common Table Expressions (CTEs) in PostgreSQL:

$$\text{Net Movement} = \text{Purchases} + \text{Transfers In} - \text{Transfers Out}$$

$$\text{Closing Balance} = \text{Opening Balance} + \text{Net Movement} - \text{Assigned} - \text{Expended}$$

---

## System Architecture

```mermaid
graph TD
    Client["React 18 + Vite SPA (Vercel)"]
    API["Express.js Node.js Backend API (Render)"]
    Auth["JWT Authentication & RBAC Middleware"]
    DB[("Supabase PostgreSQL Database")]

    Client -->|HTTP REST Requests + JWT| API
    API --> Auth
    Auth -->|Validated & Base Scoped Queries| DB
    DB -->|Aggregated CTE Inventory Metrics| API
    API -->|JSON Responses| Client
```

---

## Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    BASES ||--o{ USERS : "assigned to"
    BASES ||--o{ PURCHASES : "receives"
    BASES ||--o{ TRANSFERS : "source / destination"
    BASES ||--o{ ASSIGNMENTS : "allocated at"
    BASES ||--o{ EXPENDITURES : "consumed at"
    EQUIPMENT_TYPES ||--o{ PURCHASES : "categorizes"
    EQUIPMENT_TYPES ||--o{ TRANSFERS : "transferred"
    EQUIPMENT_TYPES ||--o{ ASSIGNMENTS : "assigned"
    EQUIPMENT_TYPES ||--o{ EXPENDITURES : "expended"
    USERS ||--o{ AUDIT_LOGS : "logs actions"

    BASES {
        int id PK
        string name
        string location
    }

    USERS {
        int id PK
        string username
        string password_hash
        string role
        int base_id FK
    }

    EQUIPMENT_TYPES {
        int id PK
        string name
        string category
    }

    PURCHASES {
        int id PK
        int base_id FK
        int equipment_type_id FK
        int quantity
        decimal unit_cost
        string vendor
        timestamp created_at
    }

    TRANSFERS {
        int id PK
        int source_base_id FK
        int destination_base_id FK
        int equipment_type_id FK
        int quantity
        string status
        int initiated_by FK
        timestamp timestamp
    }

    ASSIGNMENTS {
        int id PK
        int base_id FK
        int equipment_type_id FK
        int quantity
        string assigned_to
        int assigned_by FK
        timestamp created_at
    }

    EXPENDITURES {
        int id PK
        int base_id FK
        int equipment_type_id FK
        int quantity
        string reason
        int logged_by FK
        timestamp created_at
    }

    AUDIT_LOGS {
        int id PK
        int user_id FK
        string action
        string details
        timestamp created_at
    }
```

---

## Role-Based Access Control (RBAC) Matrix

| Endpoint / Action | Admin | Base Commander | Logistics Officer |
|---|---|---|---|
| **View Dashboard Metrics** | Global (All Bases) | Base Scoped (Assigned Base Only) | Global View |
| **Log Purchases** | Allowed (Any Base) | Base Scoped (Assigned Base Only) | Allowed |
| **Execute Transfers** | Allowed (Any Base) | Base Scoped (Source must be assigned base) | Allowed |
| **Log Personnel Assignments** | Allowed | Base Scoped (Assigned Base Only) | Restricted (403) |
| **Log Consumed Expenditures** | Allowed | Base Scoped (Assigned Base Only) | Restricted (403) |
| **View Audit Trail Logs** | Global Audit Trail | Base Scoped Audit Trail | Restricted (403) |

---

## Sample Test Credentials

| Role | Username | Password | Access Scope |
|---|---|---|---|
| **Admin** | `admin_user` | `AdminPass123!` | Global Unrestricted Access |
| **Base Commander** | `commander_alpha` | `CommandPass123!` | Fort Alpha (Base #1) |
| **Logistics Officer** | `logistics_officer` | `LogisticsPass123!` | Stock Acquisitions & Cross-Base Transfers |

---

## Directory Structure

```
Kristallball/
├── schema.sql                   # PostgreSQL DDL schema & baseline seed data
├── README.md                    # System documentation
├── backend/                     # Express.js Node API
│   ├── config/
│   │   └── db.js                # PostgreSQL connection pool & helper
│   ├── controllers/
│   │   ├── assetController.js   # Dynamic CTE math calculations & metric aggregation
│   │   ├── assignmentController.js # Asset allocation to personnel
│   │   ├── auditController.js   # Audit trail log retriever
│   │   ├── authController.js    # JWT authentication & user info
│   │   ├── expenditureController.js # Consumed item logging
│   │   ├── purchaseController.js # Stock procurement logging
│   │   └── transferController.js # Atomic SQL transaction transfers
│   ├── middlewares/
│   │   ├── authMiddleware.js    # JWT verification
│   │   ├── loggerMiddleware.js  # Audit trail recorder
│   │   └── rbacMiddleware.js    # Role authorization & base-scoping
│   ├── routes/
│   │   ├── assetRoutes.js
│   │   ├── assignmentRoutes.js
│   │   ├── auditRoutes.js
│   │   ├── authRoutes.js
│   │   ├── expenditureRoutes.js
│   │   ├── purchaseRoutes.js
│   │   └── transferRoutes.js
│   ├── server.js                # Express app entrypoint
│   └── package.json
└── frontend/                    # React 18 + Vite SPA
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.jsx       # Header & mobile drawer toggle
    │   │   ├── Sidebar.jsx      # Role-based menu navigation
    │   │   ├── StatCard.jsx     # Dashboard KPI metric cards
    │   │   └── NetMoveModal.jsx # Net movement breakdown modal
    │   ├── context/
    │   │   └── AuthContext.jsx  # JWT state management
    │   ├── pages/
    │   │   ├── Login.jsx        # Sign-in & demo test accounts panel
    │   │   ├── Dashboard.jsx    # Metrics & inventory equation panel
    │   │   ├── Purchases.jsx    # Stock procurement log form & table
    │   │   ├── Transfers.jsx    # Cross-base transfer form & history table
    │   │   ├── Assignments.jsx  # Personnel allocation & expenditure tabs
    │   │   └── AuditLogs.jsx    # Central audit log stream
    │   ├── services/
    │   │   └── api.js           # Axios instance with auth interceptors
    │   ├── App.jsx              # RoleProtectedRoute routes
    │   ├── main.jsx
    │   └── index.css            # Light theme Tailwind styles
    ├── vite.config.js
    └── package.json
```

---

## Local Setup & Development Guide

### 1. Database Setup
1. Create a PostgreSQL / Supabase project.
2. Execute [`schema.sql`](file:///f:/Kristallball/schema.sql) in your SQL Editor to create tables, indexes, and initial seed accounts.

### 2. Backend Setup
```bash
cd backend
npm install
```
Configure `.env`:
```env
PORT=5000
JWT_SECRET=kristallball_military_secret_key_2026!
DATABASE_URL=postgresql://postgres.xxx:password@aws-0-ap-south-1.pooler.supabase.com:5432/postgres
```
Start server:
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
```
Configure `.env`:
```env
VITE_API_BASE_URL=http://localhost:5000
```
Start dev server:
```bash
npm run dev
```

---

## Developer Contact & Submission Details

- **Developer Name**: Vinay Kalva
- **Email**: [vinaykalva712@gmail.com](mailto:vinaykalva712@gmail.com)
- **Portfolio**: [https://vinay382910.vercel.app/](https://vinay382910.vercel.app/)
- **Project Repository**:
  - Frontend: [github.com/vinnu382910/military-asset-management-fronted](https://github.com/vinnu382910/military-asset-management-fronted)
  - Backend: [github.com/vinnu382910/military-asset-management-backend](https://github.com/vinnu382910/military-asset-management-backend)
- **Submission Date**: August 12, 2026
