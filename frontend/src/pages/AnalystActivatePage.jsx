import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client';

export default function AnalystActivatePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(token ? '' : 'Activation link is missing or invalid.');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    if (!token) return;
    apiRequest(`/auth/analyst/activate/validate?token=${encodeURIComponent(token)}`).catch(
      (err) => setError(err.message)
    );
  }, [token]);

  const handleActivate = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/auth/analyst/activate', {
        method: 'POST',
        body: { token, password, confirmPassword },
      });
      setSuccess('Analyst account activated! Redirecting to login...');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bm-auth-wrapper">
      <div className="bm-card bm-auth-card">
        <h1 className="bm-card-title">Analyst Account Activation</h1>
        <p className="bm-card-subtitle">Set your password to activate your Relationship Manager account.</p>

        {error && <div className="bm-alert bm-alert-error">{error}</div>}
        {success && <div className="bm-alert bm-alert-success">{success}</div>}

        <form onSubmit={handleActivate}>
          <div className="bm-form-group">
            <label className="bm-label">Password</label>
            <input
              type="password"
              className="bm-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="bm-form-group">
            <label className="bm-label">Confirm Password</label>
            <input
              type="password"
              className="bm-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="bm-btn bm-btn-primary" disabled={submitting}>
            {submitting ? 'Activating...' : 'Activate Account'}
          </button>
        </form>

        <div className="bm-links-row">
          <Link to="/login">Back to Login</Link>
        </div>
      </div>
    </div>
  );
}
