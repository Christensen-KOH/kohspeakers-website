import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import staticGames from 'virtual:static-games';
import Icon from '../components/Icon';
import { Cover, TYPE_ICON } from '../components/ContentCard';
import { ActionButton, actionFor, type EntryAction } from '../components/Inspector';
import { EmptyState } from '../components/ui';
import { completeHomework, fetchHomeworkByCode, formatDue, isOverdue } from '../lib/homework';
import { RESOURCE_TYPE_LABELS, type ContentItem, type HomeworkView } from '../lib/types';

/** Where the student goes to do the activity; the ?hw= code lets the player bring them back here. */
function activityAction(hw: HomeworkView): EntryAction | null {
  if (hw.item) {
    const a = actionFor(hw.item as ContentItem);
    return a.to ? { ...a, to: `${a.to}?hw=${hw.code}` } : a;
  }
  if (hw.local_slug && staticGames.some((g) => g.slug === hw.local_slug)) {
    return { label: 'Start activity', icon: 'play', to: `/games/local-${hw.local_slug}?hw=${hw.code}` };
  }
  return null;
}

export default function Homework() {
  const { code = '' } = useParams();
  const [hw, setHw] = useState<HomeworkView | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    fetchHomeworkByCode(code)
      .then((data) => {
        if (cancelled) return;
        setHw(data);
        setState(data ? 'ready' : 'missing');
      })
      .catch(() => !cancelled && setState('error'));
    return () => {
      cancelled = true;
    };
  }, [code]);

  // Private link: keep it out of search engines.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    if (hw) document.title = `Homework: ${hw.item_title} | KOH Speakers`;
    else document.title = 'Homework | KOH Speakers';
  }, [hw]);

  async function markDone() {
    if (!hw) return;
    setSaving(true);
    setSaveError(null);
    try {
      await completeHomework(hw.code, note);
      setHw({ ...hw, status: 'completed', completed_at: new Date().toISOString() });
    } catch {
      setSaveError('Could not save. Please check your connection and try again.');
    }
    setSaving(false);
  }

  if (state === 'loading') {
    return (
      <section className="section-tight">
        <div className="container hw-wrap">
          <div className="card card-pad" aria-busy="true" aria-label="Loading homework">
            <div className="skeleton sk-line w40" />
            <div className="skeleton sk-line h20 w60" />
            <div className="skeleton sk-cover" style={{ marginTop: 18, borderRadius: 12 }} />
            <div className="skeleton sk-line" />
          </div>
        </div>
      </section>
    );
  }

  if (state !== 'ready' || !hw) {
    return (
      <section className="section">
        <div className="container">
          <EmptyState icon="search" title={state === 'error' ? 'We couldn’t load this homework' : 'Homework not found'}>
            <p>
              {state === 'error'
                ? 'Please check your internet connection and refresh the page.'
                : 'Please check the link your teacher sent you — it may be incomplete.'}
            </p>
            <Link to="/" className="btn btn-secondary">Go to the home page</Link>
          </EmptyState>
        </div>
      </section>
    );
  }

  const action = activityAction(hw);
  const done = hw.status === 'completed';
  const overdue = isOverdue({ due_date: hw.due_date, status: hw.status });
  const item = hw.item;

  return (
    <section className="section-tight">
      <div className="container hw-wrap">
        <div className="card hw-card">
          <div className="hw-top">
            <span className="eyebrow"><span className="eyebrow-dot" /> Homework</span>
            {done ? (
              <span className="badge badge-success"><Icon name="check" /> Completed</span>
            ) : overdue ? (
              <span className="badge badge-overdue">Overdue</span>
            ) : hw.due_date ? (
              <span className="badge badge-accent"><Icon name="clock" /> Due {formatDue(hw.due_date)}</span>
            ) : null}
          </div>

          <h1>Hi {hw.student_name}!</h1>
          <p className="hw-lead">
            {done ? 'Great work — your teacher can see that you finished this one.' : 'Your teacher has set you an activity.'}
          </p>

          {item && (
            <div className="hw-item">
              <div className="hw-cover">
                <Cover src={item.cover_url} seed={item.id} icon={item.section === 'games' ? 'gamepad' : TYPE_ICON[item.resource_type]} />
              </div>
              <div>
                <div className="inspect-badges">
                  <span className="badge badge-primary">{item.section === 'games' ? 'Game' : RESOURCE_TYPE_LABELS[item.resource_type]}</span>
                  <span className="badge">{item.level}</span>
                </div>
                <h2>{item.title}</h2>
                {item.description && <p className="hw-desc">{item.description}</p>}
              </div>
            </div>
          )}
          {!item && (
            <div className="hw-item hw-item-plain">
              <div>
                <h2>{hw.item_title}</h2>
                {!action && <p className="hw-desc">This activity isn’t available right now. Please ask your teacher.</p>}
              </div>
            </div>
          )}

          {hw.instructions && (
            <div className="hw-instructions">
              <strong><Icon name="chat" /> From your teacher</strong>
              <p>{hw.instructions}</p>
            </div>
          )}

          {action && (
            <ActionButton action={action} className="btn btn-primary btn-lg btn-block" />
          )}

          {!done ? (
            <div className="hw-finish">
              <div className="divider" />
              <h3>Finished?</h3>
              <p>When you’re done, tell your teacher.</p>
              <div className="field">
                <label htmlFor="hw-note">Add a note <span className="muted">(optional)</span></label>
                <textarea
                  id="hw-note"
                  rows={2}
                  maxLength={500}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., I got 8 out of 10! The idioms were hard."
                />
              </div>
              {saveError && <p className="alert alert-error" role="alert">{saveError}</p>}
              <button type="button" className="btn btn-secondary btn-block" onClick={markDone} disabled={saving}>
                <Icon name="checkCircle" /> {saving ? 'Saving…' : 'I’ve finished my homework'}
              </button>
            </div>
          ) : (
            <div className="hw-done">
              <span className="success-icon"><Icon name="check" /></span>
              <h3>Homework complete!</h3>
              <p>Want more practice while you’re here?</p>
              <Link to="/games" className="btn btn-primary"><Icon name="gamepad" /> Play more games</Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
