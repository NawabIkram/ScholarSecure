import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import Brand from './Brand';

export default function AuthLayout({ signup = false, children }) {
  return (
    <div className={`login-layout${signup ? ' signup-layout' : ''}`}>
      <aside className="login-aside">
        <Link to="/" className="back-link"><ArrowLeft size={16} /> Back to home</Link>
        <div className="login-aside-content">
          <Brand />
          {signup ? (
            <>
              <h2>Apply for scholarships in one place.</h2>
              <p>Submit applications, share supporting documents and track decisions from your student dashboard.</p>
            </>
          ) : (
            <>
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
            </>
          )}
        </div>
      </aside>
      <main className="login-main"><div className="login-card">{children}</div></main>
    </div>
  );
}
