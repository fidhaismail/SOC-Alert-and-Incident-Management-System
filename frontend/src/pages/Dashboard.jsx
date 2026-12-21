import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../api.js';
import { showToast } from '../utils/toast.js';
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

export default function Dashboard() {
  const { user, requireAuth } = useAuth();
  const [stats, setStats] = useState({ critical: 0, high: 0, openInc: 0, responses: 0 });
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    requireAuth();
    const userObj = user || {};
    if (userObj.role) {
      document.getElementById('whoami')?.setAttribute('data-role', userObj.role);
    }

    async function load() {
      try {
        const [alerts, incidents, responses] = await Promise.all([
          api.getAlerts(),
          api.getIncidents(),
          api.getResponses(),
        ]);
        const critical = alerts.filter((a) => a.severity_level === 'Critical').length;
        const high = alerts.filter((a) => a.severity_level === 'High').length;
        const openInc = incidents.filter(
          (i) => i.incident_status === 'Open' || i.incident_status === 'In Progress'
        ).length;
        setStats({ critical, high, openInc, responses: responses.length });

        const items = [];
        alerts.slice(0, 3).forEach((a) => items.push(`Alert #${a.alert_id}: ${a.alert_description}`));
        incidents.slice(0, 3).forEach((i) => items.push(`Incident #${i.incident_id}: ${i.title}`));
        responses.slice(0, 3).forEach((r) => items.push(`Response #${r.action_id}: ${r.action_type}`));
        setActivity(items.length ? items : ['No activity yet']);
      } catch (e) {
        setError(e.message);
        setActivity([e.message]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user, requireAuth]);

  return (
    <div className="main">
      <div className="header-row">
        <h2>Dashboard Overview</h2>
        <div id="whoami" className="muted">
          {user?.role ? `Role: ${user.role}` : ''}
        </div>
      </div>
      <div className="card-grid" id="stats">
        <div className="card">
          <h3>{stats.critical}</h3>
          <p>Critical Alerts</p>
        </div>
        <div className="card">
          <h3>{stats.high}</h3>
          <p>High Alerts</p>
        </div>
        <div className="card">
          <h3>{stats.openInc}</h3>
          <p>Open/In-Progress Incidents</p>
        </div>
        <div className="card">
          <h3>{stats.responses}</h3>
          <p>Response Actions</p>
        </div>
      </div>
      <div className="panel">
        <h3 style={{ marginTop: 0 }}>Recent Activity</h3>
        <div id="activity" className="muted">
          {loading ? 'Loading...' : activity.map((x, i) => (
            <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid #eee' }}>
              {x}
            </div>
          ))}
        </div>
        {error && <div className="muted" style={{ color: '#dc2626', marginTop: 8 }}>{error}</div>}
      </div>
    </div>
  );
}