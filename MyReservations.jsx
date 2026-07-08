import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function MyReservations() {
  const [reservations, setReservations] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get('/reservations/mine');
      setReservations(data.reservations);
    } catch (err) {
      setError('Could not load your reservations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCancel = async (id) => {
    setCancellingId(id);
    setError('');
    try {
      await api.patch(`/reservations/${id}/cancel`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel reservation.');
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) return <p className="page-status">Loading...</p>;

  return (
    <div className="page">
      <h1>My reservations</h1>
      {error && <p className="error-text">{error}</p>}

      {reservations.length === 0 ? (
        <p className="hint-text">You have no reservations yet.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Time</th>
              <th>Table</th>
              <th>Guests</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {reservations.map((r) => (
              <tr key={r._id}>
                <td>{r.date}</td>
                <td>{r.timeSlot}</td>
                <td>{r.table?.label ?? 'Unknown'}</td>
                <td>{r.guests}</td>
                <td>
                  <span className={`status-badge status-${r.status}`}>{r.status}</span>
                </td>
                <td>
                  {r.status === 'confirmed' && (
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={cancellingId === r._id}
                      onClick={() => handleCancel(r._id)}
                    >
                      {cancellingId === r._id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
