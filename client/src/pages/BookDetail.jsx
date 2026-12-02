import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

const API_URL = import.meta.env.VITE_API_URL;

export default function BookDetail() {
  // The :id part of /books/:id
  const { id } = useParams();
  const { hasBook, addBook, removeBook } = useReadingList();

  // The reply for the most recent finished request, tagged with its id
  const [result, setResult] = useState({ id: null });

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_URL}/books/${id}`, { signal: controller.signal })
      .then((res) => {
        // 404 for an unknown id, 400 for one that is not a number
        if (res.status === 404 || res.status === 400) return { notFound: true };
        if (!res.ok) throw new Error(`The server replied with ${res.status}.`);
        return res.json().then((book) => ({ book }));
      })
      .then((data) => setResult({ id, ...data }))
      .catch((err) => {
        if (err.name !== 'AbortError') setResult({ id, error: true });
      });

    return () => controller.abort();
  }, [id]);

  const backLink = (
    <Link to="/" className="back-link">
      ← Back to the catalog
    </Link>
  );

  // Still loading until the reply for this id has arrived
  if (result.id !== id) {
    return (
      <div role="status" aria-label="Loading book">
        {backLink}
        <div className="detail" aria-hidden="true">
          <div className="skeleton line short" />
          <div className="skeleton line heading" />
          <div className="skeleton line" />
          <div className="skeleton line" />
        </div>
      </div>
    );
  }

  if (result.notFound || result.error) {
    return (
      <div className={`message${result.error ? ' error' : ''}`} role="alert">
        <p>
          {result.notFound
            ? 'We could not find that book.'
            : 'Could not load this book. Please try again later.'}
        </p>
        {backLink}
      </div>
    );
  }

  const { book } = result;
  const onList = hasBook(book.id);

  function toggleReadingList() {
    if (onList) {
      removeBook(book.id);
    } else {
      // Save only what the reading list page shows
      const { title, author } = book;
      addBook({ id: book.id, title, author, genre: book.genre?.name });
    }
  }

  return (
    <article>
      {backLink}
      <div className="detail">
        <span className="genre-tag">{book.genre?.name}</span>
        <h1>{book.title}</h1>
        <p className="author">by {book.author}</p>

        <dl className="facts">
          <dt>Genre</dt>
          <dd>{book.genre?.name}</dd>
          <dt>Published</dt>
          <dd>{book.publishedYear ?? 'Unknown'}</dd>
          <dt>ISBN</dt>
          <dd>{book.isbn}</dd>
          <dt>Copies in the library</dt>
          <dd>{book.totalCopies}</dd>
        </dl>

        <button
          type="button"
          className={onList ? 'secondary' : undefined}
          onClick={toggleReadingList}
          aria-pressed={onList}
        >
          {onList ? 'Remove from reading list' : 'Add to reading list'}
        </button>
      </div>
    </article>
  );
}
