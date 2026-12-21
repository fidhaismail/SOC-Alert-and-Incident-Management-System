import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../api.js';
import { showToast } from '../utils/toast.js';
import { useNavigate } from 'react-router-dom';
import '../assets/common.css';

function esc(s) {
  return String(s ?? '').replace(/[&<>'"/]/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '/': '&#x2F;',
  }[m]));
}

export default function ResponsesList() {
  const { user, requireAuth } = useAuth();
  const navigate = useNavigate();
  const [all, setAll] = useState([]);
  const [filterIncident, setFilterIncident] = useState('');
  const [incidentId, setIncidentId] = useState('');
  const [actionType, setActionType] = useState('');
  const [actionDesc, setActionDesc] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    requireAuth();
    load();
  }, [requireAuth]);

  function render() {
    const iid = filterIncident.trim();
    const data = iid ? all.filter((r) => String(r.incident_id) === iid) : all;
    return data.length ? (
      data.map((r) => (
        <tr key={r.action_id}>
          <td>{r.action_id}</td>
          <td>{r.incident_id}</td>
          <td>{r.action_type}</td>
          <td>{r.action_description}</td>
          <td>{r.action_timestamp || '-'}</td>
        </tr>
      ))
    ) : (
      <tr><td colSpan={5} className="muted">No response actions found</td></tr>
    );
  }

  async function load() {
    try {
      setLoading(true);
      const data = await api.getResponses();
      setAll(data);
      setError('');
    } catch (e) {
      setError(e.message);
      setAll([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    const incident_id = Number(incidentId);
    if (!incident_id || !actionType.trim() || !actionDesc.trim()) {
      showToast('All fields required', 'error');
      return;
    }
    try {
      await api.createResponse({ incident_id, action_type: actionType.trim(), action_description: actionDesc.trim() });
      showToast('Action added', 'success');
      setIncidentId('');
      setActionType('');
      setActionDesc('');
      load();
    } catch (ex) {
      showToast(ex.message, 'error');
    }
  }

  return (
    <div className="main">
      <h2>Response Actions</h2>
      <form className="panel row" onSubmit={handleCreate}>
        <input id="incident" className="input" type="number" min="1" placeholder="Incident ID" required value={incidentId} onChange={(e) => setIncidentId(e.target.value)} />
        <input id="type" className="input" placeholder="Action type" required value={actionType} onChange={(e) => setActionType(e.target.value)} />
        <input id="desc" className="input" placeholder="Action description" required value={actionDesc} onChange={(e) => setActionDesc(e.target.value)} />
        <button className="btn btn-primary" type="submit">Add Action</button>
      </form>
      <div className="panel row">
        <input id="filterIncident" className="input" type="number" min="1" placeholder="Filter by incident id" value={filterIncident} onChange={(e) => setFilterIncident(e.target.value)} />
      </div>
      <div className="panel table-wrap">
        <table className="table">
          <thead><tr><th>ID</th><th>Incident</th><th>Type</th><th>Description</th><th>Timestamp</th></tr></thead>
          <tbody id="tb">
            {loading ? (
              <tr><td colSpan={5} className="muted">Loading...</td></tr>
            ) : error ? (
              <tr><td colSpan={5} className="muted" style={{ color: '#dc2626' }}>{error}</td></tr>
            ) : render()}
          </tbody>
        </table>
      </div>
    </div>
  );
}