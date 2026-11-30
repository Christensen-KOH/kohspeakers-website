import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="empty-card">
      <h1>Page not found</h1>
      <p>That page doesn’t exist.</p>
      <Link to="/" className="cta-button">
        Return to Home
      </Link>
    </section>
  );
}
