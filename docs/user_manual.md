# SOC Portal User Manual

## 1. Purpose
This manual explains how to use the **SOC Alert and Incident Management System** website for daily SOC operations.

---

## 2. Getting Started

### 2.1 Open the Website
1. Open your browser.
2. Go to the SOC Portal URL provided by your team.

### 2.2 Log In
1. Enter your **Username**.
2. Enter your **Password**.
3. Click **Login**.

After login, you are redirected based on role:
- **Administrator** → Users page
- **Manager** → Incidents page
- **Analyst** → Alerts page

### 2.3 Log Out
- Click **Logout** from the top navigation bar.

---

## 3. Roles and Permissions

### Analyst
- Create alerts
- View alerts and incidents
- Escalate alert to incident
- Link alert to incident
- Update status on owned/assigned alerts
- Update status on assigned incidents
- Create assets and link assets to incidents
- Create response actions

### Manager
- View alerts and incidents
- Update alert and incident statuses
- Assign analysts to incidents

### Administrator
- Full user management (create, edit, delete users)
- View alerts and incidents
- Update alert and incident statuses

---

## 4. Main Modules

### 4.1 Dashboard
Path: `/index.html`

Shows:
- Critical alerts count
- High alerts count
- Open/In-Progress incidents count
- Response actions count
- Recent activity feed

---

### 4.2 Alerts
Paths:
- List: `/alerts/list.html`
- Create: `/alerts/create.html`

### 4.2.1 Create Alert
1. Open **New Alert**.
2. Enter:
   - Alert description
   - Severity (Low / Medium / High / Critical)
3. Click **Create**.

### 4.2.2 Search and Filter
On Alerts list page, use:
- Search box (ID/description)
- Severity filter
- Status filter

### 4.2.3 Update Alert Status
From each row, change status using dropdown:
- New
- In Progress
- Closed

### 4.2.4 Escalate Alert to Incident (Analyst)
1. Click **Escalate** on an alert row.
2. System creates a new incident from that alert.

### 4.2.5 Link Alert to Existing Incident (Analyst)
1. Enter **Alert ID** and **Incident ID** in link fields.
2. Click **Link Alert → Incident**.

---

### 4.3 Incidents
Path: `/incidents/list.html`

### 4.3.1 Search and Filter
Use:
- Search box (ID/title)
- Priority filter
- Status filter

### 4.3.2 Update Incident Status
Change status via dropdown:
- Open
- In Progress
- Resolved
- Closed

### 4.3.3 View Incident Detail
1. Click **View** on an incident row.
2. Detail panel shows:
   - Incident summary
   - Assigned analyst
   - Linked assets
   - Response timeline

### 4.3.4 Assign Analyst (Manager)
1. Select incident in **Assign Incident** dropdown.
2. Select analyst in **Assign Analyst** dropdown.
3. Click **Assign Analyst (Manager)**.

### 4.3.5 Link Asset to Incident (Analyst)
1. Select incident and asset.
2. Click **Link Asset**.

### 4.3.6 Add Response Action (Analyst)
1. Select incident.
2. Enter action type and description.
3. Click **Add Response**.

---

### 4.4 Assets
Path: `/assets/list.html`

### 4.4.1 Add Asset (Analyst)
1. Fill:
   - Asset name
   - Asset type
   - IP address (optional)
   - Criticality
2. Click **Add Asset**.

### 4.4.2 Browse Assets
- Search by ID/name/type
- Filter by criticality
- Use pagination controls

---

### 4.5 Responses
Path: `/responses/list.html`

### 4.5.1 Add Response Action (Analyst)
1. Enter:
   - Incident ID
   - Action type
   - Action description
2. Click **Add Action**.

### 4.5.2 Filter Responses
- Filter table by incident ID using the input field.

---

### 4.6 User Management (Administrator)
Path: `/users/list.html`

### 4.6.1 Create User
1. Enter name, email, password, role.
2. Click **Create User**.

### 4.6.2 Edit User
1. Click **Edit** on a user row.
2. Update name, email, role.
3. Click **Update User**.

### 4.6.3 Delete User
1. Click **Delete**.
2. Confirm deletion.

---

## 5. Field Values Reference

### Alert Severity
- Low
- Medium
- High
- Critical

### Alert Status
- New
- In Progress
- Closed

### Incident Priority
- Low
- Medium
- High
- Critical

### Incident Status
- Open
- In Progress
- Resolved
- Closed

### User Roles
- Analyst
- Manager
- Administrator

---

## 6. Common Issues and Tips

- **Login failed**: verify username/password with your administrator.
- **Access denied**: your role does not have permission for that action.
- **Unexpected redirect to login**: your token may be missing/expired; log in again.
- **No records shown**: clear filters/search and refresh the page.

---

## 7. Recommended SOC Workflow
1. Analyst creates alerts.
2. Analyst escalates critical alerts to incidents.
3. Manager assigns analysts to incidents.
4. Analyst links affected assets.
5. Analyst logs response actions.
6. Team tracks progress via dashboard and incident statuses.
