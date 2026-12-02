const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Works out the late fee for a returned book.
 *
 * Every started day after the due date counts as a full day late, so a book
 * returned 2 hours late is fined for 1 day. Returning on or before the due
 * date costs nothing.
 *
 * Pure function: it only uses its arguments, so it is easy to test.
 */
export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay: number,
): number {
  if (Number.isNaN(dueDate.getTime()) || Number.isNaN(returnDate.getTime())) {
    throw new RangeError('dueDate and returnDate must be valid dates');
  }
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new RangeError('ratePerDay must be zero or a positive number');
  }

  const msLate = returnDate.getTime() - dueDate.getTime();
  if (msLate <= 0) {
    return 0;
  }

  const daysLate = Math.ceil(msLate / MS_PER_DAY);
  return daysLate * ratePerDay;
}
