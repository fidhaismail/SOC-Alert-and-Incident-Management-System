import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import api from '../api.js';
import { showToast } from '../utils/toast.js';
import Badge from '../components/Badge.jsx';
import Pagination from '../components/Pagination.jsx';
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

const PER_PAGE = 8;

export default function AssetsList() {
  const { user, requireAuth } = useAuth();
  const [all, setAll] = useState([]);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [crit, setCrit] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [criticality, setCriticality] = useState('');

  useEffect(() => {
    requireAuth();
    load();
  }, [requireAuth]);

  const filtered = useCallback(() => {
    return all.filter(
      (a) =>
        (!query ||
          String(a.asset_id).includes(query) ||
          a.asset_name.toLowerCase().includes(query) ||
          a.asset_type.toLowerCase().includes(query)) &&
        (!crit || a.criticality === crit)
    );
  }, [all, query, crit]);

  const paginated = useCallback(() => {
    const data = filtered();
    const total = Math.max(1, Math.ceil(data.length / PER_PAGE));
    const p = Math.min(total, Math.max(1, page));
    const start = (p - 1) * PER_PAGE;
    return { page: p, total, items: data.slice(start, start + PER_PAGE) };
  }, [filtered, page]);

  async function load() {
    try {
      setLoading(true);
      const data = await api.getAssets();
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
    if (!assetName.trim() || !assetType.trim() || !criticality) {
      showToast('Required fields missing', 'error');
      return;
    }
    try {
      await api.createAsset({ asset_name: assetName.trim(), asset_type: assetType.trim(), ip_address: ipAddress.trim(), criticality });
      showToast('Asset created', 'success');
      setAssetName('');
      setAssetType('');
      setIpAddress('');
      setCriticality('');
      load();
    } catch (ex) {
      showToast(ex.message, 'error');
    }
  }

  const { page: currentPage, total: totalPages, items } = paginated();

  return (
    <div className="main">
      <h2>Assets Management</h2>
      {user?.role === 'Analyst' && (
        <form className="panel row" data-role="Analyst" onSubmit={handleCreate}>
          <input id="name" className="input" aria-label="Asset name" placeholder="Asset name" required value={assetName} onChange={(e) => setAssetName(e.target.value)} />
          <input id="type" className="input" aria-label="Asset type" placeholder="Asset type" required value={assetType} onChange={(e) => setAssetType(e.target.value)} />
          <input id="ip" className="input" aria-label="IP address" placeholder="IP address" value={ipAddress} onChange={(e) => setIpAddress(e.target.value)} />
          <select id="crit" className="select" aria-label="Criticality" required value={criticality} onChange={(e) => setCriticality(e.target.value)}>
            <option value="">Criticality</option>
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
            <option>Critical</option>
          </select>
          <button className="btn btn-primary" type="submit">Add Asset</button>
        </form>
      )}
      <div className="panel row">
        <input id="q" className="input" aria-label="Search assets" placeholder="Search assets" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} />
        <select id="c" className="select" aria-label="Filter by criticality" value={crit} onChange={(e) => { setCrit(e.target.value); setPage(1); }}>
          <option value="">All criticality</option>
          <option>Low</option>
          <option>Medium</option>
          <option>High</option>
          <option>Critical</option>
        </select>
      </div>
      <div className="panel table-wrap">
        <table className="table">
          <thead><tr><th>ID</th><th>Name</th><th>Type</th><th>IP</th><th>Criticality</th></tr></thead>
          <tbody id="tb">
            {error ? (
              <tr><td colSpan={5} className="muted" style={{ color: '#dc2626' }}>{error}</td></tr>
            ) : loading ? (
              <tr><td colSpan={5} className="muted">Loading...</td></tr>
            ) : items.length ? (
              items.map((a) => (
                <tr key={a.asset_id}>
                  <td>{a.asset_id}</td>
                  <td>{a.asset_name}</td>
                  <td>{a.asset_type}</td>
                  <td>{a.ip_address || '-'}</td>
                  <td><Badge className={`sev-${a.criticality}`}>{a.criticality}</Badge></td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={5} className="muted">No assets found</td></tr>
            )}
          </tbody>
        </table>
        <Pagination page={currentPage} total={totalPages} onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </div>
    </div>
  );
}