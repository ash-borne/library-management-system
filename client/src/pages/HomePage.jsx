import { useCallback, useEffect, useState } from 'react';
import BookGrid from '../components/BookGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';

const API_URL = import.meta.env.VITE_API_URL;

// Holds the shared filter state and passes it down to SearchBar,
// the genre filter, the sort control and BookGrid
export default function HomePage() {
  const [search, setSearch] = useState('');
  const [genreId, setGenreId] = useState('');
  const [sortBy, setSortBy] = useState('title');
  const [page, setPage] = useState(1);
  const [genres, setGenres] = useState([]);

  // Load the genres once for the filter dropdown
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/genres`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : []))
      .then(setGenres)
      .catch(() => {
        // BookGrid already shows an error if the server is down
      });
    return () => controller.abort();
  }, []);

  // useCallback keeps this function the same between renders, so
  // SearchBar's debounce effect only reruns when the text changes
  const handleSearch = useCallback((value) => {
    setSearch(value);
    setPage(1);
  }, []);

  function handleGenreChange(event) {
    setGenreId(event.target.value);
    setPage(1);
  }

  function handleSortChange(event) {
    setSortBy(event.target.value);
    setPage(1);
  }

  return (
    <>
      <h1>Browse the catalog</h1>

      <div className="filters">
        <SearchBar onSearch={handleSearch} />

        <label className="field">
          <span>Genre</span>
          <select value={genreId} onChange={handleGenreChange}>
            <option value="">All genres</option>
            {genres.map((genre) => (
              <option key={genre.id} value={genre.id}>
                {genre.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Sort by</span>
          <select value={sortBy} onChange={handleSortChange}>
            <option value="title">Title (A to Z)</option>
            <option value="author">Author (A to Z)</option>
          </select>
        </label>
      </div>

      <BookGrid
        search={search}
        genreId={genreId}
        sortBy={sortBy}
        page={page}
        onPageChange={setPage}
      />
    </>
  );
}
