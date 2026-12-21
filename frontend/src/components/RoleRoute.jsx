import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { showToast } from '../utils/toast.js';

export default function RoleRoute({ children, roles }) {
  const { user } = useAuth();
  const denied = !!user && !roles.includes(user.role);

  useEffect(() => {
    if (denied) showToast('Access denied for your role', 'error');
  }, [denied]);

  if (!user) return null;

  if (denied) {
    return <Navigate to="/" replace />;
  }

  return children;
}