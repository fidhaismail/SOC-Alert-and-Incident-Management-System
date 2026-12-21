import { request } from './auth.js';

const api = {
  // Auth
  login: (user_name, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ user_name, password }),
    }).then((data) => {
      localStorage.setItem('token', data.token);
      return data;
    }),

  // Alerts
  getAlerts: () => request('/api/v1/alerts').then((r) => r.data || []),
  getAlertById: (id) => request(`/api/v1/alerts/${id}`).then((r) => r.data || null),
  createAlert: (payload) =>
    request('/api/v1/alerts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAlertStatus: (id, status) =>
    request(`/api/v1/alerts/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),
  convertAlert: (id) =>
    request(`/api/v1/alerts/${id}/convert`, { method: 'POST' }),
  linkAlertIncident: (alert_id, incident_id) =>
    request('/api/v1/alerts/assign', {
      method: 'PUT',
      body: JSON.stringify({ alert_id, incident_id }),
    }),
  analyzeAlert: (id) =>
    request(`/api/ai/alerts/${id}/analyze`, { method: 'POST' }).then((r) => r.data),

  // Incidents
  getIncidents: () => request('/api/v1/incidents').then((r) => r.data || []),
  getIncident: (id) => request(`/api/v1/incidents/${id}`).then((r) => r.data || null),
  updateIncidentStatus: (id, status) =>
    request(`/api/v1/incidents/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),
  assignAnalyst: (incident_id, analyst_id) =>
    request('/api/assign', {
      method: 'POST',
      body: JSON.stringify({ incident_id, analyst_id }),
    }),
  analyzeIncident: (id) =>
    request(`/api/ai/incidents/${id}/analyze`, { method: 'POST' }).then((r) => r.data),

  // Assets
  getAssets: () => request('/api/v1/assets'),
  createAsset: (payload) =>
    request('/api/v1/assets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  linkAssetIncident: (incident_id, asset_id) =>
    request('/api/v1/assets/link-incident', {
      method: 'POST',
      body: JSON.stringify({ incident_id, asset_id }),
    }),
  getAssetsByIncident: (incidentId) =>
    request(`/api/v1/assets/incident/${incidentId}`),

  // Responses
  getResponses: () => request('/api/v1/responses').then((r) => r || []),
  getResponsesByIncident: (incidentId) =>
    request(`/api/v1/responses/incident/${incidentId}`).then((r) => r || []),
  createResponse: (payload) =>
    request('/api/v1/responses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Users
  getUsers: () => request('/users').then((r) => r || []),
  createUser: (payload) =>
    request('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateUser: (id, payload) =>
    request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteUser: (id) =>
    request(`/users/${id}`, { method: 'DELETE' }),
  getAnalysts: () => request('/users/analysts').then((r) => r || []),
};

export default api;