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

const INCIDENT_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
const PER_PAGE = 8;

export default function IncidentsList() {
  const { user, requireAuth, requireRole } = useAuth();
  const [all, setAll] = useState([]);
  const [page, setPage] = useState(1);
  const [assets, setAssets] = useState([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);
  const [query, setQuery] = useState('');
  const [pri, setPri] = useState('');
  const [st, setSt] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('AI Incident Intelligence Assessment');
  const [modalBody, setModalBody] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailStatus, setDetailStatus] = useState('Open');
  const [assignIncident, setAssignIncident] = useState('');
  const [assignAnalyst, setAssignAnalyst] = useState('');
  const [assetIncident, setAssetIncident] = useState('');
  const [assetSelect, setAssetSelect] = useState('');
  const [respIncident, setRespIncident] = useState('');
  const [respType, setRespType] = useState('');
  const [respDesc, setRespDesc] = useState('');
  const [analystsOptions, setAnalystsOptions] = useState([]);

  useEffect(() => {
    requireAuth();
    load();
  }, [requireAuth]);

  const filtered = useCallback(() => {
    return all.filter(
      (i) =>
        (!query ||
          String(i.incident_id).includes(query) ||
          String(i.title).toLowerCase().includes(query)) &&
        (!pri || i.priority === pri) &&
        (!st || i.incident_status === st)
    );
  }, [all, query, pri, st]);

  const paginated = useCallback(() => {
    const data = filtered().sort((a, b) => b.incident_id - a.incident_id);
    const total = Math.max(1, Math.ceil(data.length / PER_PAGE));
    const p = Math.min(total, Math.max(1, page));
    const start = (p - 1) * PER_PAGE;
    return { page: p, total, items: data.slice(start, start + PER_PAGE) };
  }, [filtered, page]);

  async function load() {
    try {
      setLoading(true);
      const [inc, a] = await Promise.all([api.getIncidents(), api.getAssets()]);
      setAll(inc);
      setAssets(a);
      const analysts = await api.getAnalysts().catch(() => []);
      setAnalystsOptions(analysts);
      const keepOrFirst = (prev, items, key) =>
        items.some((x) => String(x[key]) === prev) ? prev : items[0] ? String(items[0][key]) : '';
      setAssignIncident((prev) => keepOrFirst(prev, inc, 'incident_id'));
      setAssetIncident((prev) => keepOrFirst(prev, inc, 'incident_id'));
      setRespIncident((prev) => keepOrFirst(prev, inc, 'incident_id'));
      setAssetSelect((prev) => keepOrFirst(prev, a, 'asset_id'));
      setAssignAnalyst((prev) => keepOrFirst(prev, analysts, 'user_id'));
      setError('');
    } catch (e) {
      setError(e.message);
      setAll([]);
    } finally {
      setLoading(false);
    }
  }

  async function viewIncident(id) {
    try {
      const [inc, resp, as] = await Promise.all([
        api.getIncident(id),
        api.getResponsesByIncident(id),
        api.getAssetsByIncident(id),
      ]);
      setSelectedIncidentId(inc.incident_id);
      setDetailStatus(inc.incident_status);
      const detailEl = document.getElementById('detail');
      if (detailEl) {
        detailEl.innerHTML = `
          <div><b>#${inc.incident_id}</b> ${esc(inc.title)}</div>
          <div class='muted small'>Status: ${esc(inc.incident_status)} | Priority: ${esc(inc.priority)} | Assigned: ${esc(inc.assigned_analyst_name || inc.assigned_analyst_id || '-')}</div>
          <div style='margin-top:8px'><b>Assets:</b> ${as.length ? as.map((x) => esc(x.asset_name)).join(', ') : 'None'}</div>
          <div style='margin-top:8px'><b>Response Timeline:</b>${resp.length ? resp.map((r) => `<div class='small'>- [${esc(r.action_type)}] ${esc(r.action_description)}</div>`).join('') : ' <span class="muted">No actions</span>'}</div>
        `;
      }
    } catch (e) {
      const detailEl = document.getElementById('detail');
      if (detailEl) detailEl.textContent = e.message;
    }
  }

  async function updateIncidentStatus(id, status) {
    try {
      await api.updateIncidentStatus(id, status);
      showToast('Incident status updated', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      await load();
      if (selectedIncidentId) await viewIncident(selectedIncidentId);
    }
  }

  async function handleAssign() {
    if (!requireRole(['Manager'])) return;
    const incident_id = Number(assignIncident);
    const analyst_id = Number(assignAnalyst);
    if (!incident_id || !analyst_id) {
      showToast('Select an incident and analyst', 'error');
      return;
    }
    try {
      await api.assignAnalyst(incident_id, analyst_id);
      showToast('Analyst assigned', 'success');
      load();
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function handleLinkAsset() {
    const incident_id = Number(assetIncident);
    const asset_id = Number(assetSelect);
    if (!incident_id || !asset_id) {
      showToast('Select an incident and asset', 'error');
      return;
    }
    try {
      await api.linkAssetIncident(incident_id, asset_id);
      showToast('Asset linked', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function handleCreateResponse() {
    const incident_id = Number(respIncident);
    if (!incident_id || !respType.trim() || !respDesc.trim()) {
      showToast('Fill response fields', 'error');
      return;
    }
    try {
      await api.createResponse({ incident_id, action_type: respType.trim(), action_description: respDesc.trim() });
      showToast('Response added', 'success');
      setRespType('');
      setRespDesc('');
      if (selectedIncidentId) await viewIncident(selectedIncidentId);
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function runIncidentAnalysis() {
    if (!selectedIncidentId) {
      showToast('Please select an incident first', 'error');
      return;
    }
    setAnalyzing(true);
    try {
      const data = await api.analyzeIncident(selectedIncidentId);
      setModalTitle(`AI Incident Intelligence — Incident #${selectedIncidentId}`);

      const mitreList = (data.mitreTechniques || []).map((m) => {
        if (!m || m.id === 'N/A') return `<span class="muted small">Insufficient evidence for specific mapping</span>`;
        return `<div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;margin-bottom:6px;font-size:13px"><b>${esc(m.id)}:</b> ${esc(m.name)} <span class="badge" style="background:#475569;margin-left:6px;font-size:11px">${m.confidence}% confidence</span></div>`;
      }).join('');
      const indicatorsList = (data.keyIndicators || []).map((ind) => `<li>${esc(ind)}</li>`).join('');
      const stepsList = (data.investigationSteps || []).map((step) => `<li>${esc(step)}</li>`).join('');
      const responseList = (data.recommendedResponse || []).map((resp) => `<li>${esc(resp)}</li>`).join('');

      setModalBody(`
        <div style="margin-bottom:14px">
          <div class="triage-card-title" style="margin-bottom:4px">Executive Summary</div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;font-size:14px;line-height:1.5">${esc(data.summary)}</div>
        </div>
        <div style="margin-bottom:14px">
          <div class="triage-card-title" style="margin-bottom:4px">Threat Assessment & Scope</div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;font-size:13px;line-height:1.5">${esc(data.threatAssessment)}</div>
        </div>
        <div class="triage-grid" style="margin-bottom:14px">
          <div class="triage-card">
            <div class="triage-card-title">Key Indicators & Observations</div>
            <ul class="action-checklist" style="margin-top:4px">${indicatorsList}</ul>
          </div>
          <div class="triage-card">
            <div class="triage-card-title">MITRE ATT&CK Techniques</div>
            <div style="margin-top:6px">${mitreList}</div>
          </div>
        </div>
        <div style="margin-bottom:14px">
          <div class="triage-card-title" style="margin-bottom:4px">Prioritized Investigation Steps</div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px"><ul class="action-checklist">${stepsList}</ul></div>
        </div>
        <div>
          <div class="triage-card-title" style="margin-bottom:4px">Advisory Recommended Response Plan</div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px"><ul class="action-checklist">${responseList}</ul></div>
        </div>
      `);
      setModalOpen(true);
    } catch (err) {
      showToast(`Incident analysis failed: ${err.message}`, 'error');
    } finally {
      setAnalyzing(false);
    }
  }

  const { page: currentPage, total: totalPages, items } = paginated();
  const incOpts = all.map((i) => ({ id: i.incident_id, name: `#${i.incident_id} ${i.title.slice(0, 30)}` }));

  return (
    <div className="main">
      <div className="header-row">
        <h2>Incidents</h2>
        <div className="row" style={{ maxWidth: '840px' }}>
          <input id="q" className="input" placeholder="Search incidents" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} />
          <select id="pri" className="select" value={pri} onChange={(e) => { setPri(e.target.value); setPage(1); }}>
            <option value="">All priority</option>
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
            <option>Critical</option>
          </select>
          <select id="st" className="select" value={st} onChange={(e) => { setSt(e.target.value); setPage(1); }}>
            <option value="">All status</option>
            <option>Open</option>
            <option>In Progress</option>
            <option>Resolved</option>
            <option>Closed</option>
          </select>
        </div>
      </div>
      <div className="panel table-wrap">
        <table className="table">
          <thead><tr><th>ID</th><th>Title</th><th>Priority</th><th>Status</th><th>Assignee</th><th>Actions</th></tr></thead>
          <tbody id="tb">
            {error ? (
              <tr><td colSpan={6} className="muted" style={{ color: '#dc2626' }}>{error}</td></tr>
            ) : loading ? (
              <tr><td colSpan={6} className="muted">Loading...</td></tr>
            ) : items.length ? (
              items.map((i) => (
                <tr key={i.incident_id}>
                  <td>{i.incident_id}</td>
                  <td>{i.title}</td>
                  <td><Badge className={`sev-${i.priority}`}>{i.priority}</Badge></td>
                  <td>
                    <span className={`badge status-${i.incident_status}`}>{i.incident_status}</span>
                    <select className="select incident-status-select" data-incident-id={i.incident_id} aria-label={`Update status for incident ${i.incident_id}`} style={{ marginTop: 6 }} value={i.incident_status} onChange={(e) => updateIncidentStatus(Number(i.incident_id), e.target.value)}>
                      {INCIDENT_STATUSES.map((s) => (<option key={s} value={s}>{s}</option>))}
                    </select>
                  </td>
                  <td>{i.assigned_analyst_name || '-'}</td>
                  <td><button className="btn btn-secondary view-btn" data-incident-id={i.incident_id} onClick={() => viewIncident(Number(i.incident_id))}>View</button></td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={6} className="muted">No incidents found</td></tr>
            )}
          </tbody>
        </table>
        <Pagination page={currentPage} total={totalPages} onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </div>

      <div className="panel" id="detailPanel">
        <div className="header-row" style={{ marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}>Incident Detail</h3>
          <button id="aiIncidentBtn" className="btn btn-ai" style={{ display: selectedIncidentId ? 'inline-block' : 'none' }} disabled={analyzing} onClick={runIncidentAnalysis}>
            {analyzing ? 'Analyzing Incident...' : '✨ AI Incident Analysis'}
          </button>
        </div>
        <div id="detail" className="muted">Select an incident to view details.</div>
        <hr />
        <div className="row" style={{ marginBottom: 8 }}>
          <select id="detailStatus" className="select" value={detailStatus} onChange={(e) => setDetailStatus(e.target.value)}>
            <option>Open</option>
            <option>In Progress</option>
            <option>Resolved</option>
            <option>Closed</option>
          </select>
          <button id="detailStatusBtn" className="btn btn-primary" onClick={() => { if (selectedIncidentId) updateIncidentStatus(selectedIncidentId, detailStatus); }}>Update Status</button>
        </div>
        {user?.role === 'Manager' && (
          <div className="row" data-role="Manager">
            <select id="assignIncident" className="select" value={assignIncident} onChange={(e) => setAssignIncident(e.target.value)}>
              {incOpts.map((o) => (<option key={o.id} value={o.id}>{o.name}</option>))}
            </select>
            <select id="assignAnalyst" className="select" value={assignAnalyst} onChange={(e) => setAssignAnalyst(e.target.value)}>
              {analystsOptions.map((x) => (<option key={x.user_id} value={x.user_id}>#{x.user_id} {x.user_name}</option>))}
            </select>
            <button id="assignBtn" className="btn btn-primary" onClick={handleAssign}>Assign Analyst (Manager)</button>
          </div>
        )}
        <div className="row" style={{ marginTop: 8 }}>
          <select id="assetIncident" className="select" value={assetIncident} onChange={(e) => setAssetIncident(e.target.value)}>
            {incOpts.map((o) => (<option key={o.id} value={o.id}>{o.name}</option>))}
          </select>
          <select id="assetSelect" className="select" value={assetSelect} onChange={(e) => setAssetSelect(e.target.value)}>
            {assets.map((a) => (<option key={a.asset_id} value={a.asset_id}>#{a.asset_id} {a.asset_name}</option>))}
          </select>
          <button id="linkAssetBtn" className="btn btn-warn" onClick={handleLinkAsset}>Link Asset</button>
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          <select id="respIncident" className="select" value={respIncident} onChange={(e) => setRespIncident(e.target.value)}>
            {incOpts.map((o) => (<option key={o.id} value={o.id}>{o.name}</option>))}
          </select>
          <input id="respType" className="input" placeholder="Action type" value={respType} onChange={(e) => setRespType(e.target.value)} />
          <input id="respDesc" className="input" placeholder="Action description" value={respDesc} onChange={(e) => setRespDesc(e.target.value)} />
          <button id="respBtn" className="btn btn-ok" onClick={handleCreateResponse}>Add Response</button>
        </div>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)}>
        <div className="modal-header">
          <h3 id="incidentModalTitle">{modalTitle}</h3>
          <button id="closeIncidentModalBtn" className="modal-close" aria-label="Close modal" onClick={() => setModalOpen(false)}>&times;</button>
        </div>
        <div id="incidentModalBody" dangerouslySetInnerHTML={{ __html: modalBody }} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16, borderTop: '1px solid #e5e7eb', paddingTop: 12 }}>
          <button id="dismissIncidentModalBtn" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Close</button>
        </div>
      </Modal>
    </div>
  );
}
