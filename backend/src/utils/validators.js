const ROLE_VALUES = ["Analyst", "Manager", "Administrator"];
const ALERT_SEVERITIES = ["Low", "Medium", "High", "Critical"];
const ALERT_STATUSES = ["New", "In Progress", "Closed"];
const INCIDENT_STATUSES = ["Open", "In Progress", "Resolved", "Closed"];
const INCIDENT_PRIORITIES = ["Low", "Medium", "High", "Critical"];
const CRITICALITIES = ["Low", "Medium", "High", "Critical"];

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function validateEnum(value, allowed, fieldName) {
  if (!allowed.includes(value)) {
    throw new Error(`Invalid ${fieldName}`);
  }
}

function validateId(value, fieldName = "id") {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new Error(`Invalid ${fieldName}`);
  }
  return num;
}

function validateText(value, fieldName, min = 1, max = 500) {
  if (!isNonEmptyString(value)) {
    throw new Error(`${fieldName} is required`);
  }
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new Error(`${fieldName} length must be ${min}-${max} characters`);
  }
  return trimmed;
}

function validateEmail(email) {
  if (!isNonEmptyString(email)) {
    throw new Error("email is required");
  }
  const normalized = email.trim().toLowerCase();
  if (normalized.length > 100 || normalized.includes("..")) {
    throw new Error("Invalid email");
  }
  const parts = normalized.split("@");
  if (parts.length !== 2) {
    throw new Error("Invalid email");
  }
  const [localPart, domain] = parts;
  if (!localPart || !domain || localPart.length > 64 || domain.length > 255) {
    throw new Error("Invalid email");
  }
  if (!domain.includes(".") || domain.startsWith(".") || domain.endsWith(".")) {
    throw new Error("Invalid email");
  }
  const emailChars = /^[a-z0-9._%+\-@]+$/i;
  if (!emailChars.test(normalized)) {
    throw new Error("Invalid email");
  }
  return normalized;
}

function validatePassword(password) {
  if (typeof password !== "string") {
    throw new Error("password is required");
  }
  if (password.length < 8 || password.length > 128) {
    throw new Error("Password must be 8-128 characters");
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error("Password must include uppercase, lowercase, and a number");
  }
  return password;
}

function validateRole(role) {
  validateEnum(role, ROLE_VALUES, "role");
  return role;
}

function validateIPv4or6OrEmpty(ip) {
  if (ip == null || ip === "") return null;
  if (typeof ip !== "string") {
    throw new Error("Invalid ip_address");
  }
  const trimmed = ip.trim();
  if (trimmed.length > 45) {
    throw new Error("Invalid ip_address");
  }
  const ipv4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
  const ipv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|::1|::)$/;
  if (!ipv4.test(trimmed) && !ipv6.test(trimmed)) {
    throw new Error("Invalid ip_address");
  }
  return trimmed;
}

module.exports = {
  ROLE_VALUES,
  ALERT_SEVERITIES,
  ALERT_STATUSES,
  INCIDENT_STATUSES,
  INCIDENT_PRIORITIES,
  CRITICALITIES,
  validateEnum,
  validateId,
  validateText,
  validateEmail,
  validatePassword,
  validateRole,
  validateIPv4or6OrEmpty,
};
