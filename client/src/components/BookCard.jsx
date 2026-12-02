import { Link } from 'react-router-dom';

// One book in the grid. BookGrid renders it with key={book.id}.
export default function BookCard({ book }) {
  return (
    <Link to={`/books/${book.id}`} className="card book-card">
      <span className="genre-tag">{book.genre?.name}</span>
      <h2>{book.title}</h2>
      <p className="author">{book.author}</p>
      {book.publishedYear && <p className="year">{book.publishedYear}</p>}
    </Link>
  );
}
