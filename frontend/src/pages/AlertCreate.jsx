import { useState } from 'react';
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

export default function AlertCreate() {
  const { user, requireAuth } = useAuth();
  const navigate = useNavigate();
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    const created_by = Number((user || {}).user_id);
    if (!description.trim() || !severity || !created_by) {
      setMessage('All fields are required');
      return;
    }
    setLoading(true);
    try {
      await api.createAlert({ description: description.trim(), severity, created_by });
      showToast('Alert created', 'success');
      navigate('/alerts');
    } catch (ex) {
      setMessage(ex.message);
      showToast(ex.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="main">
      <h2>Create Alert</h2>
      <form className="panel row" onSubmit={handleSubmit}>
        <textarea id="description" className="input" placeholder="Alert description" required style={{ minHeight: '96px', flex: '1 1 100%' }} value={description} onChange={(e) => setDescription(e.target.value)} />
        <select id="severity" className="select" required value={severity} onChange={(e) => setSeverity(e.target.value)}>
          <option value="">Severity</option>
          <option>Low</option>
          <option>Medium</option>
          <option>High</option>
          <option>Critical</option>
        </select>
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Create'}
        </button>
        {message && <div id="m" className="small">{message}</div>}
      </form>
    </div>
  );
}