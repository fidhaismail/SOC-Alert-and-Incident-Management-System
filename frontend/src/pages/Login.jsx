import { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { showToast } from '../utils/toast.js';
import '../assets/common.css';

export default function Login() {
  const [userName, setUserName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // If already authenticated, redirect to dashboard
  if (authLoading) {
    return null;
  }
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!userName.trim()) {
      setError('Username is required');
      return;
    }
    if (!password) {
      setError('Password is required');
      return;
    }

    setLoading(true);
    try {
      await login(userName.trim(), password);
      showToast('Login successful', 'success');
      navigate('/', { replace: true });
    } catch (ex) {
      setError(ex.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#1e3c72,#2a5298)' }}>
      <div className="panel login-panel">
        <h2 className="form-title">SOC Login</h2>
        <form className="row" onSubmit={handleSubmit}>
          <input
            id="user_name"
            className="input"
            type="text"
            required
            placeholder="Username"
            aria-label="Username"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
          />
          <input
            id="password"
            className="input"
            type="password"
            required
            placeholder="Password"
            aria-label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
          {error && <div id="err" className="small" style={{ color: '#dc2626' }}>{error}</div>}
        </form>
      </div>
    </div>
  );
}