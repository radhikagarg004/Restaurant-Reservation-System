import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function NewReservation() {
  const navigate = useNavigate();
  const [tables, setTables] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [form, setForm] = useState({ tableId: '', date: todayISO(), timeSlot: '', guests: 2 });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTables = async () => {
      try {
        const { data } = await api.get('/tables');
        setTables(data.tables.filter((t) => t.isActive));
        setTimeSlots(data.timeSlots);
      } catch (err) {
        setError('Could not load tables. Please refresh the page.');
      } finally {
        setLoading(false);
      }
    };
    loadTables();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: name === 'guests' ? Number(value) : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await api.post('/reservations', form);
      setSuccess('Reservation confirmed!');
      setTimeout(() => navigate('/reservations/mine'), 1000);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  const suitableTables = tables.filter((t) => t.capacity >= form.guests);

  if (loading) return <p className="page-status">Loading...</p>;

  return (
    <div className="page">
      <h1>Book a table</h1>
      <form className="card-form" onSubmit={handleSubmit}>
        {error && <p className="error-text">{error}</p>}
        {success && <p className="success-text">{success}</p>}

        <label htmlFor="date">Date</label>
        <input
          id="date"
          name="date"
          type="date"
          min={todayISO()}
          value={form.date}
          onChange={handleChange}
          required
        />

        <label htmlFor="timeSlot">Time slot</label>
        <select id="timeSlot" name="timeSlot" value={form.timeSlot} onChange={handleChange} required>
          <option value="" disabled>
            Select a time slot
          </option>
          {timeSlots.map((slot) => (
            <option key={slot} value={slot}>
              {slot}
            </option>
          ))}
        </select>

        <label htmlFor="guests">Number of guests</label>
        <input
          id="guests"
          name="guests"
          type="number"
          min={1}
          value={form.guests}
          onChange={handleChange}
          required
        />

        <label htmlFor="tableId">Table</label>
        <select id="tableId" name="tableId" value={form.tableId} onChange={handleChange} required>
          <option value="" disabled>
            Select a table
          </option>
          {suitableTables.map((t) => (
            <option key={t._id} value={t._id}>
              {t.label} (seats {t.capacity})
            </option>
          ))}
        </select>
        {suitableTables.length === 0 && (
          <p className="hint-text">No tables large enough for this party size.</p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Booking...' : 'Confirm reservation'}
        </button>
      </form>
    </div>
  );
}
