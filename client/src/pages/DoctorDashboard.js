import React, { useCallback, useEffect, useMemo, useState } from 'react';
import API from '../utils/api';
import Icon from '../components/Icon';
import './Dashboard.css';

const TIME_OPTIONS = ['08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30','14:00','14:30','15:00','15:30','16:00','16:30','17:00','17:30','18:00'];

const getToday = () => {
  const date = new Date();
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return offsetDate.toISOString().split('T')[0];
};

export default function DoctorDashboard() {
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [filters, setFilters] = useState({ status: '', date: '' });
  const [slots, setSlots] = useState([{ date: '', time: '' }]);
  const [loading, setLoading] = useState(true);
  const [savingSlots, setSavingSlots] = useState(false);
  const [msg, setMsg] = useState('');

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.status) params.set('status', filters.status);
      if (filters.date) params.set('date', filters.date);
      const query = params.toString();
      const { data } = await API.get(`/appointments/doctor/my${query ? `?${query}` : ''}`);
      setDoctor(data.doctor);
      setAppointments(data.appointments);
    } catch (err) {
      setMsg(err.response?.data?.message || 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchAppointments(); }, [fetchAppointments]);

  const today = getToday();
  const futureSlots = useMemo(() => (
    [...(doctor?.availableSlots || [])]
      .filter(slot => slot.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
  ), [doctor, today]);

  const stats = useMemo(() => ({
    pending: appointments.filter(a => a.status === 'pending').length,
    accepted: appointments.filter(a => ['accepted', 'booked'].includes(a.status)).length,
    completed: appointments.filter(a => a.status === 'completed').length,
    cancelled: appointments.filter(a => a.status === 'cancelled').length,
    freeSlots: futureSlots.filter(slot => !slot.isBooked).length,
    bookedSlots: futureSlots.filter(slot => slot.isBooked).length,
  }), [appointments, futureSlots]);

  const updateAppointment = async (id, action) => {
    try {
      await API.put(`/appointments/${id}/${action}`);
      const messages = {
        accept: 'Appointment accepted and patient notified.',
        complete: 'Appointment marked complete and patient notified.',
        cancel: 'Appointment cancelled and patient notified.',
      };
      setMsg(messages[action] || 'Appointment updated.');
      fetchAppointments();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Update failed');
    }
  };

  const updateSlotRow = (index, key, value) => {
    setSlots(current => current.map((slot, i) => i === index ? { ...slot, [key]: value } : slot));
  };

  const addSlotRows = async () => {
    const validSlots = slots.filter(slot => slot.date && slot.time);
    if (!validSlots.length) {
      setMsg('Add at least one slot with a date and time.');
      return;
    }

    setSavingSlots(true);
    setMsg('');
    try {
      const { data } = await API.post('/doctors/me/slots', { slots: validSlots });
      setDoctor(data);
      setSlots([{ date: '', time: '' }]);
      setMsg(`${validSlots.length} slot(s) saved.`);
    } catch (err) {
      setMsg(err.response?.data?.message || 'Could not save slots');
    } finally {
      setSavingSlots(false);
    }
  };

  const deleteSlot = async (slotId) => {
    try {
      const { data } = await API.delete(`/doctors/me/slots/${slotId}`);
      setDoctor(data);
      setMsg('Slot removed.');
    } catch (err) {
      setMsg(err.response?.data?.message || 'Could not remove slot');
    }
  };

  return (
    <div className="page-wrap">
      <div className="page-header">
        <h1>{doctor ? `Dr. ${doctor.name}` : 'Doctor Dashboard'}</h1>
        <p>{doctor ? `${doctor.specialization} schedule and appointments` : 'Your schedule and appointments'}</p>
      </div>

      {msg && <div className="alert alert-info">{msg} <button style={{ float: 'right', background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => setMsg('')}>x</button></div>}

      <div className="admin-stats">
        <div className="stat-card card">
          <div className="stat-icon" style={{ background: '#e8f2ff', color: '#0057c2' }}><Icon name="calendar" size={22} /></div>
          <div className="stat-value">{stats.pending}</div>
          <div className="stat-label">Pending Requests</div>
        </div>
        <div className="stat-card card">
          <div className="stat-icon" style={{ background: '#dbeafe', color: '#1d4ed8' }}><Icon name="calendar" size={22} /></div>
          <div className="stat-value">{stats.accepted}</div>
          <div className="stat-label">Accepted Appointments</div>
        </div>
        <div className="stat-card card">
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#047857' }}><Icon name="check" size={22} /></div>
          <div className="stat-value">{stats.completed}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card card">
          <div className="stat-icon" style={{ background: '#fef2f2', color: '#b91c1c' }}><Icon name="x" size={22} /></div>
          <div className="stat-value">{stats.cancelled}</div>
          <div className="stat-label">Cancelled</div>
        </div>
        <div className="stat-card card">
          <div className="stat-icon" style={{ background: '#f5f5f7', color: '#374151' }}><Icon name="activity" size={22} /></div>
          <div className="stat-value">{stats.freeSlots}</div>
          <div className="stat-label">Free Slots</div>
        </div>
        <div className="stat-card card">
          <div className="stat-icon" style={{ background: '#fff7ed', color: '#c2410c' }}><Icon name="clipboard" size={22} /></div>
          <div className="stat-value">{stats.bookedSlots}</div>
          <div className="stat-label">Booked Slots</div>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start', marginBottom: 28 }}>
        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 18, marginBottom: 16 }}>Create Slot Timings</h2>
          {slots.map((slot, index) => (
            <div key={index} className="grid-2" style={{ gap: 12, marginBottom: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Date</label>
                <input className="form-control" type="date" min={today} value={slot.date}
                  onChange={e => updateSlotRow(index, 'date', e.target.value)} />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Time</label>
                <select className="form-control" value={slot.time}
                  onChange={e => updateSlotRow(index, 'time', e.target.value)}>
                  <option value="">Select time</option>
                  {TIME_OPTIONS.map(time => <option key={time} value={time}>{time}</option>)}
                </select>
              </div>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setSlots([...slots, { date: '', time: '' }])}>Add Row</button>
            <button className="btn btn-primary btn-sm" onClick={addSlotRows} disabled={savingSlots}>{savingSlots ? 'Saving...' : 'Save Slots'}</button>
          </div>
        </div>

        <div className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 18, marginBottom: 16 }}>Upcoming Slots</h2>
          {futureSlots.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontSize: 14 }}>No upcoming slots yet.</p>
          ) : (
            <div className="table-wrap" style={{ maxHeight: 320 }}>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {futureSlots.map(slot => (
                    <tr key={slot._id}>
                      <td>{slot.date}</td>
                      <td>{slot.time}</td>
                      <td><span className={`badge ${slot.isBooked ? 'badge-cancelled' : 'badge-completed'}`}>{slot.isBooked ? 'Booked' : 'Available'}</span></td>
                      <td>
                        <button className="btn btn-danger btn-sm" disabled={slot.isBooked} onClick={() => deleteSlot(slot._id)}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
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
                  <th>Date</th>
                  <th>Time</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--muted)' }}>No appointments found</td></tr>
                ) : appointments.map(a => (
                  <tr key={a._id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{a.patientId?.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{a.patientId?.email}</div>
                      {a.patientId?.phone && <div style={{ fontSize: 12, color: 'var(--muted)' }}>{a.patientId.phone}</div>}
                    </td>
                    <td>{a.date}</td>
                    <td>{a.time}</td>
                    <td><span className={`badge badge-${a.status}`}>{a.status}</span></td>
                    <td>{a.notes || '-'}</td>
                    <td>
                      {['pending', 'accepted', 'booked'].includes(a.status) && (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {a.status === 'pending' && (
                            <button className="btn btn-success btn-sm" onClick={() => updateAppointment(a._id, 'accept')}>Accept</button>
                          )}
                          {['accepted', 'booked'].includes(a.status) && (
                            <button className="btn btn-success btn-sm" onClick={() => updateAppointment(a._id, 'complete')}>Complete</button>
                          )}
                          {['pending', 'accepted', 'booked'].includes(a.status) && (
                            <button className="btn btn-danger btn-sm" onClick={() => updateAppointment(a._id, 'cancel')}>Cancel</button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
