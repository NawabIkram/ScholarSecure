import { Link } from 'react-router-dom';

export default function NoApplications() {
  return (
    <div className="no-applications">
      <p>You haven’t submitted an application yet</p>
      <Link className="button button-primary" to="/apply">Start an application</Link>
    </div>
  );
}
