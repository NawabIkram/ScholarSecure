import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import Brand from './Brand';

export default function AuthLayout({ signup = false, children }) {
  return (
    <div className={`login-layout${signup ? ' signup-layout' : ''}`}>
      <aside className="login-aside">
        <Link to="/" className="back-link"><ArrowLeft size={16} /> Back to home</Link>
        <div className="login-aside-content">
          <Brand />
          <h2>Apply for scholarships in one place.</h2>
          <p>Submit applications, share supporting documents and track decisions from your dashboard.</p>
        </div>
      </aside>
      <main className="login-main"><div className="login-card">{children}</div></main>
    </div>
  );
}
