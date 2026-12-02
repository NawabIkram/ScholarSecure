import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Brand from '../components/Brand';
import { loginAPI } from '../api';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordStrength, setPasswordStrength] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('session_expired') === '1') {
      setError('Your session has expired or was invalidated. Please sign in again.');
    }
  }, [location.search]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > 200 ||
        !password || new TextEncoder().encode(password).length > 72) {
      setError('Enter a valid email and password.');
      return;
    }
    setLoading(true);

    try {
      const user = await loginAPI(address, password);
      navigate(user.role === 'officer' ? '/officer' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  }

  function handlePasswordChange(event) {
    const value = event.target.value;
    setPassword(value);
    setPasswordStrength(value ? window.checkPasswordStrength?.(value) || null : null);
  }

  return (
    <div className="login-layout">
      <aside className="login-aside">
        <Link to="/" className="back-link"><ArrowLeft size={16} /> Back to home</Link>
        <div className="login-aside-content">
          <Brand />
          <span className="eyebrow light">Role-based access</span>
          <h1>One portal, different responsibilities.</h1>
          <p>Students manage their own scholarship activity while officers review applications and record decisions.</p>
          <div className="privacy-note">
            <ShieldCheck size={20} />
            <div>
              <strong>Secure backend authentication</strong>
              <span>Passwords are hashed with bcrypt. Sessions use signed JWTs verified on every request.</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="login-main">
        <div className="login-card">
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

            <label htmlFor="password">Password</label>
            <div className="input-wrap">
              <LockKeyhole size={18} />
              <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={handlePasswordChange} autoComplete="current-password" />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {passwordStrength && (
              <div className={`password-strength strength-${passwordStrength.level.toLowerCase()}`} aria-live="polite">
                <strong>Password strength: {passwordStrength.level}</strong>
                <span>{passwordStrength.message}</span>
              </div>
            )}

            {error && <div className="form-error" role="alert">{error}</div>}
            <button type="submit" className="button button-primary full-width" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

        </div>
      </main>
    </div>
  );
}
