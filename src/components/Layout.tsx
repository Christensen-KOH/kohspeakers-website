import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import Logo from './Logo';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/games', label: 'Games' },
  { to: '/resources', label: 'Resources' },
  { to: '/about', label: 'About' },
  { to: '/book', label: 'Book a Lesson' },
  { to: '/contact', label: 'Contact' },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      <header className="site-header">
        <Link to="/" aria-label="KOH Speakers home">
          <Logo />
        </Link>
        <button id="menu" aria-label="Main Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? '✖' : '☰'}
        </button>
        <nav className={`nav${open ? ' show' : ''}`}>
          <ol>
            {LINKS.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.to === '/'}>
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ol>
        </nav>
      </header>

      <main>
        <Outlet />
      </main>

      <footer>
        <p>&copy; &#9827; {new Date().getFullYear()} &#9827; KOH Speakers · Christensen KOH | Ivory Coast</p>
        <p className="footer-links">
          <Link to="/book">Book a Lesson</Link> · <Link to="/contact">Contact</Link> · <Link to="/admin">Teacher Studio</Link>
        </p>
        <nav className="socialmedia" aria-label="Social media">
          <a target="_blank" rel="noreferrer" href="https://www.facebook.com/share/1C8kSKyYR3/">
            <img src="/images/facebook-square.svg" loading="lazy" alt="Contact us on Facebook" />
          </a>
          <a target="_blank" rel="noreferrer" href="https://youtube.com/@speakupwithchris?si=g4VvS9MkQFQYVb50">
            <img src="/images/youtube.svg" loading="lazy" alt="Visit our YouTube channel" />
          </a>
          <a target="_blank" rel="noreferrer" href="https://WA.me/79528366025">
            <img src="/images/whatsapp.svg" loading="lazy" alt="Contact us on WhatsApp" />
          </a>
          <a target="_blank" rel="noreferrer" href="https://www.instagram.com/chris2dios?igsh=YTR2MGM5dmRsa3p5">
            <img src="/images/instagram.svg" loading="lazy" alt="Contact us on Instagram" />
          </a>
        </nav>
      </footer>
    </>
  );
}
