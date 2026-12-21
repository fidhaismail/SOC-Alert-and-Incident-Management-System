import { useAuth } from '../contexts/AuthContext.jsx';
import { useNavigate, Link, useLocation } from 'react-router-dom';

const ROLE_LABELS = { Analyst: 'Analyst', Manager: 'Manager', Administrator: 'Administrator' };

const PUBLIC_ROUTES = ['/login'];

export default function Navbar() {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isPublic = PUBLIC_ROUTES.includes(location.pathname);

  const navItems = [
    { to: '/', label: 'Dashboard', dataNav: '/' },
    { to: '/alerts', label: 'Alerts', dataNav: '/alerts' },
    { to: '/alerts/create', label: 'New Alert', dataNav: '/alerts/create', role: 'Analyst' },
    { to: '/incidents', label: 'Incidents', dataNav: '/incidents' },
    { to: '/assets', label: 'Assets', dataNav: '/assets' },
    { to: '/responses', label: 'Responses', dataNav: '/responses' },
    { to: '/users', label: 'Users', dataNav: '/users', role: 'Administrator' },
  ];

  if (loading || isPublic || !isAuthenticated) return null;

  return (
    <nav className="navbar">
      <h2><i className="fas fa-shield-alt"></i> SOC Portal</h2>
      <div className="nav-links">
        {navItems
          .filter((item) => !item.role || user?.role === item.role)
          .map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={location.pathname === item.to ? 'active' : ''}
            >
              {item.label}
            </Link>
          ))}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            logout();
          }}
        >
          Logout
        </a>
      </div>
      {user && <span className="muted" style={{ marginLeft: 16 }}>Role: {user.role}</span>}
    </nav>
  );
}