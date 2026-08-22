# AI-Assisted SOC Alert & Incident Management System

A production-style Security Operations Center (SOC) web application for alert triage, incident response, impacted asset tracking, response action logging, and AI-assisted threat intelligence powered by Google Gemini 2.5 Flash.

---

## Project Overview

The **AI-Assisted SOC Alert & Incident Management System** centralizes core SOC operations into an integrated web platform. In standard security operations, analysts face alert fatigue, investigate high volumes of heterogeneous alerts, evaluate impacted assets, coordinate incident ownership, and document containment actions. 

This project provides a robust, relational three-tier foundation (Node.js, Express, PostgreSQL, Vanilla JavaScript) enhanced by **server-side AI capabilities** for Tier-1 alert triage and multi-source incident intelligence. The system operates strictly under a **human-in-the-loop** model: AI assists analysts with structured assessments and recommendations, but all operational and containment actions require human approval.

---

## Key Features

### Core SOC Capabilities
* **Alert Management**: Ingest, search, filter, and track security alerts by severity (`Low`, `Medium`, `High`, `Critical`) and status (`New`, `In Progress`, `Closed`).
* **Incident Management**: Escalate alerts to incidents, track lifecycle states (`Open`, `In Progress`, `Resolved`, `Closed`), and view comprehensive timelines.
* **Impacted Asset Tracking**: Register monitored infrastructure assets (workstations, servers, domain controllers, databases) and link them to active incidents to map blast radius.
* **Response Action Logging**: Document containment, eradication, and recovery response actions with timestamps and action types.
* **Analyst & Manager Workflows**: Role-aware interface supporting analyst investigation and manager analyst assignment.
* **Role-Based Access Control (RBAC)**: Enforced authorization across `Analyst`, `Manager`, and `Administrator` roles.
* **Audit Logging**: Every operational change and AI analysis is logged to the `log_entry` table for audit compliance.
* **PostgreSQL Persistence**: Fully relational schema with foreign key integrity and cascading constraints.

