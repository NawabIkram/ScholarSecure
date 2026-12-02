import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import Brand from './Brand';
import { logoutAPI, getCurrentUser } from '../api';

export default function Topbar() {
  const navigate = useNavigate();
  const user = getCurrentUser();

  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  async function logout() {
    setSigningOut(true);
    setLogoutError('');
    try {
      await logoutAPI();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError('Sign-out failed. Try again.');
      setSigningOut(false);
    }
  }

  const initials = user?.name?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'SS';
  const links = user?.role === 'student'
    ? [
        { to: '/dashboard', label: 'Dashboard' },
        { to: '/apply', label: 'Apply' },
        { to: '/applications', label: 'Track' }
      ]
    : [{ to: '/officer', label: 'Review queue' }];

  return (
    <header className="dashboard-topbar">
      <div className="topbar-left">
        <Brand compact />
        <nav className="dashboard-nav" aria-label="Dashboard navigation">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => isActive ? 'dashboard-nav-link active' : 'dashboard-nav-link'}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="topbar-actions">
        <div className="user-chip">
          <span className="avatar">{initials}</span>
          <div>
            <strong>{user?.name || 'ScholarSecure User'}</strong>
            <span>{user?.roleLabel || 'Signed in'}</span>
          </div>
        </div>
        {logoutError && <span role="alert">{logoutError}</span>}
        <button className="icon-button" disabled={signingOut} onClick={logout} aria-label="Log out" title="Log out">
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
