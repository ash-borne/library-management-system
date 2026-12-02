import { createContext, useContext, useEffect, useReducer, useState } from 'react';
import { useAuth } from './AuthContext.jsx';

const ReadingListContext = createContext(null);

// Guests keep one list; each logged-in account keeps its own
const GUEST_KEY = 'readingList:guest';
const storageKeyFor = (user) => (user ? `readingList:user:${user.id}` : GUEST_KEY);

// Restore a saved list from localStorage (an empty list if missing or broken)
function readList(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK':
      // Ignore a book that is already on the list
      return state.some((book) => book.id === action.book.id)
        ? state
        : [...state, action.book];
    case 'REMOVE_BOOK':
      return state.filter((book) => book.id !== action.id);
    case 'CLEAR_LIST':
      return [];
    case 'LOAD_LIST':
      return action.books;
    default:
      throw new Error(`Unknown reading list action: ${action.type}`);
  }
}

export function ReadingListProvider({ children }) {
  const { user } = useAuth();
  const storageKey = storageKeyFor(user);

  // Start from the list saved in localStorage
  const [books, dispatch] = useReducer(readingListReducer, storageKey, readList);
  const [activeKey, setActiveKey] = useState(storageKey);

  // The user logged in or out: switch to that list. On login, the books
  // added as a guest are merged into the account's saved list.
  if (activeKey !== storageKey) {
    const saved = readList(storageKey);
    const merged =
      activeKey === GUEST_KEY
        ? [...saved, ...books.filter((b) => !saved.some((s) => s.id === b.id))]
        : saved;
    setActiveKey(storageKey);
    dispatch({ type: 'LOAD_LIST', books: merged });
  }

  // Save every change to localStorage
  useEffect(() => {
    localStorage.setItem(activeKey, JSON.stringify(books));
  }, [activeKey, books]);

  // Once merged into an account, the guest copy is no longer needed
  useEffect(() => {
    if (user) localStorage.removeItem(GUEST_KEY);
  }, [user]);

  const value = {
    books,
    count: books.length,
    hasBook: (id) => books.some((book) => book.id === id),
    addBook: (book) => dispatch({ type: 'ADD_BOOK', book }),
    removeBook: (id) => dispatch({ type: 'REMOVE_BOOK', id }),
    clearList: () => dispatch({ type: 'CLEAR_LIST' }),
  };

  return (
    <ReadingListContext.Provider value={value}>{children}</ReadingListContext.Provider>
  );
}

export function useReadingList() {
  const context = useContext(ReadingListContext);
  if (!context) throw new Error('useReadingList must be used inside <ReadingListProvider>');
  return context;
}
