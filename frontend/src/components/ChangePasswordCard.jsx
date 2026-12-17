import { useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ChangePasswordCard() {
  const { token, clearSession } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        token,
        body: { currentPassword, newPassword, confirmPassword },
      });
      setSuccess('Password changed. Please log in again.');
      setTimeout(() => clearSession(), 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bm-card">
      <h2 className="bm-card-title" style={{ fontSize: '1.15rem' }}>
        Change Password
      </h2>
      <p className="bm-card-subtitle">Updating your password will invalidate active sessions.</p>

      {error && <div className="bm-alert bm-alert-error">{error}</div>}
      {success && <div className="bm-alert bm-alert-success">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div className="bm-form-group">
          <label className="bm-label">Current Password</label>
          <input
            type="password"
            className="bm-input"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </div>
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
          <label className="bm-label">Confirm New Password</label>
          <input
            type="password"
            className="bm-input"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="bm-btn bm-btn-primary" disabled={submitting}>
          {submitting ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
