CREATE TABLE app_user (
    user_id SERIAL PRIMARY KEY,
    user_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('Analyst', 'Manager', 'Administrator')),
    failed_login_attempts INT NOT NULL DEFAULT 0,
    locked_until TIMESTAMP NULL
);

CREATE TABLE incident (
    incident_id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    incident_status VARCHAR(20) NOT NULL CHECK (incident_status IN ('Open', 'In Progress', 'Resolved', 'Closed')),
    priority VARCHAR(20) NOT NULL CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    assigned_analyst_id INT,
    FOREIGN KEY (assigned_analyst_id) REFERENCES app_user(user_id) ON DELETE SET NULL
);

CREATE TABLE alert (
    alert_id SERIAL PRIMARY KEY,
    alert_description TEXT NOT NULL,
    severity_level VARCHAR(20) NOT NULL CHECK (severity_level IN ('Low', 'Medium', 'High', 'Critical')),
    status VARCHAR(20) NOT NULL CHECK (status IN ('New', 'In Progress','Closed')),
    alert_timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT NOT NULL,
    incident_id INT,
    FOREIGN KEY (incident_id) REFERENCES incident(incident_id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES app_user(user_id) ON DELETE CASCADE
);

CREATE TABLE asset(
	asset_id SERIAL PRIMARY KEY,
	asset_name VARCHAR(100) NOT NULL,
	asset_type VARCHAR(50) NOT NULL,
	ip_address VARCHAR(45),
	criticality VARCHAR(20) NOT NULL CHECK(criticality in('Low','Medium','High','Critical'))
);

CREATE TABLE incident_asset (
    incident_id INT NOT NULL,
    asset_id INT NOT NULL,
    PRIMARY KEY (incident_id, asset_id),
    FOREIGN KEY (incident_id) REFERENCES incident(incident_id) ON DELETE CASCADE,
    FOREIGN KEY (asset_id) REFERENCES asset(asset_id) ON DELETE CASCADE
);

CREATE TABLE response_action (
    action_id SERIAL PRIMARY KEY,
    incident_id INT NOT NULL,
    action_type VARCHAR(100) NOT NULL,
    action_description TEXT NOT NULL,
    action_timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (incident_id) REFERENCES incident(incident_id) ON DELETE CASCADE
);

CREATE TABLE log_entry (
    log_id SERIAL PRIMARY KEY,
    incident_id INT NULL,
    user_id INT NOT NULL,
    action_type VARCHAR(100) NOT NULL,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    description TEXT,
    FOREIGN KEY (incident_id) REFERENCES incident(incident_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES app_user(user_id) ON DELETE CASCADE
);
