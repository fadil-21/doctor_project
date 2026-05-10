import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import Icon from '../components/Icon';
import './Dashboard.css';

export default function MyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('upcoming');
  const [cancelling, setCancelling] = useState(null);
  const [msg, setMsg] = useState('');

  const fetchAppointments = async (type) => {
    setLoading(true);
    try {
      const { data } = await API.get(`/appointments/my?type=${type}`);
      setAppointments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAppointments(tab); }, [tab]);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this appointment?')) return;
    setCancelling(id);
    try {
      await API.put(`/appointments/${id}/cancel`);
      setMsg('Appointment cancelled.');
      fetchAppointments(tab);
    } catch (err) {
      setMsg(err.response?.data?.message || 'Cancel failed');
    } finally {
      setCancelling(null);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="page-wrap">
      <div className="page-header">
        <h1>My Appointments</h1>
        <p>Track and manage your appointments</p>
      </div>

      {msg && <div className="alert alert-info">{msg} <button style={{ float: 'right', background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setMsg('')}>x</button></div>}

      <div className="tab-bar">
        {['upcoming', 'past', 'all'].map(t => (
          <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="pulse-loader"></div></div>
      ) : appointments.length === 0 ? (
        <div className="empty-state card" style={{ padding: 60 }}>
          <div className="empty-icon"><Icon name="calendar" size={30} /></div>
          <h3>No {tab} appointments</h3>
          <p>You don't have any {tab} appointments yet</p>
          {tab === 'upcoming' && <Link to="/doctors" className="btn btn-primary" style={{ marginTop: 16 }}>Book an Appointment</Link>}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {appointments.map(a => {
            const active = ['pending', 'accepted', 'booked'].includes(a.status);
            const isPast = a.date < today || !active;
            return (
              <div key={a._id} className="card appt-card">
                <div className="appt-card-inner">
                  <div className="appt-card-left">
                    <div className="appt-avatar" style={{ width: 52, height: 52, fontSize: 20 }}>
                      {a.doctorId?.name?.charAt(0)}
                    </div>
                    <div>
                      <div className="appt-doctor">Dr. {a.doctorId?.name}</div>
                      <div className="appt-spec">{a.doctorId?.specialization}</div>
                      {a.notes && <div className="appt-notes">"{a.notes}"</div>}
                    </div>
                  </div>
                  <div className="appt-card-right">
                    <div className="appt-card-time">
                      <div className="appt-date-big">{new Date(a.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                      <div className="appt-time-big">{a.time}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className={`badge badge-${a.status}`}>{a.status}</span>
                      {!isPast && active && (
                        <button className="btn btn-danger btn-sm" onClick={() => handleCancel(a._id)} disabled={cancelling === a._id}>
                          {cancelling === a._id ? '...' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                {a.doctorId?.consultationFee && (
                  <div style={{ padding: '10px 20px', background: 'var(--bg)', borderTop: '1px solid var(--border)', fontSize: 13, color: 'var(--muted)' }}>
                    Fee: <strong>Rs. {a.doctorId.consultationFee}</strong>
                    {a.doctorId?.phone && <span style={{ marginLeft: 20 }}>Phone: {a.doctorId.phone}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
