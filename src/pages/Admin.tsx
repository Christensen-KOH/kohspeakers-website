import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import Icon, { type IconName } from '../components/Icon';
import Logo from '../components/Logo';
import PublishForm from '../components/PublishForm';
import { MATERIALS_BUCKET, supabase, supabaseConfigured } from '../lib/supabase';
import { deleteBundleFolder } from '../lib/bundleUploader';
import {
  RESOURCE_TYPE_LABELS,
  itemUrl,
  playerRoute,
  type Booking,
  type BookingStatus,
  type ContentItem,
  type Section,
} from '../lib/types';

/* ─────────────────────────── Sign in ─────────────────────────── */

function SignIn() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get('email') ?? ''),
      password: String(f.get('password') ?? ''),
    });
    setBusy(false);
    if (error) setError(error.message);
  }

  return (
    <div className="container auth-wrap">
      <div className="card auth-card">
        <Logo />
        <h1>Teacher Studio</h1>
        <p>Sign in to publish games &amp; resources and manage lesson bookings.</p>
        <form className="form" onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="admin-email">Email</label>
            <input id="admin-email" name="email" type="email" autoComplete="username" required />
          </div>
          <div className="field">
            <label htmlFor="admin-password">Password</label>
            <input id="admin-password" name="password" type="password" autoComplete="current-password" required />
          </div>
          {error && <p className="alert alert-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <Link to="/" className="hint center">← Back to the website</Link>
        </form>
      </div>
    </div>
  );
}

/* ─────────────────────────── Library ─────────────────────────── */

