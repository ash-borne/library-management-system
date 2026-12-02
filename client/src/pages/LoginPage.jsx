import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiErrorMessage } from '../utils/apiError.js';

const API_URL = import.meta.env.VITE_API_URL;

export default function LoginPage() {
  // Controlled form: React state holds every input's value
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // ProtectedRoute sends users here with the page they wanted
  const from = location.state?.from ?? '/';

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          res.status === 401
            ? 'Incorrect email or password.'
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

  return (
    <div className="form-page">
      <h1>Log in</h1>
      {location.state?.from && (
        <p className="muted">Please log in to continue.</p>
      )}

      <form className="form" onSubmit={handleSubmit} noValidate>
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
          <span>Password</span>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
          />
        </label>

        {error && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting || !form.email || !form.password}>
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="muted">
        New here?{' '}
        <Link to="/register" state={location.state}>
          Create an account
        </Link>
      </p>
    </div>
  );
}