### AI Security Features (Powered by Gemini 2.5 Flash)
* **AI Alert Triage (`POST /api/ai/alerts/:id/analyze`)**:
  * **Automated Risk Scoring**: 0–100 numerical risk metric based on technical indicators.
  * **Assessed Severity**: Normalized severity assessment (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
  * **Threat Classification**: Categorizes alerts (e.g., *Brute Force Authentication*, *Suspicious Process Execution*, *Phishing*, *C2 Communication*).
  * **Evidence-Based MITRE ATT&CK Mapping**: Maps alerts to MITRE techniques with confidence scoring. If insufficient evidence exists, it strictly returns `"N/A"` rather than hallucinating techniques.
  * **Analyst Reasoning**: Generates a technical assessment justifying the severity and threat classification.
  * **Advisory Recommended Actions**: Provides targeted investigation and containment next steps.
* **AI Incident Intelligence (`POST /api/ai/incidents/:id/analyze`)**:
  * **Multi-Source Context Synthesis**: Aggregates incident details, all linked alerts, affected infrastructure assets, and historical response actions into a unified context.
  * **Executive Summary**: High-level overview of the incident scope and timeline.
  * **Threat Assessment & Blast Radius**: In-depth evaluation of attacker objectives and potential systemic impact.
  * **Key Indicators Extraction**: Extracts specific IOCs, IPs, compromised assets, and anomalous behaviors.
  * **Multi-Technique MITRE Mapping**: Maps correlated attack techniques across the incident lifecycle.
  * **Prioritized Investigation Steps**: Concrete technical steps for the SOC team to investigate root cause.
  * **Recommended Response Plan**: Comprehensive containment, eradication, and recovery strategy.
* **Human-in-the-Loop Safety**: AI outputs are strictly advisory. The platform never automatically executes security actions without explicit analyst confirmation.

---

## System Architecture

```text
┌────────────────────────────────────────────────────────┐
│             Presentation Layer (HTML5 / CSS3 / JS)     │
│   • Alerts Dashboard   • Incident Details & Timeline   │
│   • AI Triage Modal    • AI Incident Intelligence UI   │
└───────────────────────────┬────────────────────────────┘
                            │ (Authenticated REST API / JWT)
                            ▼
┌────────────────────────────────────────────────────────┐
│             Application Layer (Node.js / Express)      │
│   • Auth Middleware (JWT)  • RBAC Authorization        │
│   • Rate Limiting          • AI Response Validators    │
│   • Controllers & Services • Audit Logger             │
└─────────────┬────────────────────────────┬─────────────┘
              │                            │
              ▼                            ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│   PostgreSQL Database    │  │   Server-Side AI Service │
│   • Alerts & Incidents   │  │   • Prompt Builder       │
│   • Assets & Responses   │  │   • Schema Validator     │
│   • Users & Audit Logs   │  │   • Native HTTPS Fetch   │
└──────────────────────────┘  └────────────┬─────────────┘
                                           │ (Server-Side HTTPS)
                                           ▼
                              ┌──────────────────────────┐
                              │  Google Gemini 2.5 Flash │
                              │  REST API (Structured)   │
                              └──────────────────────────┘
```

### Operational & AI Workflow

```text
Security Alert Ingestion
           │
           ▼
     AI Alert Triage ────► [Risk Score / Severity / Threat / Evidence-Based MITRE]
           │
           ▼
Manual Escalation to Incident
           │
           ▼
Incident Context Synthesis ──► [Alerts + Affected Assets + Recorded Responses]
           │
           ▼
AI Incident Intelligence ────► [Executive Summary / Threat Scope / IR Plan]
           │
           ▼
Human Analyst Review & Action Execution
           │
           ▼
Audit Logging & Status Update
```

---

## AI Architecture & Guardrails

* **Server-Side Execution**: All Gemini API calls originate strictly from the backend service using native Node.js `fetch`. API keys are never exposed to the client browser.
* **Configurable LLM Model**: Defaults to `gemini-2.5-flash` with runtime configuration via `GEMINI_MODEL` and `GEMINI_API_KEY`.
* **Strict JSON Schema Validation**: Model responses are parsed and validated against strict schemas before reaching the client:
  * Alert triage schema validates: `riskScore`, `severity`, `threatType`, `mitreTechnique` (`id`, `name`, `confidence`), `reasoning`, and `recommendedActions`.
  * Incident intelligence schema validates: `summary`, `threatAssessment`, `keyIndicators`, `mitreTechniques`, `investigationSteps`, and `recommendedResponse`.
* **Evidence-Based MITRE Mapping**: Prompts explicitly prohibit guessing. If evidence is insufficient, the system enforces a standardized fallback:
  ```json
  {
    "id": "N/A",
    "name": "Insufficient evidence",
    "confidence": 0
  }
  ```
* **Audit Trail**: Every invocation of AI triage (`AI_ANALYZE_ALERT`) and incident intelligence (`AI_ANALYZE_INCIDENT`) is recorded in the PostgreSQL `log_entry` table with user attribution.

---

## Technology Stack

* **Backend**: Node.js (v18+), Express.js (v5)
* **Database**: PostgreSQL (v14+) with `pg` connection pooling
* **AI Provider**: Google Gemini REST API (`gemini-2.5-flash`)
* **Frontend**: Vanilla JavaScript (ES6+), HTML5, CSS3 (No bulky frontend frameworks)
* **Authentication & Security**: JSON Web Tokens (`jsonwebtoken`), `bcrypt`, `express-rate-limit`

---

## Database Schema (Core Tables)

| Table | Description |
|---|---|
| `app_user` | User accounts, password hashes, and roles (`Analyst`, `Manager`, `Administrator`). |
| `alert` | Security alerts with severity, status, creator, and linked incident foreign key. |
| `incident` | Escalated incidents with priority, lifecycle status, and assigned analyst. |
| `asset` | Monitored infrastructure assets with hostname/name, type, IP, and criticality. |
| `incident_asset` | Junction table mapping many-to-many relationships between incidents and assets. |
| `response_action` | Documented containment and recovery actions linked to incidents. |
| `log_entry` | System-wide audit log for all mutations, escalations, assignments, and AI analyses. |

---

## API Endpoints

### AI Security Endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/ai/alerts/:id/analyze` | Authenticated | Analyzes an alert and returns risk score, threat type, MITRE technique, and recommendations. |
| `POST` | `/api/ai/incidents/:id/analyze` | Authenticated | Synthesizes incident, alerts, assets, and responses into comprehensive incident intelligence. |

### Authentication Endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/login` | Public | Authenticates user credentials and returns a signed JWT. |

### Alert Management Endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/v1/alerts` | Authenticated | Lists all security alerts (ordered by timestamp descending). |
| `POST` | `/api/v1/alerts` | Analyst | Creates a new security alert. |
| `GET` | `/api/v1/alerts/:id` | Authenticated | Retrieves details for a specific alert. |
| `PUT` | `/api/v1/alerts/assign` | Analyst | Manually links an alert to an existing incident. |
| `PUT` | `/api/v1/alerts/:id/status` | Analyst | Updates alert status (`New`, `In Progress`, `Closed`). |

### Incident Management Endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/v1/incidents` | Authenticated | Lists all incidents with assigned analyst names. |
| `GET` | `/api/v1/incidents/:id` | Authenticated | Retrieves detailed incident record. |
| `POST` | `/api/v1/alerts/:id/convert` | Analyst | Escalates a security alert into an incident record. |
| `PUT` | `/api/v1/incidents/:id/status` | Analyst | Updates incident lifecycle status (`Open`, `In Progress`, `Resolved`, `Closed`). |
| `POST` | `/api/assign` | Manager | Assigns an analyst to an incident. |

### Asset & Response Action Endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/v1/assets` | Authenticated | Lists all registered infrastructure assets. |
| `POST` | `/api/v1/assets` | Authenticated | Registers a new asset. |
| `POST` | `/api/v1/assets/link-incident` | Authenticated | Links an asset to an incident. |
| `GET` | `/api/v1/assets/incident/:id` | Authenticated | Retrieves assets impacted by a specific incident. |
| `GET` | `/api/v1/responses` | Authenticated | Lists all response actions across the system. |
| `POST` | `/api/v1/responses` | Authenticated | Documents a new response action for an incident. |
| `GET` | `/api/v1/responses/incident/:id` | Authenticated | Retrieves response timeline for a specific incident. |

### User Management Endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/users` | Administrator | Lists all platform users. |
| `POST` | `/users` | Administrator | Creates a new user account. |
| `PUT` | `/users/:id` | Administrator | Updates user details. |
| `DELETE` | `/users/:id` | Administrator | Removes a user account. |
| `GET` | `/users/analysts` | Authenticated | Lists users with the `Analyst` role for assignments. |

---

## Security Considerations

* **Token-Based Authentication**: Stateless JWT verification on all protected routes with secret key validation.
* **Role-Based Access Control (RBAC)**: Fine-grained middleware authorization restricting administrative tasks to `Administrator`, incident assignment to `Manager`, and triage/escalations to `Analyst`.
* **API Rate Limiting**: `express-rate-limit` enforces rate limits (`100 write req/15m`, `300 read req/15m`) to mitigate abuse and denial-of-service attempts.
* **Server-Side API Key Protection**: AI credentials remain strictly in server environment variables and are never transmitted to clients.
* **Defensive AI Output Validation**: Strict schema enforcement and sanitization ensure malformed or unexpected model responses are intercepted before reaching the UI.
* **Prompt Injection Defense**: Security prompts strictly isolate user-controlled alert data from instructional directives and enforce pure JSON outputs.
* **Complete Audit Trail**: All alert escalations, status modifications, analyst assignments, and AI triage requests are recorded in `log_entry`.

---

## Testing & Verification

The AI triage and incident intelligence pipelines are covered by automated unit, validation, and endpoint integration tests:

```bash
cd backend
node test_ai_triage.js
```

### Verified Test Results
```text
=== Running AI Alert Triage Unit & Integration Tests ===

✓ validateAiAnalysis accepts fully valid triage object
✓ validateAiAnalysis normalizes riskScore bounds
✓ validateAiAnalysis handles evidence-based MITRE default (N/A / Insufficient evidence)
✓ validateAiAnalysis rejects invalid severity
✓ validateAiAnalysis rejects missing threatType or reasoning
✓ validateAiAnalysis rejects empty recommendedActions
✓ validateAiAnalysis converts single string recommendedAction to array
✓ buildTriagePrompt includes alert details and strict schema guidelines
✓ validateIncidentAnalysis accepts fully valid incident intelligence object
✓ validateIncidentAnalysis handles evidence-based MITRE default (N/A / Insufficient evidence)
✓ validateIncidentAnalysis rejects missing summary or threatAssessment
✓ buildIncidentPrompt aggregates incident, alerts, assets, and responses
✓ POST /api/ai/alerts/1/analyze returns 401 if unauthenticated
✓ POST /api/ai/alerts/abc/analyze returns 400 for invalid ID
✓ POST /api/ai/alerts/99999/analyze returns 404 when alert does not exist
✓ POST /api/ai/alerts/1/analyze returns 200 with validated triage schema
✓ POST /api/ai/alerts/1/analyze handles upstream AI service errors gracefully
✓ POST /api/ai/incidents/1/analyze returns 401 if unauthenticated
✓ POST /api/ai/incidents/99999/analyze returns 404 when incident does not exist
✓ POST /api/ai/incidents/1/analyze returns 200 with validated incident intelligence schema

========================================
Results: 20 passed, 0 failed
========================================
```

---

## Installation & Setup

### Prerequisites
* **Node.js**: v18.0.0 or higher
* **npm**: v8.0.0 or higher
* **PostgreSQL**: v14 or higher
* **Google Gemini API Key**: [Google AI Studio](https://aistudio.google.com/)

### 1) Clone Repository
```bash
git clone https://github.com/fidhaismail/SOC-Alert-and-Incident-Management-System.git
cd SOC-Alert-and-Incident-Management-System
```

### 2) Initialize PostgreSQL Database
```bash
# Create the database
createdb soc_db

# Initialize tables and constraints
psql -d soc_db -f database/schema.sql
```

### 3) Configure Environment Variables
Create a `backend/.env` file from `backend/.env.example`:

```bash
cp backend/.env.example backend/.env
```

Ensure `backend/.env` contains the required configuration:
```env
DB_USER=your_postgres_user
DB_HOST=localhost
DB_NAME=soc_db
DB_PASSWORD=your_postgres_password
DB_PORT=5432

JWT_SECRET=your_jwt_secret_key
PORT=4000

# Gemini AI Configuration
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

> **Note**: Never commit your actual `GEMINI_API_KEY` or `JWT_SECRET` to version control.

### 4) Install Dependencies
```bash
cd backend
npm install
```

### 5) Run the Application
```bash
# Start backend server
npm start
```

The application will be accessible at: `http://127.0.0.1:4000`

---

## Screenshots / Demo

### Alerts Dashboard
![Alerts Dashboard](docs/screenshots/alerts_dashboard.png)
*View and filter security alerts with one-click AI analysis, manual escalation, and status management.*

### AI Alert Triage Modal
![AI Alert Triage Modal](docs/screenshots/ai_alert_triage.png)
*Real-time risk scoring (0–100), threat classification, evidence-based MITRE ATT&CK mapping, and advisory next steps.*

### Incident Dashboard & Impacted Assets
![Incident Dashboard](docs/screenshots/incident_dashboard.png)
*Track incident lifecycle, assigned analysts, impacted infrastructure assets, and response timeline.*

### AI Incident Intelligence Modal
![AI Incident Intelligence Modal](docs/screenshots/ai_incident_intelligence.png)
*Synthesized executive summary, threat scope analysis, key IOC extraction, and structured response plans.*

---

## Future Improvements *(Not Currently Implemented)*

The following features represent potential architectural expansions and are **not** currently part of the active implementation:

* **Real-Time SIEM Ingestion**: Webhook and Syslog connectors for automated ingestion from Wazuh, Splunk, or Elastic.
* **Automated Notification Dispatch**: Webhooks for Slack, Microsoft Teams, or PagerDuty incident alerting.
* **Advanced Visual Analytics**: Metric aggregation charts for Mean Time to Detect (MTTD) and Mean Time to Respond (MTTR).
* **Exportable Incident Reports**: Automated PDF/CSV export for post-incident audit reviews.
* **Containerized Deployment**: Multi-container Docker Compose configuration for PostgreSQL, API, and reverse proxy.

---

## License

This project is licensed under the ISC License.
