import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/auth/forgot-password', { method: 'POST', body: { email } });
      setSuccess('If an eligible account exists, an OTP has been sent.');
      setStep('verify');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/auth/forgot-password/verify-otp', {
        method: 'POST',
        body: { email, otp },
      });
      setResetToken(res.data.resetToken);
      setSuccess('OTP verified. Set your new password below.');
      setStep('reset');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: { resetToken, newPassword, confirmPassword },
      });
      setSuccess('Password reset successfully! Redirecting to login...');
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
        <h1 className="bm-card-title">Reset Password</h1>
        <p className="bm-card-subtitle">Available for Customer and Analyst accounts.</p>

        {error && <div className="bm-alert bm-alert-error">{error}</div>}
        {success && <div className="bm-alert bm-alert-success">{success}</div>}

        {step === 'request' && (
          <form onSubmit={handleRequestOtp}>
            <div className="bm-form-group">
              <label className="bm-label">Email Address</label>
              <input
                type="email"
                className="bm-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="bm-btn bm-btn-primary" disabled={submitting}>
              {submitting ? 'Sending...' : 'Send Reset OTP'}
            </button>
          </form>
        )}

        {step === 'verify' && (
          <form onSubmit={handleVerifyOtp}>
            <div className="bm-form-group">
              <label className="bm-label">6-Digit OTP</label>
              <input
                type="text"
                className="bm-input"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                required
              />
            </div>
            <button type="submit" className="bm-btn bm-btn-primary" disabled={submitting}>
              {submitting ? 'Verifying...' : 'Verify OTP'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleResetPassword}>
            <div className="bm-form-group">
              <label className="bm-label">New Password</label>
              <input
                type="password"
                className="bm-input"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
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
              {submitting ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}

        <div className="bm-links-row">
          <Link to="/login">Back to Login</Link>
        </div>
      </div>
    </div>
  );
}
