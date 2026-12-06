import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import StudentDashboard from './pages/StudentDashboard';
import OfficerDashboard from './pages/OfficerDashboard';
import SubmitApplication from './pages/SubmitApplication';
import TrackApplications from './pages/TrackApplications';
import Assessment from './pages/Assessment';
import { clearLegacyStorage, fetchCurrentUser, getCurrentUser } from './api';
import './activity3.css';

function ProtectedRoute({ role, children }) {
  const user = getCurrentUser();
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'officer' ? '/officer' : '/dashboard'} replace />;
  }
  return children;
}

export default function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    clearLegacyStorage();
    fetchCurrentUser().catch(() => null).finally(() => setReady(true));
  }, []);

  if (!ready) return <main className="container-wide"><p role="status">Checking your session…</p></main>;

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/assessment" element={<Assessment />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/dashboard" element={<ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>} />
      <Route path="/apply" element={<ProtectedRoute role="student"><SubmitApplication /></ProtectedRoute>} />
      <Route path="/applications" element={<ProtectedRoute role="student"><TrackApplications /></ProtectedRoute>} />
      <Route path="/officer" element={<ProtectedRoute role="officer"><OfficerDashboard /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
