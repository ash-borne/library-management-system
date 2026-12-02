import { useState } from 'react';
import BookingsAdmin from '../components/admin/BookingsAdmin.jsx';
import BorrowRequestsAdmin from '../components/admin/BorrowRequestsAdmin.jsx';

const TABS = [
  { id: 'requests', label: 'Borrow requests' },
  { id: 'bookings', label: 'Space bookings' },
];

// Librarian dashboard. App.jsx wraps it in <ProtectedRoute role="LIBRARIAN">.
export default function AdminPage() {
  const [tab, setTab] = useState('requests');

  return (
    <>
      <h1>Library admin</h1>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? 'tab active' : 'tab'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'requests' ? <BorrowRequestsAdmin /> : <BookingsAdmin />}
    </>
  );
}
