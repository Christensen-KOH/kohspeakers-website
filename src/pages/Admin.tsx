import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { MATERIALS_BUCKET, supabase, supabaseConfigured } from '../lib/supabase';
import {
  LEVELS,
  RESOURCE_TYPE_LABELS,
  itemUrl,
  type Booking,
  type BookingStatus,
  type ContentItem,
  type ResourceType,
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
    <div className="admin-signin">
      <h1>Teacher Studio</h1>
      <p>Sign in to publish games and resources and manage lesson bookings.</p>
      <form className="styled-form" onSubmit={onSubmit}>
        <div className="form-row">
          <label htmlFor="admin-email">Email</label>
          <input id="admin-email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="form-row">
          <label htmlFor="admin-password">Password</label>
          <input id="admin-password" name="password" type="password" autoComplete="current-password" required />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign In'}</button>
      </form>
    </div>
  );
}

/* ─────────────────────────── Publish content ─────────────────────────── */

type SourceKind = 'html' | 'pdf' | 'audio' | 'video' | 'link';

const SOURCE_OPTIONS: { value: SourceKind; label: string; accept?: string }[] = [
  { value: 'html', label: 'HTML game / interactive file (.html)', accept: '.html,.htm,text/html' },
  { value: 'pdf', label: 'PDF document', accept: 'application/pdf,.pdf' },
  { value: 'audio', label: 'Audio file', accept: 'audio/*' },
  { value: 'video', label: 'Video file', accept: 'video/*' },
  { value: 'link', label: 'External URL (paste a link)' },
];

function safeName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9.\-_]+/g, '-').replace(/-+/g, '-');
}

async function uploadFile(file: File, folder: string) {
  const path = `${folder}/${Date.now()}-${safeName(file.name)}`;
  const { error } = await supabase.storage
    .from(MATERIALS_BUCKET)
    .upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from(MATERIALS_BUCKET).getPublicUrl(path);
  return { path, url: data.publicUrl };
}

