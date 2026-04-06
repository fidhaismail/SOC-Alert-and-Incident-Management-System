# Security Operations Guide

## HTTPS / TLS Deployment

- Set `ENABLE_HTTPS=true` to run the Node server with TLS certificates.
- Configure:
  - `SSL_KEY_PATH` (private key file)
  - `SSL_CERT_PATH` (certificate file)
- Set `ENFORCE_HTTPS=true` behind reverse proxies/load balancers to reject non-HTTPS requests.
- Optionally set `ALLOWED_ORIGINS` as a comma-separated whitelist for browser clients.

## Authentication and Account Locking

- Login uses email/password and JWT.
- Accounts are locked after repeated failed logins.
- Administrators can reactivate accounts:
  - `PUT /api/admin/users/:id/unlock`

## Backup and Recovery

### Recommended Backup Strategy

- Use infrastructure or scheduler-based `pg_dump` backups.
- Frequency: at least daily.
- Retention: at least 30 days.
- Store backups encrypted and access-restricted.

### Operational Access Control

- Only administrators should have backup operation access.
- Application endpoint to record controlled backup trigger:
  - `POST /api/admin/backup`
- All backup trigger operations are audit logged.

### Basic Restore Procedure

1. Provision target PostgreSQL database.
2. Restore from approved backup (`psql` or `pg_restore`).
3. Validate key tables (`app_user`, `alert`, `incident`, `asset`, `response_action`, `log_entry`).
4. Repoint application environment to restored database and validate login + critical workflows.
