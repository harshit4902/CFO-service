import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ChangePasswordCard from '../components/ChangePasswordCard';

export default function AnalystDashboard() {
  const { token, user } = useAuth();
  const [info, setInfo] = useState(null);

  useEffect(() => {
    apiRequest('/analyst/dashboard', { token })
      .then((res) => setInfo(res))
      .catch(() => {});
  }, [token]);

  return (
    <>
      <section className="bm-hero-banner">
        <div className="bm-container" style={{ padding: 0 }}>
          <h1>Analyst (RM) Dashboard</h1>
          <p>{info?.message || 'Welcome to CFO-Service Analyst Portal.'}</p>
        </div>
      </section>

      <div className="bm-container bm-grid-2">
        <div className="bm-card">
          <h2 className="bm-card-title" style={{ fontSize: '1.15rem' }}>
            Relationship Manager Profile
          </h2>
          <p className="bm-card-subtitle">Your authenticated Phase 1 profile.</p>
          <p><strong>Name:</strong> {user?.name}</p>
          <p><strong>Email:</strong> {user?.email}</p>
          <p><strong>Branch:</strong> {user?.branchName}</p>
          <p><strong>Role:</strong> {user?.role}</p>
        </div>

        <ChangePasswordCard />
      </div>
    </>
  );
}
