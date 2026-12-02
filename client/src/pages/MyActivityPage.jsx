import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { STATUS_LABELS, formatDate, formatFine, formatSlot } from '../utils/format.js';

// The logged-in user's own borrow requests and space bookings
export default function MyActivityPage() {
  const { authFetch } = useAuth();
  const [data, setData] = useState(null); // { requests, bookings }
  const [error, setError] = useState('');
  const [cancelError, setCancelError] = useState('');
  // The time the page opened, used to hide Cancel on bookings that have ended
  const [now] = useState(() => Date.now());

  useEffect(() => {
    Promise.all([authFetch('/borrow-requests/mine'), authFetch('/bookings/mine')])
      .then(([requests, bookings]) => setData({ requests, bookings }))
      .catch((err) => setError(err.message || 'Could not load your activity.'));
  }, [authFetch]);

  async function cancelBooking(id) {
    setCancelError('');
    try {
      const updated = await authFetch(`/bookings/${id}/cancel`, { method: 'PATCH' });
      setData((d) => ({
        ...d,
        bookings: d.bookings.map((b) => (b.id === id ? updated : b)),
      }));
    } catch (err) {
      setCancelError(err.message);
    }
  }

  if (error) return <p className="message error" role="alert">{error}</p>;
  if (!data) return <p className="message" role="status">Loading your activity...</p>;

  return (
    <>
      <h1>My activity</h1>

      <h2 className="section-title">Borrow requests</h2>
      {data.requests.length === 0 ? (
        <p className="muted">
          No requests yet. Add books to your <Link to="/reading-list">reading list</Link> and
          request them from there.
        </p>
      ) : (
        <ul className="data-list">
          {data.requests.map((r) => (
            <li key={r.id} className="card data-row">
              <div>
                <Link to={`/books/${r.book.id}`} className="reading-title">
                  {r.book.title}
                </Link>
                <p className="muted small">
                  Requested {formatDate(r.requestedAt)}
                  {r.dueDate && ` · Due ${formatDate(r.dueDate)}`}
                  {r.returnedAt && ` · Returned ${formatDate(r.returnedAt)}`}
                  {r.fineAmount > 0 && ` · Fine ${formatFine(r.fineAmount)}`}
                </p>
              </div>
              <span className={`status status-${r.status.toLowerCase()}`}>
                {STATUS_LABELS[r.status]}
              </span>
            </li>
          ))}
        </ul>
      )}

      <h2 className="section-title">Space bookings</h2>
      {cancelError && <p className="alert" role="alert">{cancelError}</p>}
      {data.bookings.length === 0 ? (
        <p className="muted">
          No bookings yet. <Link to="/booking">Book a space</Link>.
        </p>
      ) : (
        <ul className="data-list">
          {data.bookings.map((b) => (
            <li key={b.id} className="card data-row">
              <div>
                <strong>{b.space.name}</strong>
                <p className="muted small">{formatSlot(b.startTime, b.endTime)}</p>
              </div>
              <div className="row-actions">
                <span className={`status status-${b.status.toLowerCase()}`}>
                  {STATUS_LABELS[b.status]}
                </span>
                {b.status === 'CONFIRMED' && new Date(b.endTime) > now && (
                  <button type="button" className="secondary" onClick={() => cancelBooking(b.id)}>
                    Cancel
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
