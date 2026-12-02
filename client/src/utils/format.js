// Shared display helpers for dates and statuses

export const STATUS_LABELS = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  BORROWED: 'On loan',
  RETURNED: 'Returned',
  CONFIRMED: 'Confirmed',
  CANCELLED: 'Cancelled',
};

export function formatDate(value) {
  return value
    ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';
}

export function formatTime(value) {
  return new Date(value).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

// "20 Dec 2026, 09:00 to 11:00"
export function formatSlot(start, end) {
  return `${formatDate(start)}, ${formatTime(start)} to ${formatTime(end)}`;
}

export function formatFine(amount) {
  return amount > 0 ? `KES ${amount}` : 'None';
}
