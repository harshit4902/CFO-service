import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';

export default function SignupPage() {
  const [step, setStep] = useState('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/auth/signup', {
        method: 'POST',
        body: { name, email, password },
      });
      setStep('verify');
      setSuccess('OTP sent to your email. Please enter it below to verify.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await apiRequest('/auth/signup/verify-otp', {
        method: 'POST',
        body: { email, otp },
      });
      setSuccess('Account verified! Redirecting to login...');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setSuccess('');
    try {
      await apiRequest('/auth/signup/resend-otp', {
        method: 'POST',
        body: { email },
      });
      setSuccess('A new OTP has been sent to your email.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="bm-auth-wrapper">
      <div className="bm-card bm-auth-card">
        <h1 className="bm-card-title">
          {step === 'signup' ? 'Customer Registration' : 'Verify Your Email'}
        </h1>
        <p className="bm-card-subtitle">
          {step === 'signup'
            ? 'Create your CFO-Service customer account.'
            : `Enter the 6-digit OTP sent to ${email}.`}
        </p>

        {error && <div className="bm-alert bm-alert-error">{error}</div>}
        {success && <div className="bm-alert bm-alert-success">{success}</div>}

        {step === 'signup' ? (
          <form onSubmit={handleSignup}>
            <div className="bm-form-group">
              <label className="bm-label">Full Name</label>
              <input
                type="text"
                className="bm-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                required
              />
            </div>

            <div className="bm-form-group">
              <label className="bm-label">Email Address</label>
              <input
                type="email"
                className="bm-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@gmail.com"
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
                placeholder="Min 8 chars, upper, lower, number, symbol"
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
                placeholder="Re-enter your password"
                required
              />
            </div>

            <button type="submit" className="bm-btn bm-btn-primary" disabled={submitting}>
              {submitting ? 'Sending OTP...' : 'Sign Up'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp}>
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
              {submitting ? 'Verifying...' : 'Verify OTP'}
            </button>

            <div className="bm-links-row">
              <button
                type="button"
                onClick={handleResendOtp}
                className="bm-btn bm-btn-outline bm-btn-sm"
              >
                Resend OTP
              </button>
              <Link to="/login">Back to Login</Link>
            </div>
          </form>
        )}

        {step === 'signup' && (
          <div className="bm-links-row">
            <span>Already registered?</span>
            <Link to="/login">Sign In</Link>
          </div>
        )}
      </div>
    </div>
  );
}
