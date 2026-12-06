import { Mail, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { exceedsPasswordLimit, MIN_SIGNUP_PASSWORD_LENGTH, PASSWORD_TOO_LONG } from '../../server/passwordPolicy.js';
import { getCurrentUser, signupAPI } from '../api';
import AuthLayout from '../components/AuthLayout';
import GoogleSignIn from '../components/GoogleSignIn';
import PasswordField from '../components/PasswordField';

export default function Signup() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const user = getCurrentUser();

  if (user) return <Navigate to={user.role === 'officer' ? '/officer' : '/dashboard'} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');

    const fields = new FormData(event.currentTarget);
    const name = fields.get('name').trim();
    const email = fields.get('email').trim();
    const password = fields.get('password');
    if (!name) return setError('Enter your full name.');
    if (exceedsPasswordLimit(password)) return setError(PASSWORD_TOO_LONG);
    if ([...password].length < MIN_SIGNUP_PASSWORD_LENGTH) return setError(`Use at least ${MIN_SIGNUP_PASSWORD_LENGTH} characters.`);
    if (password !== fields.get('confirmPassword')) return setError('Passwords do not match.');

    setBusy('email');
    try {
      await signupAPI(name, email, password);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setError(error.status ? error.message : 'Account creation failed. Try again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <AuthLayout signup>
      <div className="login-heading">
        <h1>Create your student account</h1>
      </div>

      <form onSubmit={handleSubmit}>
        <label htmlFor="name">Full name</label>
        <div className="input-wrap">
          <UserRound size={18} aria-hidden="true" />
          <input id="name" name="name" autoComplete="name" required maxLength={100} />
        </div>

        <label htmlFor="email">Email address</label>
        <div className="input-wrap">
          <Mail size={18} aria-hidden="true" />
          <input id="email" name="email" type="email" autoComplete="email" required maxLength={200} />
        </div>

        <PasswordField name="password" autoComplete="new-password" aria-describedby="password-hint" required />
        <p id="password-hint" className="auth-hint">Use at least {MIN_SIGNUP_PASSWORD_LENGTH} characters.</p>
        <PasswordField label="Confirm password" id="confirm-password" name="confirmPassword" autoComplete="new-password" required />

        {error && <div className="form-error" role="alert">{error}</div>}
        <button type="submit" className="button button-primary full-width" disabled={Boolean(busy)}>
          {busy === 'email' ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <GoogleSignIn signup busy={busy} setBusy={setBusy} />
      <p className="auth-switch">Already have an account? <Link to="/login" className="auth-link">Sign in</Link></p>
    </AuthLayout>
  );
}
