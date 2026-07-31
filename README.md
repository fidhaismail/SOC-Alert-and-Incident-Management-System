# SOC Alert & Incident Management System

A database-driven Security Operations Center (SOC) workflow application for managing alerts, incidents, analyst assignments, affected assets, and response actions.

## Project Overview

The **SOC Alert & Incident Management System** centralizes core SOC operations in a single web platform.

In a typical SOC workflow, analysts receive alerts from monitoring sources, investigate severity and scope, escalate high-risk alerts into incidents, assign ownership, link affected assets, and document containment/recovery actions. This project implements that process end-to-end using a Node.js/Express backend, PostgreSQL database, and HTML/CSS frontend.

### Goals

- Provide structured tracking of alerts and incidents.
- Improve analyst coordination through assignment and role-based access.
- Maintain clear visibility of impacted assets and response timelines.
- Support consistent SOC reporting and operational handoffs.

## Features

### Alert Management

- Create and list security alerts.
- Track alert severity and status.
- Escalate alerts into incidents.
- Link alerts to existing incidents.

### Incident Management

- Create/manage incident records.
- Update incident lifecycle states (Open, In Progress, Resolved, Closed).
- View incident details with linked assets and response history.

### Analyst Assignment and Access Control

- Assign analysts to incidents (manager workflow).
- Role-aware behavior for **Analyst**, **Manager**, and **Administrator** users.
- Authenticated API access with token-based authorization.

### Asset and Impact Tracking

- Register monitored assets.
- Link assets to incidents to document impact scope.

### Response Action Logging

- Record incident response actions with type, description, and timestamps.
- Review response activity by incident.

### Dashboard and Operations View

- SOC dashboard summary for alert/incident activity.
- Search/filter support across operational lists.

## System Architecture

The project follows a **three-tier architecture**:

1. **Presentation Layer**: HTML + CSS
2. **Application Layer**: Node.js + Express.js
3. **Data Layer**: PostgreSQL

```text
Presentation (HTML/CSS pages)
            │
            ▼
Application API (Node.js + Express.js)
            │
            ▼
PostgreSQL Database
```

## Database Schema (Core Tables)

The system centers on these core entities and relationships:

| Table | Purpose |
|---|---|
| **Users** (`app_user`) | Stores SOC user accounts, credentials, and roles (Analyst/Manager/Administrator). |
| **Alerts** (`alert`) | Stores detected security alerts, severity, status, creator, and optional incident linkage. |
| **Incidents** (`incident`) | Stores escalated incident records, priority, status, timestamps, and assigned analyst. |
| **Assets** (`asset`) | Stores infrastructure assets that may be affected by incidents. |
| **Incident_Alerts** (logical mapping) | Represents alert-to-incident association. In the current schema this is handled via `alert.incident_id`. |
| **Incident_Assets** (`incident_asset`) | Junction table linking incidents and impacted assets (many-to-many). |
| **Response_Actions** (`response_action`) | Stores documented response actions performed during incident handling. |

> Additional operational logging is stored in `log_entry`.

## Technology Stack

- **Frontend**: HTML, CSS, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL
- **Authentication/Security**: JWT, bcrypt, express-rate-limit

## Tools Used

- **draw.io** — architecture and workflow diagrams
- **dbdiagram.io** — schema modeling
- **GitHub** — version control and collaboration

## Repository Structure

```text
SOC-Alert-and-Incident-Management-System/
├── backend/
│   ├── package.json
│   ├── server.js
│   └── src/
│       ├── app.js
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── services/
│       └── utils/
├── database/
│   └── schema.sql
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── alerts/
│   ├── incidents/
│   ├── assets/
│   ├── responses/
│   ├── users/
│   └── shared/
├── docs/
│   ├── SRS.pdf
│   ├── SDD.pdf
│   └── user_manual.md
└── README.md
```

## Installation & Setup

### Prerequisites

- Node.js (18+ recommended)
- npm
- PostgreSQL (14+ recommended)

### 1) Clone the repository

```bash
git clone https://github.com/fidhaismail/SOC-Alert-and-Incident-Management-System.git
cd SOC-Alert-and-Incident-Management-System
```

### 2) Create and initialize the PostgreSQL database

```bash
createdb soc_db
psql -d soc_db -f database/schema.sql
```

### 3) Configure backend environment variables

Create `/backend/.env`:

```env
DB_USER=your_postgres_user
DB_HOST=localhost
DB_NAME=soc_db
DB_PASSWORD=your_postgres_password
DB_PORT=5432
JWT_SECRET=replace_with_a_secure_secret
PORT=4000
```

### 4) Install backend dependencies

```bash
cd backend
npm install
```

### 5) Run the application

```bash
npm start
```

Then open: `http://127.0.0.1:4000`

## Demo Workflow

1. Analyst logs in and creates new alerts.
2. High-priority alerts are escalated to incidents.
3. Manager assigns an analyst to each incident.
4. Analyst links affected assets to incidents.
5. Analyst records response actions and updates statuses.
6. Team reviews progress from incident and dashboard views.

## Team Members

| Name | Role |
|---|---|
| Fidha Ismail | Project Lead / Development |
| Additional Team Members | SOC domain analysis, testing, documentation |

## Project Deliverables

- Software Requirements Specification (**SRS**)
- Software Design Document (**SDD**)
- PostgreSQL schema implementation (`database/schema.sql`)
- User Manual (`docs/user_manual.md`)
- Working SOC web application demo

## Future Improvements

- Real-time alert ingestion and notification pipeline
- SIEM integration connectors
- Advanced reporting and analytics dashboards
- Audit-ready export and incident timeline reports
- Optional containerized deployment for easier environment setup
