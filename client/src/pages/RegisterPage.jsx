import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiErrorMessage } from '../utils/apiError.js';

const API_URL = import.meta.env.VITE_API_URL;

export default function RegisterPage() {
  // Controlled form: React state holds every input's value
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from ?? '/';

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    // Same rules as the API's RegisterDto, checked before sending
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { name, email, password } = form;
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          res.status === 409
            ? 'An account with this email already exists. Try logging in.'
            : apiErrorMessage(res.status, data),
        );
        return;
      }
      login(data); // stores the returned JWT in localStorage
      navigate(from, { replace: true });
    } catch {
      setError('Could not reach the library server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const incomplete = !form.name || !form.email || !form.password || !form.confirmPassword;

  return (
    <div className="form-page">
      <h1>Create an account</h1>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <label className="form-field">
          <span>Full name</span>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            autoComplete="name"
            required
          />
        </label>

        <label className="form-field">
          <span>Email</span>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
        </label>

        <label className="form-field">
          <span>Password (at least 8 characters)</span>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            autoComplete="new-password"
            required
          />
        </label>

        <label className="form-field">
          <span>Confirm password</span>
          <input
            type="password"
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={handleChange}
            autoComplete="new-password"
            required
          />
        </label>

        {error && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting || incomplete}>
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="muted">
        Already have an account?{' '}
        <Link to="/login" state={location.state}>
          Log in
        </Link>
      </p>
    </div>
  );
}
