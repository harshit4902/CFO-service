import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { setSession } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password },
      });

      if (res.data?.requiresOtp) {
        navigate('/admin/verify-otp', {
          state: { challengeId: res.data.challengeId, email },
        });
        return;
      }

      const { accessToken, user } = res.data;
      setSession(accessToken, user);
      navigate(`/${user.role.toLowerCase()}/dashboard`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bm-auth-wrapper">
      <div className="bm-card bm-auth-card">
        <h1 className="bm-card-title">Welcome Back</h1>
        <p className="bm-card-subtitle">
          Sign in to your Customer, Analyst, or Admin account.
        </p>

        {error && <div className="bm-alert bm-alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="bm-form-group">
            <label className="bm-label">Email Address</label>
            <input
              type="email"
              className="bm-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="bm-form-group">
            <label className="bm-label">Password</label>
            <input
              type="password"
              className="bm-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          <button type="submit" className="bm-btn bm-btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="bm-links-row">
          <Link to="/forgot-password">Forgot Password?</Link>
          <Link to="/signup">Create Customer Account</Link>
        </div>
      </div>
    </div>
  );
}