function PublishTab() {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [kind, setKind] = useState<SourceKind>('html');
  const [section, setSection] = useState<Section>('games');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [filter, setFilter] = useState<'all' | Section>('all');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('content_items').select('*').order('created_at', { ascending: false });
    if (error) setMessage({ ok: false, text: error.message });
    else setItems((data ?? []) as ContentItem[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const file = f.get('file');
    const cover = f.get('cover');
    const externalUrl = String(f.get('external_url') ?? '').trim();

    setBusy(true);
    setMessage(null);
    try {
      let file_url: string | null = null;
      let file_path: string | null = null;
      if (kind === 'link') {
        if (!/^https?:\/\//i.test(externalUrl)) throw new Error('Please paste a full URL starting with https://');
      } else {
        if (!(file instanceof File) || file.size === 0) throw new Error('Please choose a file to upload.');
        const up = await uploadFile(file, section);
        file_url = up.url;
        file_path = up.path;
      }

      let cover_url: string | null = null;
      let cover_path: string | null = null;
      if (cover instanceof File && cover.size > 0) {
        const up = await uploadFile(cover, 'covers');
        cover_url = up.url;
        cover_path = up.path;
      }

      const { error } = await supabase.from('content_items').insert({
        section,
        title: String(f.get('title') ?? '').trim(),
        description: String(f.get('description') ?? '').trim() || null,
        level: String(f.get('level') ?? 'All Levels'),
        resource_type: kind as ResourceType,
        file_url,
        file_path,
        external_url: kind === 'link' ? externalUrl : null,
        cover_url,
        cover_path,
        published: f.get('published') === 'on',
      });
      if (error) throw error;

      form.reset();
      setKind('html');
      setSection('games');
      setMessage({ ok: true, text: 'Published! It now appears on the site.' });
      load();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'Upload failed.' });
    } finally {
      setBusy(false);
    }
  }

  async function togglePublished(item: ContentItem) {
    const { error } = await supabase.from('content_items').update({ published: !item.published }).eq('id', item.id);
    if (error) setMessage({ ok: false, text: error.message });
    else setItems((all) => all.map((i) => (i.id === item.id ? { ...i, published: !i.published } : i)));
  }

  async function remove(item: ContentItem) {
    if (!window.confirm(`Delete "${item.title}" permanently? This also deletes its uploaded files.`)) return;
    const paths = [item.file_path, item.cover_path].filter((p): p is string => Boolean(p));
    if (paths.length) await supabase.storage.from(MATERIALS_BUCKET).remove(paths);
    const { error } = await supabase.from('content_items').delete().eq('id', item.id);
    if (error) setMessage({ ok: false, text: error.message });
    else setItems((all) => all.filter((i) => i.id !== item.id));
  }

  const accept = SOURCE_OPTIONS.find((o) => o.value === kind)?.accept;
  const shown = filter === 'all' ? items : items.filter((i) => i.section === filter);

  return (
    <div className="admin-panel">
      <form className="styled-form admin-form" onSubmit={onSubmit}>
        <h2>Publish new content</h2>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="pub-section">Target Tab</label>
            <select id="pub-section" value={section} onChange={(e) => setSection(e.target.value as Section)}>
              <option value="games">Games</option>
              <option value="resources">Resources</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="pub-kind">Content Type</label>
            <select id="pub-kind" value={kind} onChange={(e) => setKind(e.target.value as SourceKind)}>
              {SOURCE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        {kind === 'link' ? (
          <div className="form-row">
            <label htmlFor="pub-url">External URL</label>
            <input id="pub-url" name="external_url" type="url" placeholder="https://…" required />
          </div>
        ) : (
          <div className="form-row">
            <label htmlFor="pub-file">File</label>
            <input id="pub-file" name="file" type="file" accept={accept} required key={kind} />
          </div>
        )}

        <div className="form-row">
          <label htmlFor="pub-title">Title</label>
          <input id="pub-title" name="title" type="text" required maxLength={120} />
        </div>
        <div className="form-row">
          <label htmlFor="pub-desc">Description</label>
          <textarea id="pub-desc" name="description" rows={3} maxLength={600} />
        </div>
        <div className="form-grid">
          <div className="form-group">
            <label htmlFor="pub-level">Level</label>
            <select id="pub-level" name="level" defaultValue="All Levels">
              {LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="pub-cover">Cover Image (optional)</label>
            <input id="pub-cover" name="cover" type="file" accept="image/*" />
          </div>
        </div>
        <label className="checkbox-label">
          <input type="checkbox" name="published" defaultChecked /> Publish immediately
        </label>
        {message && <p className={message.ok ? 'form-success' : 'form-error'} role="status">{message.text}</p>}
        <button type="submit" disabled={busy}>{busy ? 'Uploading…' : 'Publish'}</button>
      </form>

      <div className="admin-list">
        <div className="admin-list-head">
          <h2>Existing items ({items.length})</h2>
          <select aria-label="Filter by tab" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
            <option value="all">All tabs</option>
            <option value="games">Games</option>
            <option value="resources">Resources</option>
          </select>
        </div>
        {shown.length === 0 ? (
          <p className="muted">Nothing here yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Tab</th>
                  <th>Type</th>
                  <th>Level</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {shown.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <a href={itemUrl(item)} target="_blank" rel="noreferrer">{item.title}</a>
                    </td>
                    <td className="capitalize">{item.section}</td>
                    <td>{RESOURCE_TYPE_LABELS[item.resource_type]}</td>
                    <td>{item.level}</td>
                    <td>
                      <span className={`status-pill ${item.published ? 'status-scheduled' : 'status-draft'}`}>
                        {item.published ? 'Published' : 'Hidden'}
                      </span>
                    </td>
                    <td className="row-actions">
                      <button type="button" className="btn-small" onClick={() => togglePublished(item)}>
                        {item.published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button type="button" className="btn-small btn-danger" onClick={() => remove(item)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────── Bookings ─────────────────────────── */

const STATUSES: BookingStatus[] = ['new', 'contacted', 'scheduled'];

function BookingsTab() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('bookings').select('*').order('created_at', { ascending: false });
    if (error) setError(error.message);
    else setBookings((data ?? []) as Booking[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(b: Booking, status: BookingStatus) {
    const { error } = await supabase.from('bookings').update({ status }).eq('id', b.id);
    if (error) setError(error.message);
    else setBookings((all) => all.map((x) => (x.id === b.id ? { ...x, status } : x)));
  }

  async function remove(b: Booking) {
    if (!window.confirm(`Delete the booking request from ${b.name}? This cannot be undone.`)) return;
    const { error } = await supabase.from('bookings').delete().eq('id', b.id);
    if (error) setError(error.message);
    else setBookings((all) => all.filter((x) => x.id !== b.id));
  }

  return (
    <div className="admin-list">
      <div className="admin-list-head">
        <h2>Lesson Bookings ({bookings.length})</h2>
        <button type="button" className="btn-small" onClick={load}>Refresh</button>
      </div>
      {error && <p className="form-error">{error}</p>}
      {loading ? (
        <p className="muted">Loading…</p>
      ) : bookings.length === 0 ? (
        <p className="muted">No lesson requests yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Received</th>
                <th>Student</th>
                <th>Mentor</th>
                <th>Requested time</th>
                <th>Level</th>
                <th>Goal</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td>{new Date(b.created_at).toLocaleDateString()}</td>
                  <td>
                    {b.name}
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
                      className={`status-select status-${b.status}`}
                      value={b.status}
                      onChange={(e) => setStatus(b, e.target.value as BookingStatus)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button type="button" className="btn-small btn-danger" onClick={() => remove(b)}>Delete</button>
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

/* ─────────────────────────── Page ─────────────────────────── */

export default function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<'publish' | 'bookings'>('publish');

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
    return <div className="empty-card"><p>Supabase is not configured for this build.</p></div>;
  }
  if (!ready) return <p className="center muted">Loading…</p>;
  if (!session) return <SignIn />;

  return (
    <div className="admin">
      <div className="admin-head">
        <h1>Teacher Studio</h1>
        <div className="admin-user">
          <span className="muted">{session.user.email}</span>
          <button type="button" className="btn-small" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </div>

      {isAdmin === false ? (
        <div className="empty-card">
          <h2>No studio access</h2>
          <p>This account is signed in but is not listed as a KOH Speakers admin.</p>
        </div>
      ) : isAdmin === null ? (
        <p className="center muted">Checking access…</p>
      ) : (
        <>
          <div className="admin-tabs" role="tablist">
            <button role="tab" aria-selected={tab === 'publish'} className={tab === 'publish' ? 'active' : ''} onClick={() => setTab('publish')}>
              Publish Content
            </button>
            <button role="tab" aria-selected={tab === 'bookings'} className={tab === 'bookings' ? 'active' : ''} onClick={() => setTab('bookings')}>
              Lesson Bookings
            </button>
          </div>
          {tab === 'publish' ? <PublishTab /> : <BookingsTab />}
        </>
      )}
    </div>
  );
}
