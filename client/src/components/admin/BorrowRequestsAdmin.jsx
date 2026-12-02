import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { STATUS_LABELS, formatDate, formatFine } from '../../utils/format.js';

// The buttons a librarian sees for each status (same rules as the API)
const ACTIONS = {
  PENDING: [
    { status: 'APPROVED', label: 'Approve' },
    { status: 'REJECTED', label: 'Reject' },
  ],
  APPROVED: [
    { status: 'BORROWED', label: 'Mark picked up' },
    { status: 'REJECTED', label: 'Reject' },
  ],
  BORROWED: [{ status: 'RETURNED', label: 'Mark returned' }],
  RETURNED: [],
  REJECTED: [],
};

export default function BorrowRequestsAdmin() {
  const { authFetch } = useAuth();
  const [filter, setFilter] = useState('PENDING');
  const [result, setResult] = useState({ filter: null }); // reply for one filter
  const [busy, setBusy] = useState(null); // { id, status } while saving
  const [actionError, setActionError] = useState('');

  // GET /borrow-requests?status=...
  useEffect(() => {
    const query = filter ? `?status=${filter}` : '';
    authFetch(`/borrow-requests${query}`)
      .then((requests) => setResult({ filter, requests }))
      .catch((err) => setResult({ filter, error: err.message }));
  }, [authFetch, filter]);

  // PATCH /borrow-requests/:id - the API sets dates and works out any fine
  async function changeStatus(id, status) {
    setBusy({ id, status });
    setActionError('');
    try {
      const updated = await authFetch(`/borrow-requests/${id}`, {
        method: 'PATCH',
        body: { status },
      });
      setResult((r) => ({
        ...r,
        requests: r.requests.map((req) => (req.id === id ? updated : req)),
      }));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(null);
    }
  }

  const loading = result.filter !== filter;

  return (
    <section>
      <label className="field inline-field">
        <span>Show</span>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All requests</option>
          {Object.keys(ACTIONS).map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </label>

      {actionError && <p className="alert" role="alert">{actionError}</p>}

      {loading ? (
        <p className="message" role="status">Loading requests...</p>
      ) : result.error ? (
        <p className="message error" role="alert">{result.error}</p>
      ) : result.requests.length === 0 ? (
        <p className="message">No requests to show.</p>
      ) : (
        <ul className="data-list">
          {result.requests.map((r) => (
            <li key={r.id} className="card data-row">
              <div>
                <strong>{r.book.title}</strong>
                <p className="muted small">
                  {r.user.name} ({r.user.email}) · Requested {formatDate(r.requestedAt)}
                  {r.dueDate && ` · Due ${formatDate(r.dueDate)}`}
                  {r.returnedAt && ` · Returned ${formatDate(r.returnedAt)}`}
                  {r.status === 'RETURNED' && ` · Fine ${formatFine(r.fineAmount)}`}
                </p>
              </div>
              <div className="row-actions">
                <span className={`status status-${r.status.toLowerCase()}`}>
                  {STATUS_LABELS[r.status]}
                </span>
                {ACTIONS[r.status].map((action) => (
                  <button
                    key={action.status}
                    type="button"
                    className={action.status === 'REJECTED' ? 'secondary' : undefined}
                    disabled={busy?.id === r.id}
                    onClick={() => changeStatus(r.id, action.status)}
                  >
                    {busy?.id === r.id && busy.status === action.status
                      ? 'Saving...'
                      : action.label}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
