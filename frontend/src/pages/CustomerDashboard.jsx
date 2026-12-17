import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ChangePasswordCard from '../components/ChangePasswordCard';

export default function CustomerDashboard() {
  const { token, user } = useAuth();
  const [info, setInfo] = useState(null);

  useEffect(() => {
    apiRequest('/customer/dashboard', { token })
      .then((res) => setInfo(res))
      .catch(() => {});
  }, [token]);

  return (
    <>
      <section className="bm-hero-banner">
        <div className="bm-container" style={{ padding: 0 }}>
          <h1>Customer Dashboard</h1>
          <p>{info?.message || 'Welcome to CFO-Service.'}</p>
        </div>
      </section>

      <div className="bm-container bm-grid-2">
        <div className="bm-card">
          <h2 className="bm-card-title" style={{ fontSize: '1.15rem' }}>
            Account Overview
          </h2>
          <p className="bm-card-subtitle">Your authenticated Phase 1 profile.</p>
          <p><strong>Email:</strong> {user?.email}</p>
          <p><strong>Role:</strong> {user?.role}</p>
          <p><strong>Status:</strong> {user?.status}</p>
        </div>

        <ChangePasswordCard />
      </div>
    </>
  );
}
