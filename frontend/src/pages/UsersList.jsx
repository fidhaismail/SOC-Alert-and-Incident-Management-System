import { useState, useEffect } from 'react';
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

export default function UsersList() {
  const { user, requireAuth, requireRole } = useAuth();
  const [all, setAll] = useState([]);
  const [editingUserId, setEditingUserId] = useState(null);
  const [userMap, setUserMap] = useState(new Map());
  const [createName, setCreateName] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createRole, setCreateRole] = useState('');
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    requireAuth();
    requireRole(['Administrator']);
    load();
  }, [requireAuth, requireRole]);

  async function load() {
    try {
      setLoading(true);
      const data = await api.getUsers();
      setAll(data);
      setUserMap(new Map(data.map((u) => [Number(u.user_id), u])));
      setError('');
    } catch (e) {
      setError(e.message);
      setAll([]);
    } finally {
      setLoading(false);
    }
  }

  function startEdit(id) {
    const u = userMap.get(Number(id));
    if (!u) { showToast('User not found', 'error'); return; }
    setEditingUserId(Number(u.user_id));
    setEditName(u.user_name || '');
    setEditEmail(u.email || '');
    setEditRole(u.role || '');
  }

  function cancelEdit() {
    setEditingUserId(null);
    setEditName('');
    setEditEmail('');
    setEditRole('');
  }

  async function delUser(id) {
    if (!window.confirm('Delete user?')) return;
    try {
      await api.deleteUser(id);
      if (Number(editingUserId) === Number(id)) cancelEdit();
      showToast('User deleted', 'success');
      load();
    } catch (e) {
      showToast(e.message, 'error');
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    const payload = { user_name: createName.trim(), email: createEmail.trim(), password: createPassword, role: createRole };
    if (!payload.user_name || !payload.email || !payload.password || !payload.role) {
      showToast('All fields required', 'error');
      return;
    }
    try {
      await api.createUser(payload);
      showToast('User created', 'success');
      setCreateName(''); setCreateEmail(''); setCreatePassword(''); setCreateRole('');
      load();
    } catch (ex) {
      showToast(ex.message, 'error');
    }
  }

  async function handleEdit(e) {
    e.preventDefault();
    if (!editingUserId) { showToast('No user selected', 'error'); return; }
    const payload = { user_name: editName.trim(), email: editEmail.trim(), role: editRole };
    if (!payload.user_name || !payload.email || !payload.role) {
      showToast('All fields required', 'error');
      return;
    }
    setEditLoading(true);
    try {
      await api.updateUser(editingUserId, payload);
      showToast('User updated', 'success');
      cancelEdit();
      load();
    } catch (ex) {
      showToast(ex.message, 'error');
    } finally {
      setEditLoading(false);
    }
  }

  return (
    <div className="main">
      <h2>User Management</h2>
        <form className="panel row" onSubmit={handleCreate}>
          <input id="user_name" className="input" placeholder="Name" required value={createName} onChange={(e) => setCreateName(e.target.value)} />
          <input id="email" className="input" type="email" placeholder="Email" required value={createEmail} onChange={(e) => setCreateEmail(e.target.value)} />
          <input id="password" className="input" type="password" placeholder="Password" required value={createPassword} onChange={(e) => setCreatePassword(e.target.value)} />
          <select id="role" className="select" required value={createRole} onChange={(e) => setCreateRole(e.target.value)}>
            <option value="">Role</option>
            <option>Analyst</option>
            <option>Manager</option>
            <option>Administrator</option>
          </select>
          <button className="btn btn-primary" type="submit">Create User</button>
        </form>
        <div id="editWrap" className={`panel ${editingUserId ? '' : 'hidden'}`}>
          <h3 className="form-title">Edit User</h3>
          <form className="row" id="ef" onSubmit={handleEdit}>
            <input id="edit_user_name" className="input" aria-label="Edit user name" placeholder="Name" required value={editName} onChange={(e) => setEditName(e.target.value)} />
            <input id="edit_email" className="input" aria-label="Edit user email" type="email" placeholder="Email" required value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
            <select id="edit_role" className="select" aria-label="Edit user role" required value={editRole} onChange={(e) => setEditRole(e.target.value)}>
              <option value="">Role</option>
              <option>Analyst</option>
              <option>Manager</option>
              <option>Administrator</option>
            </select>
            <button id="editSubmitBtn" className="btn btn-primary" type="submit" disabled={editLoading}>
              {editLoading ? 'Updating...' : 'Update User'}
            </button>
            <button id="editCancelBtn" className="btn btn-secondary" type="button" onClick={cancelEdit}>Cancel</button>
          </form>
        </div>
        <div className="panel table-wrap">
          <table className="table">
            <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Actions</th></tr></thead>
            <tbody id="tb">
              {loading ? (
                <tr><td colSpan={5} className="muted">Loading...</td></tr>
              ) : error ? (
                <tr><td colSpan={5} className="muted" style={{ color: '#dc2626' }}>{error}</td></tr>
              ) : all.length ? (
                all.map((u) => (
                  <tr key={u.user_id}>
                    <td>{u.user_id}</td>
                    <td>{u.user_name}</td>
                    <td>{u.email}</td>
                    <td>{u.role}</td>
                    <td>
                      <button className="btn btn-secondary edit-btn" data-user-id={u.user_id} onClick={() => startEdit(Number(u.user_id))}>Edit</button>
                      <button className="btn btn-danger del-btn" data-user-id={u.user_id} onClick={() => delUser(Number(u.user_id))}>Delete</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={5} className="muted">No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
    </div>
  );
}
