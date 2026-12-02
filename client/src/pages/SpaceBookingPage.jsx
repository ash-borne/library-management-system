import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

// Library spaces. Week 5 adds these to the database and API.
const SPACES = [
  { id: 'study-room-a', name: 'Study Room A (up to 4 people)' },
  { id: 'study-room-b', name: 'Study Room B (up to 6 people)' },
  { id: 'computer-lab', name: 'Computer Lab (up to 12 people)' },
  { id: 'reading-hall', name: 'Quiet Reading Hall (up to 20 people)' },
];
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
  const { user } = useAuth();
  // Controlled form: React state holds every input's value
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [booked, setBooked] = useState(null);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: undefined });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // Week 5: POST this to the API with the JWT from AuthContext
    setBooked({ ...form, space: SPACES.find((s) => s.id === form.spaceId).name });
    setForm(EMPTY_FORM);
  }

  if (booked) {
    return (
      <div className="form-page">
        <h1>Booking request</h1>
        <div className="card summary" role="status">
          <dl className="facts">
            <dt>Space</dt>
            <dd>{booked.space}</dd>
            <dt>Date</dt>
            <dd>{booked.date}</dd>
            <dt>Time</dt>
            <dd>
              {booked.startTime} to {booked.endTime}
            </dd>
            <dt>Booked by</dt>
            <dd>{user.name}</dd>
          </dl>
          <p className="muted">
            Not sent yet: the booking service is added in Week 5.
          </p>
        </div>
        <button type="button" onClick={() => setBooked(null)}>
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
        Open daily from {OPENS} to {CLOSES}.
      </p>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <label className="form-field">
          <span>Space</span>
          <select {...field('spaceId')}>
            <option value="">Choose a space</option>
            {SPACES.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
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

        <button type="submit">Request booking</button>
      </form>
    </div>
  );
}
