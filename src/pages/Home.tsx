import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import IdiomCarousel from '../components/IdiomCarousel';
import ContentCard from '../components/ContentCard';
import { useContent } from '../lib/useContent';

const VIDEOS = [
  { src: 'https://www.youtube.com/embed/FuMQ99uvtaU?si=-ykPGMVnF5bcKps3', title: 'Fun with kids' },
  { src: 'https://www.youtube.com/embed/_0LOPoMbqOY?si=V6Ld_ycLBL-E5lPd', title: 'Supercalifragilisticexpialidocious' },
  { src: 'https://www.youtube.com/embed/P7VSqaM1Hhk', title: 'Quick phrase before getting the ball rolling' },
];

function Newsletter() {
  const [subscribed, setSubscribed] = useState<string | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get('news-name') ?? '');
    const email = String(form.get('news-email') ?? '');
    try {
      const list = JSON.parse(localStorage.getItem('newsletterList') ?? '[]') as unknown[];
      list.push({ name, email, date: new Date().toLocaleDateString() });
      localStorage.setItem('newsletterList', JSON.stringify(list));
    } catch {
      /* storage unavailable — still confirm */
    }
    setSubscribed(name);
  }

  return (
    <section className="newsletter">
      <h2>Stay Connected</h2>
      <p>Subscribe to our newsletter to get our latest news and discounts.</p>
      {subscribed !== null ? (
        <p className="confirmation">Thanks for subscribing, {subscribed}! We've saved your info.</p>
      ) : (
        <form onSubmit={onSubmit}>
          <div className="form-row">
            <label htmlFor="news-name">Name</label>
            <input type="text" id="news-name" name="news-name" placeholder="Your Name" required />
          </div>
          <div className="form-row">
            <label htmlFor="news-email">Email</label>
            <input type="email" id="news-email" name="news-email" placeholder="Your Email" required />
          </div>
          <button type="submit">Subscribe</button>
        </form>
      )}
    </section>
  );
}

function LatestShowcase() {
  const { items, loading } = useContent({ limit: 6 });
  return (
    <section className="latest">
      <h2 className="center">Latest Games &amp; Resources</h2>
      {loading ? (
        <p className="center muted">Loading…</p>
      ) : items.length === 0 ? (
        <div className="empty-card">
          <p>New games and teaching resources are on the way. Check back soon!</p>
        </div>
      ) : (
        <div className="content-grid">
          {items.map((item) => (
            <ContentCard key={item.id} item={item} />
          ))}
        </div>
      )}
      <div className="center latest-links">
        <Link to="/games" className="cta-button">Games Arcade</Link>
        <Link to="/resources" className="cta-button cta-secondary">Teaching Resources</Link>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <div className="hero">
        <img src="/images/profile.webp" alt="Christensen KOH, founder of KOH Speakers" />
        <div className="hero-msg">
          <h1 className="hero-title">KOH Speakers</h1>
          <p className="hero-sub">Speak English more confidently and naturally.</p>
          <Link to="/book" className="cta-button">Book Now</Link>
        </div>
      </div>

      <LatestShowcase />

      <Newsletter />

      <section className="features">
        <h1 className="preview">A preview of KOH Speakers</h1>

        <h2 className="idioms">Some idioms</h2>
        <IdiomCarousel />

        <h2 className="fun-en">Fun with English!</h2>
        <div className="features-grid">
          {VIDEOS.map((v) => (
            <div className="feature-item" key={v.src}>
              <div className="video-wrapper">
                <iframe
                  src={v.src}
                  title={v.title}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
