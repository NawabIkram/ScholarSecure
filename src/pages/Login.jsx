import { Mail } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import GoogleSignIn from '../components/GoogleSignIn';
import PasswordField from '../components/PasswordField';
import { loginAPI } from '../api';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordStrength, setPasswordStrength] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('session_expired') === '1') {
      setError('Your session has expired or was invalidated. Please sign in again.');
    }
  }, [location.search]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > 200 ||
        !password || new TextEncoder().encode(password).length > 72) {
      setError('Enter a valid email and password.');
      return;
    }
    setBusy('email');

    try {
      const user = await loginAPI(address, password);
      navigate(user.role === 'officer' ? '/officer' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setBusy(null);
    }
  }

  function handlePasswordChange(event) {
    const value = event.target.value;
    setPassword(value);
    setPasswordStrength(value ? window.checkPasswordStrength?.(value) || null : null);
  }

  return (
    <AuthLayout>
      <div className="login-heading">
        <span className="eyebrow">Secure access</span>
        <h2>Sign in to ScholarSecure</h2>
        <p>Your credentials are verified against the backend. Passwords are never stored in plaintext.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="email">Email address</label>
        <div className="input-wrap">
          <Mail size={18} />
          <input id="email" type="email" maxLength={200} required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </div>

        <PasswordField value={password} onChange={handlePasswordChange} autoComplete="current-password" />
        {passwordStrength && (
          <div className={`password-strength strength-${passwordStrength.level.toLowerCase()}`} aria-live="polite">
            <strong>Password strength: {passwordStrength.level}</strong>
            <span>{passwordStrength.message}</span>
          </div>
        )}

        {error && <div className="form-error" role="alert">{error}</div>}
        <button type="submit" className="button button-primary full-width" disabled={Boolean(busy)}>
          {busy === 'email' ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <GoogleSignIn busy={busy} setBusy={setBusy} />
      <p className="auth-switch">New to ScholarSecure? <Link to="/signup" className="auth-link">Create an account</Link></p>
    </AuthLayout>
  );
}
