import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function AdminReservations() {
  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [dateFilter, setDateFilter] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [busyId, setBusyId] = useState(null);

  const load = async (date) => {
    setLoading(true);
    setError('');
    try {
      const [resReservations, resTables] = await Promise.all([
        api.get('/reservations', { params: date ? { date } : {} }),
        api.get('/tables'),
      ]);
      setReservations(resReservations.data.reservations);
      setTables(resTables.data.tables);
      setTimeSlots(resTables.data.timeSlots);
    } catch (err) {
      setError('Could not load reservations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleFilter = (e) => {
    e.preventDefault();
    load(dateFilter);
  };

  const startEdit = (r) => {
    setEditingId(r._id);
    setEditForm({
      tableId: r.table?._id || '',
      date: r.date,
      timeSlot: r.timeSlot,
      guests: r.guests,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const saveEdit = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await api.patch(`/reservations/${id}`, editForm);
      cancelEdit();
      await load(dateFilter);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update reservation.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await api.patch(`/reservations/${id}/cancel-admin`);
      await load(dateFilter);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel reservation.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <p className="page-status">Loading...</p>;

  return (
    <div className="page">
      <h1>All reservations</h1>

      <form className="filter-bar" onSubmit={handleFilter}>
        <label htmlFor="dateFilter">Filter by date</label>
        <input
          id="dateFilter"
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
        <button type="submit">Apply</button>
        {dateFilter && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setDateFilter('');
              load('');
            }}
          >
            Clear
          </button>
        )}
      </form>

      {error && <p className="error-text">{error}</p>}

      {reservations.length === 0 ? (
        <p className="hint-text">No reservations found.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Date</th>
              <th>Time</th>
              <th>Table</th>
              <th>Guests</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {reservations.map((r) => {
              const isEditing = editingId === r._id;
              return (
                <tr key={r._id}>
                  <td>
                    {r.user?.name ?? 'Unknown'}
                    <div className="hint-text">{r.user?.email}</div>
                  </td>
                  {isEditing ? (
                    <>
                      <td>
                        <input
                          type="date"
                          value={editForm.date}
                          onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                        />
                      </td>
                      <td>
                        <select
                          value={editForm.timeSlot}
                          onChange={(e) => setEditForm({ ...editForm, timeSlot: e.target.value })}
                        >
                          {timeSlots.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select
                          value={editForm.tableId}
                          onChange={(e) => setEditForm({ ...editForm, tableId: e.target.value })}
                        >
                          {tables.map((t) => (
                            <option key={t._id} value={t._id}>
                              {t.label} ({t.capacity})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          min={1}
                          value={editForm.guests}
                          onChange={(e) =>
                            setEditForm({ ...editForm, guests: Number(e.target.value) })
                          }
                        />
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{r.date}</td>
                      <td>{r.timeSlot}</td>
                      <td>{r.table?.label ?? 'Unknown'}</td>
                      <td>{r.guests}</td>
                    </>
                  )}
                  <td>
                    <span className={`status-badge status-${r.status}`}>{r.status}</span>
                  </td>
                  <td className="action-cell">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          disabled={busyId === r._id}
                          onClick={() => saveEdit(r._id)}
                        >
                          Save
                        </button>
                        <button type="button" className="btn-secondary" onClick={cancelEdit}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      r.status === 'confirmed' && (
                        <>
                          <button type="button" onClick={() => startEdit(r)}>
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            disabled={busyId === r._id}
                            onClick={() => handleCancel(r._id)}
                          >
                            Cancel
                          </button>
                        </>
                      )
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
