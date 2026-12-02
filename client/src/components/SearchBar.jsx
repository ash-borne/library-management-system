import { useEffect, useState } from 'react';

// Waits until the user stops typing for `delay` ms before calling onSearch,
// so the API is not called on every keystroke
export default function SearchBar({ onSearch, delay = 400 }) {
  const [text, setText] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => onSearch(text.trim()), delay);
    // Cleanup: a new keystroke cancels the previous timer
    return () => clearTimeout(timer);
  }, [text, delay, onSearch]);

  return (
    <label className="field search">
      <span>Search</span>
      <input
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Title or author"
      />
    </label>
  );
}
