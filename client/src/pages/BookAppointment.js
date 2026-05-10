import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../utils/api';
import Icon from '../components/Icon';
import './BookAppointment.css';

const getToday = () => {
  const date = new Date();
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return offsetDate.toISOString().split('T')[0];
};

export default function BookAppointment() {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [nextAvailable, setNextAvailable] = useState(null);
  const [filterDate, setFilterDate] = useState('');

  useEffect(() => {
    setLoading(true);
    API.get(`/doctors/${doctorId}`)
      .then(r => setDoctor(r.data))
      .catch(err => setError(err.response?.data?.message || 'Doctor not found'))
      .finally(() => setLoading(false));
  }, [doctorId]);

  const today = getToday();

  const slotsByDate = useMemo(() => {
    if (!doctor?.availableSlots) return {};
    return doctor.availableSlots
      .filter(s => s.date >= today)
      .filter(s => !filterDate || s.date === filterDate)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
      .reduce((acc, slot) => {
        if (!acc[slot.date]) acc[slot.date] = [];
        acc[slot.date].push(slot);
        return acc;
      }, {});
  }, [doctor, filterDate, today]);

  useEffect(() => {
    if (!selectedSlot) return;
    const visible = Object.values(slotsByDate).flat().some(slot => slot._id === selectedSlot._id && !slot.isBooked);
    if (!visible) setSelectedSlot(null);
  }, [slotsByDate, selectedSlot]);

  const handleBook = async () => {
    if (!selectedSlot) { setError('Please select a time slot'); return; }
    setError('');
    setNextAvailable(null);
    setSubmitting(true);
    try {
      await API.post('/appointments', { doctorId, date: selectedSlot.date, time: selectedSlot.time, notes });
      setSuccess(`Appointment request sent for ${selectedSlot.date} at ${selectedSlot.time}. The doctor will accept or cancel it.`);
      setTimeout(() => navigate('/appointments'), 1200);
    } catch (err) {
      const msg = err.response?.data?.message || 'Booking failed';
      setError(msg);
      if (err.response?.data?.nextAvailable) setNextAvailable(err.response.data.nextAvailable);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading-screen"><div className="pulse-loader"></div></div>;
  if (!doctor) return <div className="page-wrap"><div className="alert alert-error">{error || 'Doctor not found'}</div></div>;

  return (
    <div className="page-wrap">
      <button className="btn btn-secondary btn-sm" style={{ marginBottom: 20 }} onClick={() => navigate(-1)}>
        Back
      </button>

      <div className="book-layout">
        <div className="book-sidebar">
          <div className="card" style={{ padding: 24, position: 'sticky', top: 84 }}>
            <div className="doc-header" style={{ marginBottom: 20 }}>
              <div className="doc-avatar" style={{ width: 64, height: 64, fontSize: 26 }}>{doctor.name.charAt(0)}</div>
              <div>
                <div className="doc-name">Dr. {doctor.name}</div>
                <div className="doc-spec">{doctor.specialization}</div>
              </div>
            </div>
            <div className="book-meta">
              <div className="book-meta-row"><span>Rating</span><strong>{doctor.rating} / 5</strong></div>
              <div className="book-meta-row"><span>Experience</span><strong>{doctor.experience} years</strong></div>
              <div className="book-meta-row"><span>Fee</span><strong>Rs. {doctor.consultationFee}</strong></div>
              {doctor.phone && <div className="book-meta-row"><span>Phone</span><strong>{doctor.phone}</strong></div>}
            </div>
            {doctor.bio && (
              <div style={{ marginTop: 16, padding: '14px', background: 'var(--bg)', borderRadius: 10 }}>
                <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>{doctor.bio}</p>
              </div>
            )}
          </div>
        </div>

        <div className="book-main">
          <div className="card" style={{ padding: 28 }}>
            <h2 style={{ marginBottom: 6 }}>Select a Time Slot</h2>
            <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 24 }}>Choose your preferred date and time.</p>

            <div className="form-group" style={{ maxWidth: 220 }}>
              <label>Filter by Date</label>
              <input className="form-control" type="date" min={today} value={filterDate}
                onChange={e => setFilterDate(e.target.value)} />
            </div>

            {error && (
              <div className="alert alert-error">
                {error}
                {nextAvailable && (
                  <div style={{ marginTop: 8 }}>
                    Next available: <strong>{nextAvailable.date} at {nextAvailable.time}</strong>
                    <button className="btn btn-sm btn-primary" style={{ marginLeft: 10 }}
                      onClick={() => { setSelectedSlot(nextAvailable); setError(''); }}>
                      Select
                    </button>
                  </div>
                )}
              </div>
            )}
            {success && <div className="alert alert-success">{success}</div>}

            {Object.keys(slotsByDate).length === 0 ? (
              <div className="empty-state" style={{ padding: '40px 0' }}>
                <div className="empty-icon"><Icon name="calendar" size={30} /></div>
                <h3>No available slots</h3>
                <p>{filterDate ? 'No slots on this date. Try another date.' : 'No upcoming slots available for this doctor.'}</p>
                {filterDate && <button className="btn btn-secondary" style={{ marginTop: 12 }} onClick={() => setFilterDate('')}>Show all dates</button>}
              </div>
            ) : (
              Object.entries(slotsByDate).map(([date, slots]) => (
                <div key={date} className="slot-group">
                  <div className="slot-date-label">
                    {new Date(date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  </div>
                  <div className="slot-grid">
                    {slots.map(slot => (
                      <button key={slot._id}
                        className={`slot-btn ${slot.isBooked ? 'booked' : ''} ${selectedSlot?._id === slot._id ? 'selected' : ''}`}
                        disabled={slot.isBooked}
                        title={slot.isBooked ? 'Already booked' : 'Available'}
                        onClick={() => { if (!slot.isBooked) { setSelectedSlot(slot); setError(''); } }}>
                        {slot.time}
                        {slot.isBooked && <span className="slot-state">Booked</span>}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}

            {selectedSlot && (
              <div className="selected-summary">
                <div className="selected-info">
                  <div style={{ fontSize: 13, color: 'var(--muted)' }}>Selected Slot</div>
                  <div style={{ fontWeight: 600 }}>{selectedSlot.date} at {selectedSlot.time}</div>
                </div>
              </div>
            )}

            <div className="form-group" style={{ marginTop: 20 }}>
              <label>Notes (optional)</label>
              <textarea className="form-control" rows={3} placeholder="Describe your symptoms or reason for visit..."
                value={notes} onChange={e => setNotes(e.target.value)} />
            </div>

            <button className="btn btn-primary btn-lg" style={{ width: '100%' }}
              onClick={handleBook} disabled={submitting || !selectedSlot}>
              {submitting ? 'Booking...' : `Confirm Appointment${selectedSlot ? ` - Rs. ${doctor.consultationFee}` : ''}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
