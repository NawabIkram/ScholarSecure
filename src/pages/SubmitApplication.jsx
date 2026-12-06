import { CheckCircle2, FilePlus2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { isScholarshipOpen, SCHOLARSHIPS, SCHOLARSHIP_CLOSED_MESSAGE } from '../../server/scholarships.js';
import Topbar from '../components/Topbar';
import { createApplicationAPI } from '../api';
import useScholarshipDate from '../useScholarshipDate';

const initialForm = { scholarship: '', studyLevel: '', cgpa: '', statement: '' };

function readDocument(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, base64: reader.result.split(',')[1] });
    reader.onerror = () => reject(new Error('Could not read the selected document.'));
    reader.readAsDataURL(file);
  });
}

export default function SubmitApplication() {
  const [form, setForm] = useState(initialForm);
  const [feedback, setFeedback] = useState(null);
  const [submitted, setSubmitted] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [closedByServer, setClosedByServer] = useState([]);
  const fileInput = useRef(null);
  const date = useScholarshipDate();
  const selectedScholarship = SCHOLARSHIPS.find(({ title }) => title === form.scholarship);
  const closed = (scholarship, day) => !isScholarshipOpen(scholarship, day) || closedByServer.includes(scholarship.title);
  const selectionClosed = selectedScholarship && closed(selectedScholarship, date);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFeedback(null);
    setSubmitted(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    setFeedback(null);
    if (selectedScholarship && closed(selectedScholarship)) {
      setFeedback({ ok: false, message: SCHOLARSHIP_CLOSED_MESSAGE });
      return;
    }
    const statement = form.statement.trim();
    if (!form.scholarship || !form.studyLevel ||
        !/^(?:[0-3](?:\.\d{1,2})?|4(?:\.0{1,2})?)$/.test(form.cgpa) || statement.length < 20 || statement.length > 500) {
      setFeedback({ ok: false, message: 'Choose a scholarship and study level, enter a CGPA from 0 to 4, and write a 20–500 character statement.' });
      return;
    }
    if (fileError) {
      setFeedback({ ok: false, message: 'Choose a valid document or continue without one.' });
      return;
    }
    setLoading(true);

    try {
      const document = selectedFile ? await readDocument(selectedFile) : undefined;
      const result = await createApplicationAPI({ ...form, statement, document });
      setFeedback({ ok: true, message: result.message });
      setSubmitted(result.application);
      setForm(initialForm);
      setSelectedFile(null);
      fileInput.current.value = '';
    } catch (err) {
      if (err.code === 'SCHOLARSHIP_CLOSED') {
        setClosedByServer((current) => [...current, form.scholarship]);
      } else {
        setFeedback({ ok: false, message: err.message || 'Submission failed.' });
      }
    } finally {
      setLoading(false);
    }
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    setFeedback(null);
    setSubmitted(null);
    setFileError('');
    setSelectedFile(null);
    if (!file) return;

    const allowedExtensions = ['pdf', 'doc', 'docx'];
    const extension = file.name.match(/\.([a-z]+)$/i)?.[1].toLowerCase();
    const maximumSize = 5 * 1024 * 1024;
    if (!allowedExtensions.includes(extension) || file.name.length > 120) {
      setFileError('Choose a PDF, DOC or DOCX with a name of up to 120 characters.');
      event.target.value = '';
      return;
    }
    if (!file.size || file.size > maximumSize) {
      setFileError('The supporting document must be nonempty and 5 MB or smaller.');
      event.target.value = '';
      return;
    }
    setSelectedFile(file);
  }

  return (
    <div className="dashboard-shell">
      <Topbar />
      <main className="dashboard-main container-wide module-page">
        <section className="dashboard-intro">
          <div>
            <span className="eyebrow">Scholarship application</span>
            <h1>Submit scholarship application</h1>
            <p>Complete the required fields and submit a new scholarship application for review.</p>
          </div>
        </section>

        <form className="module-layout" onSubmit={handleSubmit} noValidate>
          <section className="module-card application-form" aria-labelledby="application-details-heading">
            <div className="module-card-heading">
              <div className="module-icon"><FilePlus2 size={20} /></div>
              <h2 id="application-details-heading">Application details</h2>
            </div>

            <label htmlFor="scholarship">Scholarship *</label>
            <select id="scholarship" name="scholarship" value={form.scholarship} disabled={loading} onChange={updateField}>
              <option value="">Select a scholarship</option>
              {SCHOLARSHIPS.map((item) => (
                <option key={item.title} value={item.title} disabled={closed(item, date)}>
                  {item.title}{closed(item, date) ? ' (Closed)' : ''}
                </option>
              ))}
            </select>
            {SCHOLARSHIPS.every((item) => closed(item, date)) && <p className="field-help">No scholarships are currently open.</p>}

            <div className="form-two-column">
              <div>
                <label htmlFor="studyLevel">Study level *</label>
                <select id="studyLevel" name="studyLevel" value={form.studyLevel} disabled={loading} onChange={updateField}>
                  <option value="">Select level</option>
                  <option>Undergraduate</option>
                  <option>Graduate</option>
                  <option>Postgraduate</option>
                </select>
              </div>
              <div>
                <label htmlFor="cgpa">CGPA *</label>
                <input id="cgpa" name="cgpa" type="number" min="0" max="4" step="0.01" placeholder="e.g. 3.20" value={form.cgpa} aria-describedby="cgpa-help" disabled={loading} onChange={updateField} />
                <span className="field-help" id="cgpa-help">0.00–4.00, up to two decimal places</span>
              </div>
            </div>

            <label htmlFor="statement">Personal statement *</label>
            <textarea id="statement" name="statement" rows="6" maxLength="500" placeholder="Briefly explain why you are applying." value={form.statement} aria-describedby="statement-help" disabled={loading} onChange={updateField} />
            <div className="field-help"><span id="statement-help">Required · 20–500 characters</span><span>{form.statement.length}/500</span></div>

            <label htmlFor="supportingDocument">Supporting document (optional)</label>
            <div className="file-input-wrap">
              <Upload size={18} />
              <input id="supportingDocument" ref={fileInput} disabled={loading} type="file" accept=".pdf,.doc,.docx" aria-describedby="document-help" onChange={handleFileChange} />
            </div>
            <span className="field-help" id="document-help">PDF, DOC or DOCX · maximum 5 MB</span>
            {fileError && <div className="module-feedback error" role="alert">{fileError}{' '}
              <button type="button" onClick={() => { setFileError(''); setFeedback(null); }}>Continue without a document</button>
            </div>}
          </section>

          <aside className="module-card module-summary" aria-labelledby="application-summary-heading">
            <h2 id="application-summary-heading">{submitted ? 'Application created' : 'Review your application'}</h2>
            {submitted ? (
              <dl className="application-summary">
                <div><dt>Reference</dt><dd>{submitted.appId}</dd></div>
                <div><dt>Scholarship</dt><dd>{submitted.scholarship}</dd></div>
                <div><dt>Status</dt><dd>{submitted.status}</dd></div>
              </dl>
            ) : (
              <dl className="application-summary">
                <div><dt>Scholarship</dt><dd>{form.scholarship || 'Not selected'}</dd></div>
                <div><dt>Study level</dt><dd>{form.studyLevel || 'Not selected'}</dd></div>
                <div><dt>CGPA</dt><dd>{form.cgpa || 'Not entered'}</dd></div>
                <div className="application-summary-statement"><dt>Personal statement</dt><dd>{form.statement.trim() || 'Not entered'}</dd></div>
                <div><dt>Supporting document</dt><dd>{selectedFile?.name || 'No file selected'}</dd></div>
              </dl>
            )}
            {selectionClosed && <div className="module-feedback error" role="alert">{SCHOLARSHIP_CLOSED_MESSAGE}</div>}
            {feedback && !selectionClosed && <div className={feedback.ok ? 'module-feedback success' : 'module-feedback error'} role="alert">{feedback.ok && <CheckCircle2 size={17} />}{feedback.message}</div>}
            {submitted ? (
              <Link className="button button-primary full-width" to="/applications">Track application</Link>
            ) : (
              <button className="button button-primary full-width" type="submit" disabled={loading || selectionClosed}>
                {loading ? 'Submitting…' : 'Submit application'}
              </button>
            )}
          </aside>
        </form>
      </main>
    </div>
  );
}
