import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="bm-auth-wrapper">
        <p style={{ color: 'var(--bm-text-muted)' }}>Loading session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback = `/${user.role.toLowerCase()}/dashboard`;
    return <Navigate to={fallback} replace />;
  }

  return children;
}
