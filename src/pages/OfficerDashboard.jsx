import { CheckCircle2, FileCheck2, Search, ShieldCheck, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import Topbar from '../components/Topbar';
import { documentURL, fetchApplications, getCurrentUser, reviewDocumentAPI, updateApplicationStatusAPI } from '../api';

export default function OfficerDashboard() {
  const user = getCurrentUser();
  const [applications, setApplications] = useState([]);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyApp, setBusyApp] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchApplications();
        setApplications(data);
      } catch (err) {
        setMessage(err.message || 'Failed to load applications.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = useMemo(() => applications.filter((item) =>
    `${item.appId} ${item.studentName} ${item.scholarship} ${item.status}`.toLowerCase().includes(query.toLowerCase())
  ), [applications, query]);

  async function review(appId, update, value) {
    setBusyApp(appId);
    setMessage('');
    try {
      const result = await update(appId, value);
      setMessage(result.message);
      setApplications((current) => current.map((item) => item.appId === appId ? result.application : item));
    } catch (error) {
      setMessage(error.message || 'Failed to update the application.');
    } finally {
      setBusyApp(null);
    }
  }

  return (
    <div className="dashboard-shell">
      <Topbar />
      <main className="dashboard-main container-wide">
        <section className="dashboard-intro">
          <div>
            <span className="eyebrow">Scholarship officer dashboard</span>
            <h1>Welcome, {user?.name}</h1>
            <p>Review applications, verify evidence and record decisions.</p>
          </div>
          <div className="secure-status"><ShieldCheck size={18} /> Officer role active</div>
        </section>

        <section className="metric-grid">
          <article><span>Applications</span><strong>{applications.length}</strong><small>From database</small></article>
          <article><span>Awaiting decision</span><strong>{applications.filter((a) => !['Approved', 'Rejected'].includes(a.status)).length}</strong><small>Needs review</small></article>
          <article><span>Completed decisions</span><strong>{applications.filter((a) => ['Approved', 'Rejected'].includes(a.status)).length}</strong><small>Saved in database</small></article>
        </section>

        <section>
          <div className="section-heading row-heading">
            <div><span className="eyebrow">Officer functions</span><h2>Applications</h2></div>
          </div>
          <div className="filters-card">
            <div className="search-box"><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search student, scholarship or status" /></div>
          </div>

          {loading && <div className="notice-box">Loading applications from server…</div>}
          {message && <div className="notice-box" role="status">{message}</div>}

          {!loading && !filtered.length && <p>No matching applications.</p>}
          <div className="scholarship-list">
            {filtered.map((item) => (
              <article className="scholarship-card" key={item.appId}>
                <div className="scholarship-icon"><FileCheck2 size={21} /></div>
                <div className="scholarship-content">
                  <div className="scholarship-title-row">
                    <div><h3>{item.studentName}</h3><span>{item.appId} · {item.scholarship}</span></div>
                    <span className="status-pill">{item.status}</span>
                  </div>
                  <p>{item.documentStatus} · Created {new Date(item.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                  <div className="meta-row">
                    <span>Phone: {item.phone}</span>
                    <span>CNIC: {item.cnic}</span>
                  </div>
                  <p>{item.studyLevel} · CGPA {item.cgpa}</p>
                  <p>{item.statement}</p>
                  {item.documentName && <div className="modal-details">
                    <a href={documentURL(item.appId)}>Download {item.documentName}</a>
                    <button className="button" disabled={busyApp !== null} onClick={() => review(item.appId, reviewDocumentAPI, 'Verified')}>Verify document</button>
                    <button className="button" disabled={busyApp !== null} onClick={() => review(item.appId, reviewDocumentAPI, 'Document rejected')}>Reject document</button>
                  </div>}
                  <div className="notice-box"><strong>Internal note:</strong> {item.internalNote}</div>
                  <div className="modal-details">
                    <button className="button button-primary" disabled={busyApp !== null} onClick={() => review(item.appId, updateApplicationStatusAPI, 'Approved')}><CheckCircle2 size={16} /> Approve</button>
                    <button className="button" disabled={busyApp !== null} onClick={() => review(item.appId, updateApplicationStatusAPI, 'Rejected')}><XCircle size={16} /> Reject</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
