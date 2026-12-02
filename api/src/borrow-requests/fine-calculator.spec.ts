import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  const dueDate = new Date('2026-12-10T17:00:00Z');
  const RATE = 10;

  it('charges nothing when the book is returned on time', () => {
    const returnedEarly = new Date('2026-12-08T09:30:00Z');
    expect(calculateFine(dueDate, returnedEarly, RATE)).toBe(0);
  });

  it('charges nothing when the book is returned exactly at the due time', () => {
    expect(calculateFine(dueDate, new Date(dueDate), RATE)).toBe(0);
  });

  it('charges the daily rate for each day a book is late', () => {
    const threeDaysLate = new Date('2026-12-13T17:00:00Z');
    expect(calculateFine(dueDate, threeDaysLate, RATE)).toBe(30);
  });

  it('counts part of a day as a full day', () => {
    const twoHoursLate = new Date('2026-12-10T19:00:00Z');
    expect(calculateFine(dueDate, twoHoursLate, RATE)).toBe(10);
  });

  it('charges nothing when the rate is zero', () => {
    const lateReturn = new Date('2026-12-20T17:00:00Z');
    expect(calculateFine(dueDate, lateReturn, 0)).toBe(0);
  });

  it('rejects a negative rate and invalid dates', () => {
    expect(() => calculateFine(dueDate, dueDate, -5)).toThrow(RangeError);
    expect(() => calculateFine(new Date('not a date'), dueDate, RATE)).toThrow(
      RangeError,
    );
  });
});
