import React, { useEffect, useState, useCallback } from 'react';
import API from '../utils/api';
import './Dashboard.css';

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', date: '' });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ pages: 1, total: 0 });

  const fetchAppointments = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: p, limit: 10 });
      if (filters.status) params.set('status', filters.status);
      if (filters.date) params.set('date', filters.date);
      const { data } = await API.get(`/appointments?${params}`);
      setAppointments(data.appointments);
      setPagination({ pages: data.pages, total: data.total });
      setPage(p);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { fetchAppointments(1); }, [fetchAppointments]);

  return (
    <div className="page-wrap">
      <div className="page-header">
        <h1>All Appointments</h1>
        <p>{pagination.total} total appointments</p>
      </div>

      <div className="filters-bar" style={{ marginBottom: 20 }}>
        <div className="form-group">
          <label>Status</label>
          <select className="form-control" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="booked">Booked</option>
            <option value="cancelled">Cancelled</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        <div className="form-group">
          <label>Date</label>
          <input className="form-control" type="date" value={filters.date} onChange={e => setFilters({ ...filters, date: e.target.value })} />
        </div>
        <button className="btn btn-secondary" onClick={() => setFilters({ status: '', date: '' })}>Clear</button>
      </div>

      <div className="card">
        {loading ? (
          <div style={{ padding: 60, textAlign: 'center' }}><div className="pulse-loader" style={{ margin: '0 auto' }}></div></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--muted)' }}>No appointments found</td></tr>
                ) : appointments.map(a => (
                  <tr key={a._id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{a.patientId?.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{a.patientId?.email}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>Dr. {a.doctorId?.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{a.doctorId?.specialization}</div>
                    </td>
                    <td>{a.date}</td>
                    <td>{a.time}</td>
                    <td><span className={`badge badge-${a.status}`}>{a.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.pages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={page === 1} onClick={() => fetchAppointments(page - 1)}>‹</button>
          {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
            <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => fetchAppointments(p)}>{p}</button>
          ))}
          <button className="page-btn" disabled={page === pagination.pages} onClick={() => fetchAppointments(page + 1)}>›</button>
        </div>
      )}
    </div>
  );
}
