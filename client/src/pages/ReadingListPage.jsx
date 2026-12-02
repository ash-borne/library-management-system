import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function ReadingListPage() {
  const { books, removeBook, clearList } = useReadingList();
  const { user } = useAuth();

  function handleClear() {
    if (window.confirm('Remove every book from your reading list?')) clearList();
  }

  return (
    <>
      <h1>My reading list</h1>

      {!user && books.length > 0 && (
        <p className="muted">
          <Link to="/login" state={{ from: '/reading-list' }}>
            Log in
          </Link>{' '}
          to keep this list on your account.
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

          <button type="button" className="secondary" onClick={handleClear}>
            Clear list
          </button>
        </>
      )}
    </>
  );
}
