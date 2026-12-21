import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../api.js';
import { showToast } from '../utils/toast.js';
import Badge from '../components/Badge.jsx';
import Pagination from '../components/Pagination.jsx';
import Modal from '../components/Modal.jsx';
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

const ALERT_STATUSES = ['New', 'In Progress', 'Closed'];

export default function AlertsList() {
  const { user, requireAuth } = useAuth();
  const [all, setAll] = useState([]);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [sev, setSev] = useState('');
  const [st, setSt] = useState('');
  const [linkAlertId, setLinkAlertId] = useState('');
  const [linkIncidentId, setLinkIncidentId] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [activeAlertId, setActiveAlertId] = useState(null);
  const [modalTitle, setModalTitle] = useState('AI Alert Triage Assessment');
  const [modalBody, setModalBody] = useState('');
  const [analyzingAlertId, setAnalyzingAlertId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const PER_PAGE = 8;

  useEffect(() => {
    requireAuth();
    load();
  }, [requireAuth]);
  const filtered = useCallback(() => {
    return all.filter(
      (a) =>
        (!query ||
          String(a.alert_id).includes(query) ||
          String(a.alert_description).toLowerCase().includes(query)) &&
        (!sev || a.severity_level === sev) &&
        (!st || a.status === st)
    );
  }, [all, query, sev, st]);

  const paginated = useCallback(() => {
    const data = filtered().sort((a, b) => b.alert_id - a.alert_id);
    const total = Math.max(1, Math.ceil(data.length / PER_PAGE));
    const p = Math.min(total, Math.max(1, page));
    const start = (p - 1) * PER_PAGE;
    return { page: p, total, items: data.slice(start, start + PER_PAGE) };
  }, [filtered, page]);

  async function load() {
    try {
      setLoading(true);
      const data = await api.getAlerts();
      setAll(data);
      setError('');
    } catch (e) {
      setError(e.message);
      setAll([]);
    } finally {
      setLoading(false);
    }
  }

  async function convertAlert(id) {
    try {
      await api.convertAlert(id);
      showToast('Alert escalated', 'success');
      load();
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function updateStatus(id, status) {
    try {
      await api.updateAlertStatus(id, status);
      showToast('Alert status updated', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      load();
    }
  }

  function prefillLink(alertId) {
    setLinkAlertId(String(alertId));
  }

  async function doLink() {
    const alert_id = Number(linkAlertId);
    const incident_id = Number(linkIncidentId);
    if (!alert_id || !incident_id) {
      showToast('Provide alert and incident ids', 'error');
      return;
    }
    try {
      await api.linkAlertIncident(alert_id, incident_id);
      showToast('Linked successfully', 'success');
      setLinkAlertId('');
      setLinkIncidentId('');
      load();
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function analyzeAlert(alertId) {
    setAnalyzingAlertId(alertId);
    setActiveAlertId(alertId);
    try {
      const data = await api.analyzeAlert(alertId);
      setModalTitle(`AI Triage Assessment — Alert #${alertId}`);

      const riskColor =
        data.riskScore >= 75 ? 'var(--danger)' : data.riskScore >= 45 ? 'var(--warn)' : 'var(--ok)';
      const mitreContent =
        data.mitreTechnique && data.mitreTechnique.id !== 'N/A'
          ? `<b>${esc(data.mitreTechnique.id)}:</b> ${esc(data.mitreTechnique.name)} <span class="muted small">(${data.mitreTechnique.confidence}% confidence)</span>`
          : `<span class="muted">Insufficient evidence for specific mapping</span>`;
      const actionsList = (data.recommendedActions || []).map((act) => `<li>${esc(act)}</li>`).join('');

      setModalBody(`
        <div class="triage-grid">
          <div class="triage-card">
            <div class="triage-card-title">Threat Classification</div>
            <div class="triage-card-value">${esc(data.threatType)}</div>
          </div>
          <div class="triage-card">
            <div class="triage-card-title">Assessed Severity</div>
            <div class="triage-card-value">
              <span class="badge sev-${esc(data.severity)}">${esc(data.severity)}</span>
            </div>
          </div>
          <div class="triage-card">
            <div class="triage-card-title">Risk Score (0 - 100)</div>
            <div class="risk-meter">
              <span style="font-weight:bold;font-size:16px;color:${riskColor}">${data.riskScore}/100</span>
              <div class="risk-bar-wrap">
                <div class="risk-bar" style="width:${data.riskScore}%;background:${riskColor}"></div>
              </div>
            </div>
          </div>
          <div class="triage-card">
            <div class="triage-card-title">MITRE ATT&CK Technique</div>
            <div class="triage-card-value" style="font-size:13px">${mitreContent}</div>
          </div>
        </div>

        <div style="margin-bottom:14px">
          <div class="triage-card-title" style="margin-bottom:4px">Analyst Reasoning</div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px;font-size:13px;line-height:1.5">
            ${esc(data.reasoning)}
          </div>
        </div>

        <div>
          <div class="triage-card-title" style="margin-bottom:4px">Advisory Recommended Actions</div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px">
            <ul class="action-checklist">${actionsList}</ul>
          </div>
        </div>
      `);
      setModalOpen(true);
    } catch (err) {
      showToast(`AI Analysis failed: ${err.message}`, 'error');
    } finally {
      setAnalyzingAlertId(null);
    }
  }

  const { page: currentPage, total: totalPages, items } = paginated();

  return (
    <div className="main">
      <div className="header-row">
        <h2>Security Alerts</h2>
        <div className="row" style={{ maxWidth: '700px' }}>
          <input id="q" className="input" placeholder="Search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} />
          <select id="sev" className="select" value={sev} onChange={(e) => { setSev(e.target.value); setPage(1); }}>
            <option value="">All severities</option><option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
          </select>
          <select id="st" className="select" value={st} onChange={(e) => { setSt(e.target.value); setPage(1); }}>
            <option value="">All status</option><option>New</option><option>In Progress</option><option>Closed</option>
          </select>
        </div>
      </div>
      <div className="panel table-wrap">
        <table className="table">
          <thead><tr><th>ID</th><th>Severity</th><th>Description</th><th>Status</th><th>Incident</th><th>Actions</th></tr></thead>
          <tbody id="tb">
            {error ? (
              <tr><td colSpan={6} className="muted" style={{ color: '#dc2626' }}>{error}</td></tr>
            ) : loading ? (
              <tr><td colSpan={6} className="muted">Loading...</td></tr>
            ) : items.length ? (
              items.map((a) => (
                <tr key={a.alert_id}>
                  <td>{a.alert_id}</td>
                  <td><Badge className={`sev-${a.severity_level}`}>{a.severity_level}</Badge></td>
                  <td>{a.alert_description}</td>
                  <td>
                    <span className={`badge status-${a.status}`}>{a.status}</span>
                    <select className="select alert-status-select" data-alert-id={a.alert_id} aria-label={`Update status for alert ${a.alert_id}`} style={{ marginTop: 6 }} value={a.status} onChange={(e) => updateStatus(Number(a.alert_id), e.target.value)}>
                      {ALERT_STATUSES.map((s) => (<option key={s} value={s}>{s}</option>))}
                    </select>
                  </td>
                  <td>{a.incident_id ? `#${a.incident_id}` : '-'}</td>
                  <td>
                    <button className="btn btn-ai ai-analyze-btn" data-alert-id={a.alert_id} disabled={analyzingAlertId === a.alert_id} onClick={() => analyzeAlert(Number(a.alert_id))}>{analyzingAlertId === a.alert_id ? 'Analyzing...' : '✨ AI Analyze'}</button>
                    <button className="btn btn-warn esc-btn" data-alert-id={a.alert_id} onClick={() => convertAlert(Number(a.alert_id))}>Escalate</button>
                    <button className="btn btn-secondary link-prefill-btn" data-alert-id={a.alert_id} onClick={() => prefillLink(Number(a.alert_id))}>Link</button>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={6} className="muted">No alerts found</td></tr>
            )}
          </tbody>
        </table>
        <div className="row" style={{ marginTop: 8 }}>
          <input id="linkAlertId" className="input" type="number" min="1" placeholder="Alert ID to link" value={linkAlertId} onChange={(e) => setLinkAlertId(e.target.value)} />
          <input id="linkIncidentId" className="input" type="number" min="1" placeholder="Incident ID" value={linkIncidentId} onChange={(e) => setLinkIncidentId(e.target.value)} />
          <button id="linkBtn" className="btn btn-secondary" onClick={doLink}>Link Alert → Incident</button>
        </div>
        <Pagination page={currentPage} total={totalPages} onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </div>
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)}>
        <div className="modal-header">
          <h3 id="modalTitle">{modalTitle}</h3>
          <button id="closeModalBtn" className="modal-close" aria-label="Close modal" onClick={() => setModalOpen(false)}>&times;</button>
        </div>
        <div id="modalBody" dangerouslySetInnerHTML={{ __html: modalBody }} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16, borderTop: '1px solid #e5e7eb', paddingTop: 12 }}>
          <button id="modalEscalateBtn" className="btn btn-warn" onClick={() => { setModalOpen(false); if (activeAlertId) convertAlert(activeAlertId); }}>Escalate to Incident</button>
          <button id="modalDismissBtn" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Close</button>
        </div>
      </Modal>
    </div>
  );
}