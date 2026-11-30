import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import Logo from './Logo';
import Icon from './Icon';
import { CONTACT, SOCIALS } from '../data/site';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/games', label: 'Games' },
  { to: '/resources', label: 'Resources' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand" aria-label="KOH Speakers home">
            <Logo />
          </Link>

          <ul className="nav-links">
            {LINKS.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.to === '/'}>
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="nav-actions">
            <Link to="/admin" className="icon-btn" aria-label="Teacher Studio" title="Teacher Studio">
              <Icon name="lock" />
            </Link>
            <Link to="/book" className="btn btn-primary">
              Book a Lesson
            </Link>
          </div>

          <button
            type="button"
            className="icon-btn nav-toggle"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-drawer"
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? 'x' : 'menu'} />
          </button>
        </div>
      </header>

      {open && <button className="drawer-backdrop" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <nav id="mobile-drawer" className={`drawer${open ? ' open' : ''}`} aria-hidden={!open}>
        <ul>
          {LINKS.map((l) => (
            <li key={l.to}>
              <NavLink to={l.to} end={l.to === '/'} tabIndex={open ? 0 : -1}>
                {l.label}
              </NavLink>
            </li>
          ))}
          <li>
            <NavLink to="/admin" tabIndex={open ? 0 : -1}>
              Teacher Studio
            </NavLink>
          </li>
        </ul>
        <div className="drawer-actions">
          <Link to="/book" className="btn btn-primary btn-block" tabIndex={open ? 0 : -1}>
            Book a Lesson
          </Link>
        </div>
      </nav>

      <main>
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <Logo light />
            <p className="footer-bio">
              Online and in-person English coaching for kids, teens and adults — with interactive games and custom
              materials. Based in Abidjan, teaching worldwide.
            </p>
            <div className="socials">
              {SOCIALS.map((s) => (
                <a key={s.name} className="social" href={s.href} target="_blank" rel="noreferrer" aria-label={s.name} title={s.name}>
                  <img src={s.icon} alt="" loading="lazy" />
                </a>
              ))}
            </div>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              <li><Link to="/games">Games Arcade</Link></li>
              <li><Link to="/resources">Teaching Resources</Link></li>
              <li><Link to="/about">About Us</Link></li>
            </ul>
          </div>
          <div>
            <h4>Lessons</h4>
            <ul>
              <li><Link to="/book">Book a Lesson</Link></li>
              <li><Link to="/book?tutor=Christensen">With Christensen</Link></li>
              <li><Link to="/book?tutor=Maria">With Maria</Link></li>
            </ul>
          </div>
          <div>
            <h4>Get in touch</h4>
            <ul>
              <li><a href={CONTACT.whatsapp} target="_blank" rel="noreferrer">WhatsApp {CONTACT.whatsappLabel}</a></li>
              <li><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
              <li><Link to="/contact">Contact page</Link></li>
              <li><Link to="/admin">Teacher Studio</Link></li>
            </ul>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} KOH Speakers · Christensen KOH</span>
          <span>Abidjan, Côte d’Ivoire · Online worldwide</span>
        </div>
      </footer>
    </>
  );
}
