import { FileText, Search, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import Topbar from '../components/Topbar';
import { fetchApplications, getCurrentUser } from '../api';

const scholarships = [
  { title: 'HEC Need-Based Scholarship', category: 'Need-based', deadline: '18 Oct 2026' },
  { title: 'Punjab Educational Endowment Fund', category: 'Merit + Need', deadline: '02 Nov 2026' },
  { title: 'Digital Skills Access Scholarship', category: 'Skills development', deadline: '10 Dec 2026' },
  { title: 'University Merit Support Grant', category: 'Merit', deadline: '15 Nov 2026' },
];

export default function StudentDashboard() {
  const user = getCurrentUser();
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [applications, setApplications] = useState([]);
  const application = applications[0];
  const [loading, setLoading] = useState(true);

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

  const filtered = scholarships.filter((item) =>
    `${item.title} ${item.category}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="dashboard-shell">
      <Topbar />
      <main className="dashboard-main container-wide">
        <section className="dashboard-intro">
          <div>
            <span className="eyebrow">Student dashboard</span>
            <h1>Welcome, {user?.name}</h1>
            <p>Search scholarships, track your own application and view limited personal information.</p>
          </div>
          <div className="secure-status"><ShieldCheck size={18} /> Student role active</div>
        </section>

        <section className="metric-grid">
          <article><span>My applications</span><strong>{applications.length}</strong><small>Only your records are shown</small></article>
          <article><span>Verification</span><strong>{application?.documentStatus || '—'}</strong><small>Document contents stay private</small></article>
          <article><span>Status</span><strong>{application?.status || '—'}</strong><small>Most recent application</small></article>
        </section>

        {message && <div className="form-error" role="alert">{message}</div>}
        {loading && <div className="notice-box">Loading data from server…</div>}

        <section className="dashboard-grid">
          <div className="main-column">
            <div className="section-heading"><span className="eyebrow">Function 1</span><h2>Search scholarships</h2></div>
            <div className="filters-card">
              <div className="search-box"><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search scholarships" /></div>
            </div>
            <div className="scholarship-list">
              {filtered.map((item) => (
                <article className="scholarship-card" key={item.title}>
                  <div className="scholarship-icon"><FileText size={20} /></div>
                  <div className="scholarship-content"><h3>{item.title}</h3><p>{item.category} · Deadline {item.deadline}</p></div>
                </article>
              ))}
            </div>
          </div>

          <aside className="side-column">
            <div className="tracker-card">
              <div className="section-heading"><span className="eyebrow">Functions 2 &amp; 3</span><h2>My application</h2></div>
              {application ? (
                <>
                  <div className="application-name">{application.scholarship}</div>
                  <div className="doc-row"><span>Status</span><strong>{application.status}</strong></div>
                  <div className="doc-row"><span>Documents</span><strong>{application.documentStatus}</strong></div>
                  <div className="doc-row"><span>Phone</span><strong>{application.phone}</strong></div>
                  <div className="doc-row"><span>CNIC</span><strong>{application.cnic}</strong></div>
                  <p className="privacy-caption">Sensitive values are masked on the student dashboard. Internal officer notes are not exposed.</p>
                </>
              ) : (
                <p className="privacy-caption">No application found. Submit one from the Apply page.</p>
              )}
            </div>

          </aside>
        </section>
      </main>
    </div>
  );
}
