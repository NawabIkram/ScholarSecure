import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { googleConfigAPI, googleLoginAPI } from '../api';

let library;

function loadGoogle() {
  if (library) return library;
  library = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    const timeout = window.setTimeout(fail, 10000);

    function fail() {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error('Google sign-in could not load.'));
    }

    script.onload = () => {
      const identity = window.google?.accounts?.id;
      if (!identity) return fail();
      window.clearTimeout(timeout);
      resolve(identity);
    };
    script.onerror = fail;
    document.head.appendChild(script);
  }).catch((error) => {
    library = undefined;
    throw error;
  });
  return library;
}

export default function GoogleSignIn({ signup = false, busy, setBusy }) {
  const navigate = useNavigate();
  const container = useRef(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const target = container.current;

    async function submit({ credential }) {
      if (signal.aborted || target.closest('[inert]')) return;
      setBusy('google');
      setError('');
      try {
        const user = await googleLoginAPI(credential);
        if (!signal.aborted) navigate(user.role === 'officer' ? '/officer' : '/dashboard', { replace: true });
      } catch (error) {
        if (signal.aborted) return;
        setError(error.status ? error.message : 'Google sign-in failed. Try again.');
        if (error.status === 401 || error.status === 409) setAttempt((value) => value + 1);
      } finally {
        if (!signal.aborted) setBusy(null);
      }
    }

    async function render() {
      try {
        const { clientId, nonce } = await googleConfigAPI(signal);
        if (signal.aborted) return;
        if (!clientId) {
          setStatus('unavailable');
          return;
        }

        const google = await loadGoogle();
        if (signal.aborted) return;
        google.initialize({ client_id: clientId, nonce, callback: submit });
        google.renderButton(target, { theme: 'outline', size: 'large', width: 240, text: signup ? 'signup_with' : 'signin_with' });
        setStatus('ready');
      } catch {
        if (!signal.aborted) setStatus('failed');
      }
    }

    render();
    return () => {
      controller.abort();
      target.replaceChildren();
    };
  }, [attempt, navigate, setBusy, signup]);

  return (
    <div className="google-sign-in">
      <div className="auth-divider">or</div>
      <div ref={container} inert={busy ? '' : undefined} />
      {status === 'loading' && <p role="status">Loading Google sign-in…</p>}
      {status === 'unavailable' && <p>Google sign-in is currently unavailable.</p>}
      {status === 'failed' && (
        <button type="button" className="auth-link" onClick={() => {
          setStatus('loading');
          setAttempt((value) => value + 1);
        }}>Retry loading Google sign-in</button>
      )}
      {busy === 'google' && <p role="status">Signing in with Google…</p>}
      {error && <div className="form-error" role="alert">{error}</div>}
    </div>
  );
}
