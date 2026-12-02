import { createContext, useContext, useEffect, useReducer } from 'react';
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

// State: { key, books } - the books, and the localStorage key they belong to
function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK':
      // Ignore a book that is already on the list
      return state.books.some((book) => book.id === action.book.id)
        ? state
        : { ...state, books: [...state.books, action.book] };
    case 'REMOVE_BOOK':
      return { ...state, books: state.books.filter((book) => book.id !== action.id) };
    case 'CLEAR_LIST':
      return { ...state, books: [] };
    case 'SWITCH_LIST': {
      // The user logged in or out. On login, the books added as a guest
      // are merged into the account's saved list.
      const { key, saved, mergeCurrent } = action;
      const books = mergeCurrent
        ? [...saved, ...state.books.filter((b) => !saved.some((s) => s.id === b.id))]
        : saved;
      return { key, books };
    }
    default:
      throw new Error(`Unknown reading list action: ${action.type}`);
  }
}

export function ReadingListProvider({ children }) {
  const { user } = useAuth();
  const storageKey = storageKeyFor(user);

  // Start from the list saved in localStorage
  const [state, dispatch] = useReducer(readingListReducer, storageKey, (key) => ({
    key,
    books: readList(key),
  }));

  // When the user logs in or out, switch to that user's list
  useEffect(() => {
    if (state.key === storageKey) return;
    dispatch({
      type: 'SWITCH_LIST',
      key: storageKey,
      saved: readList(storageKey),
      mergeCurrent: state.key === GUEST_KEY,
    });
  }, [storageKey, state.key]);

  // Save every change to localStorage under the list's own key
  useEffect(() => {
    localStorage.setItem(state.key, JSON.stringify(state.books));
    // Once a guest list has been merged into an account, drop the guest copy
    if (state.key !== GUEST_KEY) localStorage.removeItem(GUEST_KEY);
  }, [state]);

  const { books } = state;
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
