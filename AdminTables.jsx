import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function AdminTables() {
  const [tables, setTables] = useState([]);
  const [form, setForm] = useState({ label: '', capacity: 2 });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get('/tables');
      setTables(data.tables);
    } catch (err) {
      setError('Could not load tables.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/tables', form);
      setForm({ label: '', capacity: 2 });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create table.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (table) => {
    setBusyId(table._id);
    setError('');
    try {
      await api.patch(`/tables/${table._id}`, { isActive: !table.isActive });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update table.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await api.delete(`/tables/${id}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete table.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <p className="page-status">Loading...</p>;

  return (
    <div className="page">
      <h1>Manage tables</h1>

      <form className="card-form inline-form" onSubmit={handleCreate}>
        <label htmlFor="label">Label</label>
        <input
          id="label"
          value={form.label}
          onChange={(e) => setForm({ ...form, label: e.target.value })}
          placeholder="e.g. T7"
          required
        />
        <label htmlFor="capacity">Capacity</label>
        <input
          id="capacity"
          type="number"
          min={1}
          value={form.capacity}
          onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
          required
        />
        <button type="submit" disabled={submitting}>
          {submitting ? 'Adding...' : 'Add table'}
        </button>
      </form>

      {error && <p className="error-text">{error}</p>}

      <table className="data-table">
        <thead>
          <tr>
            <th>Label</th>
            <th>Capacity</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {tables.map((t) => (
            <tr key={t._id}>
              <td>{t.label}</td>
              <td>{t.capacity}</td>
              <td>
                <span className={`status-badge ${t.isActive ? 'status-confirmed' : 'status-cancelled'}`}>
                  {t.isActive ? 'active' : 'inactive'}
                </span>
              </td>
              <td className="action-cell">
                <button type="button" disabled={busyId === t._id} onClick={() => toggleActive(t)}>
                  {t.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={busyId === t._id}
                  onClick={() => handleDelete(t._id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint-text">
        Deactivating a table hides it from new bookings without deleting its reservation history.
        Deleting a table removes it permanently (only do this if it has no reservation history).
      </p>
    </div>
  );
}
