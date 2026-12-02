import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function Navbar() {
  // The count updates everywhere as soon as a book is added or removed
  const { count } = useReadingList();
  const { user, logout } = useAuth();

  return (
    <header className="site-header">
      <nav className="container nav" aria-label="Main">
        <Link to="/" className="brand">
          Library Catalog
        </Link>

        <div className="nav-links">
          <NavLink to="/reading-list">
            Reading list <span className="badge">{count}</span>
          </NavLink>
          <NavLink to="/booking">Book a space</NavLink>

          {user ? (
            <>
              <NavLink to="/my-activity">My activity</NavLink>
              {user.role === 'LIBRARIAN' && <NavLink to="/admin">Admin</NavLink>}
              <span className="muted">Hi, {user.name}</span>
              <button type="button" className="link-button" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
