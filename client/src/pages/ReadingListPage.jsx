import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function ReadingListPage() {
  const { books, removeBook, clearList } = useReadingList();
  const { user, authFetch } = useAuth();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sentCount, setSentCount] = useState(0);

  function handleClear() {
    if (window.confirm('Remove every book from your reading list?')) clearList();
  }

  // POST /borrow-requests with every book on the list
  async function handleBorrow() {
    setSending(true);
    setError('');
    try {
      const created = await authFetch('/borrow-requests', {
        method: 'POST',
        body: { bookIds: books.map((book) => book.id) },
      });
      setSentCount(created.length);
      clearList();
    } catch (err) {
      setError(err.message || 'Could not reach the library server.');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <h1>My reading list</h1>

      {sentCount > 0 && (
        <p className="notice" role="status">
          Request sent for {sentCount} {sentCount === 1 ? 'book' : 'books'}. Track it in{' '}
          <Link to="/my-activity">My activity</Link>.
        </p>
      )}

      {books.length === 0 ? (
        <div className="message">
          <p>Your reading list is empty.</p>
          <Link to="/">Browse the catalog</Link>
        </div>
      ) : (
        <>
          <ul className="reading-list">
            {books.map((book) => (
              <li key={book.id} className="card reading-item">
                <div>
                  <Link to={`/books/${book.id}`} className="reading-title">
                    {book.title}
                  </Link>
                  <p className="author">
                    {book.author}
                    {book.genre && ` · ${book.genre}`}
                  </p>
                </div>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => removeBook(book.id)}
                  aria-label={`Remove ${book.title}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>

          {error && (
            <p className="alert" role="alert">
              {error}
            </p>
          )}

          <div className="actions">
            {user ? (
              <button type="button" onClick={handleBorrow} disabled={sending}>
                {sending ? 'Sending request...' : 'Request to borrow'}
              </button>
            ) : (
              <p className="muted">
                <Link to="/login" state={{ from: '/reading-list' }}>
                  Log in
                </Link>{' '}
                to request these books. Your list will be kept.
              </p>
            )}
            <button type="button" className="secondary" onClick={handleClear}>
              Clear list
            </button>
          </div>
        </>
      )}
    </>
  );
}