function ContentTable({
  items,
  setItems,
  onError,
}: {
  items: ContentItem[];
  setItems: React.Dispatch<React.SetStateAction<ContentItem[]>>;
  onError: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<'all' | Section>('all');

  async function togglePublished(item: ContentItem) {
    const { error } = await supabase.from('content_items').update({ published: !item.published }).eq('id', item.id);
    if (error) onError(error.message);
    else setItems((all) => all.map((i) => (i.id === item.id ? { ...i, published: !i.published } : i)));
  }

  async function remove(item: ContentItem) {
    if (!window.confirm(`Delete "${item.title}" permanently? This also deletes its uploaded files.`)) return;
    try {
      if (item.bundle_prefix) await deleteBundleFolder(item.bundle_prefix);
    } catch (err) {
      onError(`Could not delete the project files: ${err instanceof Error ? err.message : 'unknown error'}`);
      return;
    }
    const paths = [item.file_path, item.cover_path].filter((p): p is string => Boolean(p));
    if (paths.length) await supabase.storage.from(MATERIALS_BUCKET).remove(paths);
    const { error } = await supabase.from('content_items').delete().eq('id', item.id);
    if (error) onError(error.message);
    else setItems((all) => all.filter((i) => i.id !== item.id));
  }

  const shown = filter === 'all' ? items : items.filter((i) => i.section === filter);

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div className="panel-head">
        <h2>Library ({items.length})</h2>
        <div className="tabs" role="tablist" aria-label="Filter by tab">
          {(['all', 'games', 'resources'] as const).map((f) => (
            <button key={f} type="button" role="tab" aria-selected={filter === f} className={`tab${filter === f ? ' active' : ''}`} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'games' ? 'Games' : 'Resources'}
            </button>
          ))}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="empty-row">Nothing here yet — publish your first item.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Tab</th>
                <th>Type</th>
                <th>Level</th>
                <th>Status</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((item) => (
                <tr key={item.id}>
                  <td className="title-cell">
                    <a href={playerRoute(item) ?? itemUrl(item)} target="_blank" rel="noreferrer">{item.title}</a>
                    {item.repo_url && (
                      <a href={item.repo_url} target="_blank" rel="noreferrer" className="repo-inline" aria-label="GitHub source">
                        <Icon name="github" />
                      </a>
                    )}
                  </td>
                  <td className="capitalize">{item.section}</td>
                  <td>{RESOURCE_TYPE_LABELS[item.resource_type]}</td>
                  <td>{item.level}</td>
                  <td>
                    <span className={`badge ${item.published ? 'badge-success' : 'badge-hidden'}`}>
                      {item.published ? 'Published' : 'Hidden'}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => togglePublished(item)}>
                        <Icon name={item.published ? 'eyeOff' : 'eye'} /> {item.published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(item)} aria-label={`Delete ${item.title}`}>
                        <Icon name="trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── Bookings ─────────────────────────── */

const STATUSES: BookingStatus[] = ['new', 'contacted', 'scheduled'];

function BookingsTable({
  bookings,
  setBookings,
  onRefresh,
  onError,
}: {
  bookings: Booking[];
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>;
  onRefresh: () => void;
  onError: (msg: string) => void;
}) {
  async function setStatus(b: Booking, status: BookingStatus) {
    const { error } = await supabase.from('bookings').update({ status }).eq('id', b.id);
    if (error) onError(error.message);
    else setBookings((all) => all.map((x) => (x.id === b.id ? { ...x, status } : x)));
  }

  async function remove(b: Booking) {
    if (!window.confirm(`Delete the booking request from ${b.name}? This cannot be undone.`)) return;
    const { error } = await supabase.from('bookings').delete().eq('id', b.id);
    if (error) onError(error.message);
    else setBookings((all) => all.filter((x) => x.id !== b.id));
  }

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div className="panel-head">
        <h2>Lesson Bookings ({bookings.length})</h2>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh}>
          <Icon name="refresh" /> Refresh
        </button>
      </div>
      {bookings.length === 0 ? (
        <p className="empty-row">No lesson requests yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Received</th>
                <th>Student</th>
                <th>Mentor</th>
                <th>Requested time</th>
                <th>Level</th>
                <th>Goal</th>
                <th>Status</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td>{new Date(b.created_at).toLocaleDateString()}</td>
                  <td>
                    <strong>{b.name}</strong>
                    <br />
                    <a href={`mailto:${b.email}`}>{b.email}</a>
                  </td>
                  <td>{b.tutor}</td>
                  <td>{b.lesson_time ? new Date(b.lesson_time).toLocaleString() : '—'}</td>
                  <td className="capitalize">{b.level ?? '—'}</td>
                  <td className="goal-cell">{b.goal}</td>
                  <td>
                    <select
                      aria-label={`Status for ${b.name}`}
                      className={`status-select badge-${b.status}`}
                      value={b.status}
                      onChange={(e) => setStatus(b, e.target.value as BookingStatus)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(b)} aria-label={`Delete booking from ${b.name}`}>
                        <Icon name="trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── Studio (signed in) ─────────────────────────── */

function Studio() {
  const [tab, setTab] = useState<'publish' | 'bookings'>('publish');
  const [items, setItems] = useState<ContentItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    const { data, error } = await supabase.from('content_items').select('*').order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setItems((data ?? []) as ContentItem[]);
  }, []);

  const loadBookings = useCallback(async () => {
    const { data, error } = await supabase.from('bookings').select('*').order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setBookings((data ?? []) as Booking[]);
  }, []);

  useEffect(() => {
    loadItems();
    loadBookings();
  }, [loadItems, loadBookings]);

  const stats: { icon: IconName; tone: string; value: number; label: string }[] = [
    { icon: 'gamepad', tone: 't-html', value: items.filter((i) => i.section === 'games' && i.published).length, label: 'Published games' },
    { icon: 'book', tone: 't-link', value: items.filter((i) => i.section === 'resources' && i.published).length, label: 'Published resources' },
    { icon: 'inbox', tone: 't-video', value: bookings.filter((b) => b.status === 'new').length, label: 'New bookings' },
  ];

  return (
    <>
      <div className="stat-bar">
        {stats.map((s) => (
          <div key={s.label} className="card stat-tile">
            <span className={`type-icon ${s.tone}`}><Icon name={s.icon} /></span>
            <div>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="tabs" role="tablist" style={{ marginBottom: 24 }}>
        <button role="tab" aria-selected={tab === 'publish'} className={`tab${tab === 'publish' ? ' active' : ''}`} onClick={() => setTab('publish')}>
          <Icon name="upload" /> Publish Content
        </button>
        <button role="tab" aria-selected={tab === 'bookings'} className={`tab${tab === 'bookings' ? ' active' : ''}`} onClick={() => setTab('bookings')}>
          <Icon name="calendar" /> Lesson Bookings
        </button>
      </div>

      {error && (
        <p className="alert alert-error" role="alert" style={{ marginBottom: 20 }}>
          {error}
        </p>
      )}

      {tab === 'publish' ? (
        <div className="admin-layout">
          <PublishForm onPublished={loadItems} />
          <ContentTable items={items} setItems={setItems} onError={setError} />
        </div>
      ) : (
        <BookingsTable bookings={bookings} setBookings={setBookings} onRefresh={loadBookings} onError={setError} />
      )}
    </>
  );
}

/* ─────────────────────────── Page ─────────────────────────── */

export default function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setIsAdmin(null);
      return;
    }
    supabase
      .from('admins')
      .select('user_id')
      .eq('user_id', session.user.id)
      .maybeSingle()
      .then(({ data }) => setIsAdmin(Boolean(data)));
  }, [session]);

  if (!supabaseConfigured) {
    return (
      <div className="container section">
        <div className="empty"><h3>Supabase is not configured for this build.</h3></div>
      </div>
    );
  }
  if (!ready) {
    return (
      <div className="container auth-wrap">
        <span className="spinner" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--primary)' }} />
      </div>
    );
  }
  if (!session) return <SignIn />;

  return (
    <div className="container" style={{ paddingBottom: 40 }}>
      <div className="admin-top">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> Teacher Studio</span>
          <h1 style={{ marginTop: 10 }}>Welcome back</h1>
        </div>
        <div className="admin-user">
          <span>{session.user.email}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => supabase.auth.signOut()}>
            <Icon name="logout" /> Sign out
          </button>
        </div>
      </div>

      {isAdmin === false ? (
        <div className="empty">
          <span className="empty-icon"><Icon name="lock" /></span>
          <h3>No studio access</h3>
          <p>This account is signed in but is not listed as a KOH Speakers admin.</p>
        </div>
      ) : isAdmin === null ? (
        <div className="stat-bar">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card stat-tile"><div className="skeleton sk-line h20" style={{ width: '100%' }} /></div>
          ))}
        </div>
      ) : (
        <Studio />
      )}
    </div>
  );
}
