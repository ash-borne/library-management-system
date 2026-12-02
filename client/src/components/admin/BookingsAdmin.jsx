import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { STATUS_LABELS, formatSlot } from '../../utils/format.js';

export default function BookingsAdmin() {
  const { authFetch } = useAuth();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');
  const [showPast, setShowPast] = useState(false);
  // The time the page opened, used to tell past bookings from upcoming ones
  const [now] = useState(() => Date.now());

  // GET /bookings - librarians only
  useEffect(() => {
    authFetch('/bookings')
      .then(setBookings)
      .catch((err) => setError(err.message));
  }, [authFetch]);

  async function cancel(id) {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      const updated = await authFetch(`/bookings/${id}/cancel`, { method: 'PATCH' });
      setBookings((list) => list.map((b) => (b.id === id ? updated : b)));
    } catch (err) {
      setError(err.message);
    }
  }

  if (!bookings && !error) {
    return <p className="message" role="status">Loading bookings...</p>;
  }

  const shown = (bookings ?? []).filter((b) => showPast || new Date(b.endTime) > now);

  return (
    <section>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={showPast}
          onChange={(e) => setShowPast(e.target.checked)}
        />
        Show past bookings
      </label>

      {error && <p className="alert" role="alert">{error}</p>}

      {shown.length === 0 ? (
        <p className="message">No upcoming bookings.</p>
      ) : (
        <ul className="data-list">
          {shown.map((b) => (
            <li key={b.id} className="card data-row">
              <div>
                <strong>{b.space.name}</strong>
                <p className="muted small">
                  {formatSlot(b.startTime, b.endTime)} · {b.user.name} ({b.user.email})
                </p>
              </div>
              <div className="row-actions">
                <span className={`status status-${b.status.toLowerCase()}`}>
                  {STATUS_LABELS[b.status]}
                </span>
                {b.status === 'CONFIRMED' && new Date(b.endTime) > now && (
                  <button type="button" className="secondary" onClick={() => cancel(b.id)}>
                    Cancel
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
