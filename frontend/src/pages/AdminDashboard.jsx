import { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const { token } = useAuth();
  const [analysts, setAnalysts] = useState([]);
  const [listError, setListError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [branchName, setBranchName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAnalysts = useCallback(async () => {
    if (!token) return;
    setListError('');
    try {
      const res = await apiRequest('/admin/analysts?page=1&limit=20', { token });
      setAnalysts(res.data || []);
    } catch (err) {
      setListError(err.message || 'Failed to load analysts.');
    }
  }, [token]);

  useEffect(() => {
    loadAnalysts();
  }, [loadAnalysts]);

  const handleCreateAnalyst = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await apiRequest('/admin/analysts', {
        method: 'POST',
        token,
        body: { name, email, branchName },
      });
      setSuccess('Analyst created and activation email sent.');
      setName('');
      setEmail('');
      setBranchName('');
      loadAnalysts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="bm-hero-banner">
        <div className="bm-container" style={{ padding: 0 }}>
          <h1>Admin Dashboard</h1>
          <p>Manage Analyst (RM) accounts and platform access.</p>
        </div>
      </section>

      <div className="bm-container bm-grid-2">
        <div className="bm-card">
          <h2 className="bm-card-title" style={{ fontSize: '1.15rem' }}>
            Create Analyst Account
          </h2>
          <p className="bm-card-subtitle">
            Enter analyst details to send an activation email.
          </p>

          {error && <div className="bm-alert bm-alert-error">{error}</div>}
          {success && <div className="bm-alert bm-alert-success">{success}</div>}

          <form onSubmit={handleCreateAnalyst}>
            <div className="bm-form-group">
              <label className="bm-label">Analyst Name</label>
              <input
                type="text"
                className="bm-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Rahul Sharma"
                required
              />
            </div>
            <div className="bm-form-group">
              <label className="bm-label">Corporate Email</label>
              <input
                type="email"
                className="bm-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rahul.sharma@bazaarmoney.com"
                required
              />
            </div>
            <div className="bm-form-group">
              <label className="bm-label">Branch Name</label>
              <input
                type="text"
                className="bm-input"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="Kolkata Branch"
                required
              />
            </div>
            <button type="submit" className="bm-btn bm-btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Analyst'}
            </button>
          </form>
        </div>

        <div className="bm-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
            <h2 className="bm-card-title" style={{ fontSize: '1.15rem', marginBottom: 0 }}>
              Registered Analysts
            </h2>
            <button
              type="button"
              onClick={loadAnalysts}
              className="bm-btn bm-btn-outline bm-btn-sm"
            >
              Refresh
            </button>
          </div>
          <p className="bm-card-subtitle">List of Relationship Managers and their activation status.</p>

          {listError && <div className="bm-alert bm-alert-error">{listError}</div>}

          <div className="bm-table-wrap">
            <table className="bm-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Branch</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {analysts.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ color: 'var(--bm-text-muted)' }}>
                      No analysts created yet.
                    </td>
                  </tr>
                ) : (
                  analysts.map((a) => (
                    <tr key={a.id}>
                      <td>{a.name}</td>
                      <td>{a.email}</td>
                      <td>{a.branchName}</td>
                      <td>
                        <span
                          className={`bm-badge ${
                            a.status === 'ACTIVE' ? 'bm-badge-active' : 'bm-badge-pending'
                          }`}
                        >
                          {a.status === 'ACTIVE' ? 'Activated' : 'Not Activated'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
