import { ChevronDown, ChevronUp, FileSearch, Search } from 'lucide-react';
import { useState } from 'react';
import NoApplications from '../components/NoApplications';
import Topbar from '../components/Topbar';
import { documentURL } from '../api';
import useApplications from '../useApplications';

export default function TrackApplications() {
  const { applications, status: loadStatus, retry } = useApplications();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [expandedId, setExpandedId] = useState(null);
  const normalizedQuery = query.trim().toLowerCase();
  const filtersActive = Boolean(normalizedQuery) || status !== 'All';
  const filtered = applications.filter((item) =>
    (status === 'All' || item.status === status) &&
    `${item.appId} ${item.scholarship} ${item.status}`.toLowerCase().includes(normalizedQuery)
  );

  const statuses = ['All', ...new Set(applications.map((item) => item.status))];
  if (!statuses.includes(status)) statuses.push(status);

  return (
    <div className="dashboard-shell">
      <Topbar />
      <main className="dashboard-main container-wide module-page">
        <section className="dashboard-intro">
          <div>
            <span className="eyebrow">Track applications</span>
            <h1>Search and track applications</h1>
            <p>Find your applications by reference, scholarship or status and open a record for more details.</p>
          </div>
        </section>

        <section className="module-card tracking-panel">
          <div className="tracking-toolbar">
            <div className="module-search"><Search size={18} aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={60} aria-label="Search applications" placeholder="Search reference, scholarship or status" /></div>
            <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status">
              {statuses.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
          {filtersActive && <button type="button" className="button button-ghost clear-filters" onClick={() => {
            setQuery('');
            setStatus('All');
          }}>Clear filters</button>}
          {loadStatus === 'loading' && <p className="notice-box" role="status">Loading applications…</p>}
          {loadStatus === 'error' && <div className="application-load-error">
            <div className="module-feedback error" role="alert">Couldn’t load applications.</div>
            <button type="button" className="button button-ghost" onClick={retry}>Try again</button>
          </div>}
          {loadStatus === 'loaded' && applications.length === 0 && <NoApplications />}
          {loadStatus === 'loaded' && applications.length > 0 && filtered.length === 0 && (
            <div className="empty-state" role="status"><FileSearch size={24} /><strong>No applications match your filters</strong><span>Try a different search or status.</span></div>
          )}

          {filtered.length > 0 && <div className="result-count" role="status"><strong>{filtered.length}</strong> {filtersActive && 'matching '}application{filtered.length === 1 ? '' : 's'}</div>}
          <div className="tracking-list">
            {filtered.map((item) => {
              const expanded = expandedId === item.appId;
              return (
                <article className="tracking-item" key={item.appId}>
                  <div className="tracking-item-main">
                    <div className="module-icon"><FileSearch size={20} /></div>
                    <div className="tracking-copy">
                      <div className="tracking-title-row"><div><span>{item.appId}</span><h3>{item.scholarship}</h3></div><span className="status-pill">{item.status}</span></div>
                      <p>{item.documentStatus} · Created {new Date(item.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                    </div>
                    <button className="details-button" onClick={() => setExpandedId(expanded ? null : item.appId)} aria-expanded={expanded}>
                      {expanded ? 'Hide details' : 'View details'} {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  </div>
                  {expanded && (
                    <div className="tracking-details">
                      <div><span>Study level</span><strong>{item.studyLevel || 'Not recorded'}</strong></div>
                      <div><span>CGPA</span><strong>{item.cgpa || 'Not recorded'}</strong></div>
                      <div><span>Phone</span><strong>{item.phone}</strong></div>
                      <div><span>CNIC</span><strong>{item.cnic}</strong></div>
                      {item.documentName && <div className="detail-wide"><span>Supporting document</span><a href={documentURL(item.appId)}>{item.documentName}</a></div>}
                      <div className="detail-wide"><span>Student statement</span><strong>{item.statement || 'No statement recorded.'}</strong></div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
