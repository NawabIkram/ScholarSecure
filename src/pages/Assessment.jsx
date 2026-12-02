import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

const weights = [2, 3, 2, 1];
const factors = ['Accessibility', 'Data sensitivity', 'Past incidents', 'Complexity'];
const components = [
  ['Sign-in and sessions', [5, 5, 1, 5], 'Public entry point for passwords, JWTs and revocable sessions.'],
  ['Supporting documents', [3, 5, 1, 5], 'Student uploads, access-controlled downloads and officer verification.'],
  ['Officer review queue', [1, 5, 1, 5], 'Officer access to personal data, documents and decisions.'],
  ['Scholarship submission', [3, 3, 1, 3], 'Signed-in students submit academic details and statements.'],
  ['Application tracking', [3, 3, 1, 3], 'Students view their own records, application status and masked contact information.'],
  ['MongoDB persistence', [1, 5, 1, 3], 'Private service stores passwords as hashes, sessions, documents and applications.'],
  ['Public landing page', [5, 1, 1, 1], 'Public information and navigation.'],
].map(([name, ratings, detail]) => ({
  name, ratings, detail,
  score: ratings.reduce((total, rating, index) => total + rating * weights[index], 0),
})).sort((left, right) => right.score - left.score);

export default function Assessment() {
  return (
    <div className="dashboard-shell">
      <main className="dashboard-main container-wide module-page">
        <Link to="/" className="button"><ArrowLeft size={16} /> Home</Link>
        <section className="dashboard-intro">
          <div>
            <h1>Security exposure assessment</h1>
            <p>Weighted Security Exposure Score (WSES) for ScholarSecure’s final components.</p>
          </div>
        </section>
        <section className="module-card assessment-panel">
          <p>Ratings use low (1), medium (3) and high (5). Multiply each rating by its weight and add the results. Possible totals range from 8 to 40.</p>
          <p>Past incidents are rated low across the project because the available records document development findings rather than operational incidents.</p>
          <div className="assessment-scroll">
            <table className="assessment-table">
              <caption>Component rankings and weighted calculations</caption>
              <thead><tr><th scope="col">Rank</th><th scope="col">Component</th>
                {factors.map((factor, index) => <th scope="col" key={factor}>{factor} ×{weights[index]}</th>)}
                <th scope="col">Score</th>
              </tr></thead>
              <tbody>
                {components.map(({ name, ratings, detail, score }) => (
                  <tr key={name}>
                    <td>{components.findIndex((component) => component.score === score) + 1}</td>
                    <th scope="row">{name}<small>{detail}</small></th>
                    {ratings.map((rating, index) => <td key={factors[index]}>{rating} × {weights[index]}</td>)}
                    <td><strong>{score}</strong> / 40</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
