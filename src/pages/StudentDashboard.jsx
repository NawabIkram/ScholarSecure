import { FileText, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatScholarshipDeadline, isScholarshipOpen, SCHOLARSHIPS } from '../../server/scholarships.js';
import NoApplications from '../components/NoApplications';
import Topbar from '../components/Topbar';
import { getCurrentUser } from '../api';
import useApplications from '../useApplications';
import useScholarshipDate from '../useScholarshipDate';

export default function StudentDashboard() {
  const user = getCurrentUser();
  const [query, setQuery] = useState('');
  const { applications, status, retry } = useApplications();
  const date = useScholarshipDate();
  const application = applications[0];

  const filtered = SCHOLARSHIPS.filter((item) =>
    `${item.title} ${item.category}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="dashboard-shell">
      <Topbar />
      <main className="dashboard-main container-wide student-dashboard">
        <section className="dashboard-intro">
          <div>
            <span className="eyebrow">Student dashboard</span>
            <h1>Welcome, {user?.name}</h1>
            <p>Search scholarships and follow your applications.</p>
          </div>
        </section>

        {status === 'loaded' && (
          <section className="metric-grid" aria-label="Application overview">
            <article><span>My applications</span><strong>{applications.length}</strong></article>
            {application && <>
              <article><span>Verification</span><strong>{application.documentStatus}</strong><small>Most recent application</small></article>
              <article><span>Status</span><strong>{application.status}</strong><small>Most recent application</small></article>
            </>}
          </section>
        )}

        <section className="dashboard-grid">
          <div className="main-column">
            <div className="section-heading"><h2>Search scholarships</h2></div>
            <div className="filters-card">
              <div className="search-box"><Search size={18} aria-hidden="true" /><input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search scholarships" placeholder="Search scholarships" /></div>
            </div>
            <div className="scholarship-list">
              {filtered.map((item) => (
                <article className="scholarship-card" key={item.title}>
                  <div className="scholarship-icon"><FileText size={20} /></div>
                  <div className="scholarship-content"><h3>{item.title}</h3><p>{item.category} · Deadline <time dateTime={item.deadline}>{formatScholarshipDeadline(item.deadline)}</time></p></div>
                  {isScholarshipOpen(item, date) ? (
                    <span className="status-pill">Open</span>
                  ) : <span className="status-pill status-closed">Closed</span>}
                </article>
              ))}
              {!filtered.length && <p className="notice-box" role="status">No scholarships match your search.</p>}
            </div>
          </div>

          <aside className="side-column">
            <div className="tracker-card">
              <div className="section-heading"><h2>My application</h2></div>
              {status === 'loading' && <p className="notice-box" role="status">Loading applications…</p>}
              {status === 'error' && <div className="application-load-error">
                <div className="module-feedback error" role="alert">Couldn’t load applications.</div>
                <button type="button" className="button button-ghost" onClick={retry}>Try again</button>
              </div>}
              {status === 'loaded' && !application && <NoApplications />}
              {application && (
                <>
                  <div className="application-name">{application.scholarship}</div>
                  <div className="doc-row"><span>Reference</span><strong>{application.appId}</strong></div>
                  <div className="doc-row"><span>Status</span><strong>{application.status}</strong></div>
                  <div className="doc-row"><span>Documents</span><strong>{application.documentStatus}</strong></div>
                  <div className="doc-row"><span>Phone</span><strong>{application.phone}</strong></div>
                  <div className="doc-row"><span>CNIC</span><strong>{application.cnic}</strong></div>
                  <Link className="application-track-link" to="/applications">Track applications</Link>
                </>
              )}
            </div>

          </aside>
        </section>
      </main>
    </div>
  );
}
