import { Link, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="bm-topbar">
      <Link to="/" className="bm-brand" style={{ textDecoration: 'none' }}>
        <span className="bm-brand-badge">BM</span>
        <span>BazaarMoney CFO-Service</span>
      </Link>

      <nav style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {user ? (
          <>
            <span style={{ fontSize: '0.85rem', color: 'var(--bm-text-muted)' }}>
              {user.email} ({user.role})
            </span>
            <button onClick={handleLogout} className="bm-btn bm-btn-outline bm-btn-sm">
              <LogOut size={15} />
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/signup" className="bm-btn bm-btn-primary bm-btn-sm" style={{ textDecoration: 'none' }}>
              Customer Signup
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
