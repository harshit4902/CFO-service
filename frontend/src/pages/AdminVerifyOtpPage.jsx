import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminVerifyOtpPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setSession } = useAuth();

  const challengeId = location.state?.challengeId || '';
  const email = location.state?.email || 'your admin email';

  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!challengeId) {
    return (
      <div className="bm-auth-wrapper">
        <div className="bm-card bm-auth-card">
          <h1 className="bm-card-title">Session Expired</h1>
          <p className="bm-card-subtitle">Please log in again to receive an Admin OTP.</p>
          <Link to="/login" className="bm-btn bm-btn-primary" style={{ textDecoration: 'none' }}>
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/auth/admin/verify-otp', {
        method: 'POST',
        body: { challengeId, otp },
      });
      setSession(res.data.accessToken, res.data.user);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setSuccess('');
    try {
      await apiRequest('/auth/admin/resend-otp', {
        method: 'POST',
        body: { challengeId },
      });
      setSuccess('A new Admin OTP has been sent.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="bm-auth-wrapper">
      <div className="bm-card bm-auth-card">
        <h1 className="bm-card-title">Admin OTP Verification</h1>
        <p className="bm-card-subtitle">Enter the 6-digit OTP sent to {email}.</p>

        {error && <div className="bm-alert bm-alert-error">{error}</div>}
        {success && <div className="bm-alert bm-alert-success">{success}</div>}

        <form onSubmit={handleVerify}>
          <div className="bm-form-group">
            <label className="bm-label">6-Digit OTP</label>
            <input
              type="text"
              className="bm-input"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="123456"
              maxLength={6}
              required
            />
          </div>

          <button type="submit" className="bm-btn bm-btn-primary" disabled={submitting}>
            {submitting ? 'Verifying...' : 'Verify & Sign In'}
          </button>
        </form>

        <div className="bm-links-row">
          <button type="button" onClick={handleResend} className="bm-btn bm-btn-outline bm-btn-sm">
            Resend OTP
          </button>
          <Link to="/login">Back to Login</Link>
        </div>
      </div>
    </div>
  );
}
