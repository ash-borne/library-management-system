import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { formatSlot } from '../utils/format.js';

const API_URL = import.meta.env.VITE_API_URL;
const OPENS = '08:00';
const CLOSES = '20:00';
const EMPTY_FORM = { spaceId: '', date: '', startTime: '', endTime: '' };

// Today's date as YYYY-MM-DD in the user's own time zone
function todayString() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

// Returns an error message for each field that is not valid.
// "HH:MM" and "YYYY-MM-DD" strings compare correctly as text.
function validate(form) {
  const errors = {};
  if (!form.spaceId) errors.spaceId = 'Choose a space.';
  if (!form.date) errors.date = 'Choose a date.';
  else if (form.date < todayString()) errors.date = 'Choose today or a later date.';
  if (!form.startTime) errors.startTime = 'Choose a start time.';
  if (!form.endTime) errors.endTime = 'Choose an end time.';

  if (form.startTime && form.endTime) {
    if (form.startTime < OPENS || form.endTime > CLOSES) {
      errors.endTime = `The library is open from ${OPENS} to ${CLOSES}.`;
    } else if (form.endTime <= form.startTime) {
      errors.endTime = 'The end time must be after the start time.';
    }
  }
  return errors;
}

export default function SpaceBookingPage() {
  const { authFetch } = useAuth();
  const [spaces, setSpaces] = useState([]);
  // Controlled form: React state holds every input's value
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState(null);

  // The rooms come from GET /spaces
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/spaces`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : []))
      .then(setSpaces)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: undefined });
    setSubmitError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      // Local date + time -> full ISO time, so the server knows the time zone.
      // The server checks for clashes and replies 409 if the slot is taken.
      const created = await authFetch('/bookings', {
        method: 'POST',
        body: {
          spaceId: Number(form.spaceId),
          startTime: new Date(`${form.date}T${form.startTime}`).toISOString(),
          endTime: new Date(`${form.date}T${form.endTime}`).toISOString(),
        },
      });
      setBooking(created);
      setForm(EMPTY_FORM);
    } catch (err) {
      setSubmitError(err.message || 'Could not reach the library server.');
    } finally {
      setSubmitting(false);
    }
  }

  if (booking) {
    return (
      <div className="form-page">
        <h1>Booking confirmed</h1>
        <div className="card summary" role="status">
          <dl className="facts">
            <dt>Space</dt>
            <dd>{booking.space.name}</dd>
            <dt>When</dt>
            <dd>{formatSlot(booking.startTime, booking.endTime)}</dd>
            <dt>Booked by</dt>
            <dd>{booking.user.name}</dd>
          </dl>
          <p className="muted">
            See or cancel it in <Link to="/my-activity">My activity</Link>.
          </p>
        </div>
        <button type="button" onClick={() => setBooking(null)}>
          Book another space
        </button>
      </div>
    );
  }

  const field = (name) => ({
    name,
    value: form[name],
    onChange: handleChange,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });
  const errorFor = (name) =>
    errors[name] && (
      <span id={`${name}-error`} className="field-error">
        {errors[name]}
      </span>
    );

  return (
    <div className="form-page">
      <h1>Book a space</h1>
      <p className="muted">
        Open daily from {OPENS} to {CLOSES}. Bookings last 15 minutes to 4 hours.
      </p>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <label className="form-field">
          <span>Space</span>
          <select {...field('spaceId')}>
            <option value="">Choose a space</option>
            {spaces.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name} (up to {space.capacity} people)
              </option>
            ))}
          </select>
          {errorFor('spaceId')}
        </label>

        <label className="form-field">
          <span>Date</span>
          <input type="date" min={todayString()} {...field('date')} />
          {errorFor('date')}
        </label>

        <div className="form-row">
          <label className="form-field">
            <span>Start time</span>
            <input type="time" min={OPENS} max={CLOSES} step={900} {...field('startTime')} />
            {errorFor('startTime')}
          </label>

          <label className="form-field">
            <span>End time</span>
            <input type="time" min={OPENS} max={CLOSES} step={900} {...field('endTime')} />
            {errorFor('endTime')}
          </label>
        </div>

        {submitError && (
          <p className="alert" role="alert">
            {submitError}
          </p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Booking...' : 'Book this space'}
        </button>
      </form>
    </div>
  );
}
