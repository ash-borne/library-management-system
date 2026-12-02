import { useEffect, useState } from 'react';
import BookCard from './BookCard.jsx';

const API_URL = import.meta.env.VITE_API_URL;
const PAGE_SIZE = 12;

export default function BookGrid({ search, genreId, sortBy, page, onPageChange }) {
  // Only send the filters that are set: /books?genreId=2&search=tolkien&...
  const params = new URLSearchParams({ page, limit: PAGE_SIZE, sortBy });
  if (genreId) params.set('genreId', genreId);
  if (search) params.set('search', search);
  const query = params.toString();

  const [retry, setRetry] = useState(0);
  const requestKey = `${query}#${retry}`;

  // The reply for the most recent finished request, tagged with its key
  const [result, setResult] = useState({ key: null });

  useEffect(() => {
    // Cancel this request if the filters change before it finishes,
    // so an old reply can never replace a newer one
    const controller = new AbortController();

    fetch(`${API_URL}/books?${query}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`The server replied with ${res.status}.`);
        return res.json();
      })
      .then((body) =>
        setResult({ key: requestKey, books: body.data, meta: body.meta }),
      )
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setResult({
          key: requestKey,
          error:
            err instanceof TypeError
              ? 'Could not reach the library server. Is the API running?'
              : err.message,
        });
      });

    return () => controller.abort();
  }, [query, requestKey]);

  // Still loading until the reply for the current filters has arrived
  if (result.key !== requestKey) {
    return (
      <div className="grid" role="status" aria-label="Loading books">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="card skeleton-card" aria-hidden="true">
            <div className="skeleton line short" />
            <div className="skeleton line title" />
            <div className="skeleton line" />
          </div>
        ))}
      </div>
    );
  }

  if (result.error) {
    return (
      <div className="message error" role="alert">
        <p>{result.error}</p>
        <button type="button" onClick={() => setRetry((n) => n + 1)}>
          Try again
        </button>
      </div>
    );
  }

  const { books, meta } = result;

  if (books.length === 0) {
    return (
      <div className="message">
        <p>
          {search || genreId
            ? 'No books match your search. Try another title, author or genre.'
            : 'The catalog is empty.'}
        </p>
      </div>
    );
  }

  return (
    <>
      <p className="result-count">
        {meta.total} {meta.total === 1 ? 'book' : 'books'} found
      </p>

      <div className="grid">
        {books.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>

      {meta.totalPages > 1 && (
        <nav className="pagination" aria-label="Pages">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
          >
            Previous
          </button>
          <span>
            Page {meta.page} of {meta.totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= meta.totalPages}
          >
            Next
          </button>
        </nav>
      )}
    </>
  );
}
