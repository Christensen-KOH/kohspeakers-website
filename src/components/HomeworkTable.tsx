import { useState } from 'react';
import Icon from './Icon';
import ConfirmDelete from './ConfirmDelete';
import { CopyLinkButton } from './AssignHomework';
import { supabase } from '../lib/supabase';
import { formatDue, homeworkState, homeworkUrl, STATE_LABEL, whatsappShareUrl, type HomeworkState } from '../lib/homework';
import type { Homework } from '../lib/types';

const STATE_BADGE: Record<HomeworkState, string> = {
  completed: 'badge-success',
  overdue: 'badge-overdue',
  opened: 'badge-contacted',
  assigned: 'badge-hidden',
};

type Filter = 'open' | 'completed' | 'all';

export default function HomeworkTable({
  rows,
  setRows,
  onRefresh,
  onError,
}: {
  rows: Homework[];
  setRows: React.Dispatch<React.SetStateAction<Homework[]>>;
  onRefresh: () => void;
  onError: (msg: string) => void;
}) {
  const [filter, setFilter] = useState<Filter>('open');
  const [deleting, setDeleting] = useState<Homework | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const shown = rows.filter((h) => (filter === 'all' ? true : filter === 'completed' ? h.status === 'completed' : h.status === 'assigned'));

  async function toggleDone(h: Homework) {
    const done = h.status !== 'completed';
    const patch = { status: done ? 'completed' : 'assigned', completed_at: done ? new Date().toISOString() : null } as const;
    const { error } = await supabase.from('homework').update(patch).eq('id', h.id);
    if (error) onError(error.message);
    else setRows((all) => all.map((x) => (x.id === h.id ? { ...x, ...patch } : x)));
  }

  async function remove(h: Homework) {
    const { error } = await supabase.from('homework').delete().eq('id', h.id);
    setDeleteOpen(false);
    if (error) onError(error.message);
    else setRows((all) => all.filter((x) => x.id !== h.id));
  }

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      <div className="panel-head">
        <h2>Homework ({rows.length})</h2>
        <div className="panel-tools">
          <div className="tabs" role="tablist" aria-label="Filter homework">
            {(['open', 'completed', 'all'] as const).map((f) => (
              <button key={f} type="button" role="tab" aria-selected={filter === f} className={`tab${filter === f ? ' active' : ''}`} onClick={() => setFilter(f)}>
                {f === 'open' ? 'Open' : f === 'completed' ? 'Completed' : 'All'}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh}>
            <Icon name="refresh" /> Refresh
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="empty-row">
          No homework yet. Open the Publish Content tab and press <strong>Assign</strong> next to any game or resource — or use
          “Assign as homework” in the Info panel on the Games and Resources pages.
        </p>
      ) : shown.length === 0 ? (
        <p className="empty-row">Nothing in this view.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Activity</th>
                <th>Due</th>
                <th>Status</th>
                <th>Student note</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((h) => {
                const state = homeworkState(h);
                const url = homeworkUrl(h.code);
                return (
                  <tr key={h.id}>
                    <td><strong>{h.student_name}</strong></td>
                    <td className="title-cell">
                      {h.item_title}
                      {h.instructions && <small className="cell-sub">{h.instructions}</small>}
                    </td>
                    <td>{h.due_date ? formatDue(h.due_date) : '—'}</td>
                    <td>
                      <span className={`badge ${STATE_BADGE[state]}`}>{STATE_LABEL[state]}</span>
                      {h.completed_at && <small className="cell-sub">{new Date(h.completed_at).toLocaleDateString()}</small>}
                    </td>
                    <td className="goal-cell">{h.student_note || '—'}</td>
                    <td>
                      <div className="row-actions">
                        <CopyLinkButton text={url} label="Link" />
                        <a
                          className="btn btn-secondary btn-sm"
                          href={whatsappShareUrl(h.student_name, h.item_title, url, h.due_date)}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Send ${h.student_name} their homework on WhatsApp`}
                          title="Send on WhatsApp"
                        >
                          <Icon name="chat" />
                        </a>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleDone(h)}>
                          <Icon name={h.status === 'completed' ? 'refresh' : 'check'} /> {h.status === 'completed' ? 'Reopen' : 'Mark done'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            setDeleting(h);
                            setDeleteOpen(true);
                          }}
                          aria-label={`Delete homework for ${h.student_name}`}
                        >
                          <Icon name="trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {deleting && (
        <ConfirmDelete key={deleting.id} open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete this homework?" onConfirm={() => remove(deleting)}>
          <p>
            <strong style={{ color: 'var(--ink)' }}>“{deleting.item_title}”</strong> assigned to {deleting.student_name} will be removed.
          </p>
          <p className="danger-note"><Icon name="info" /> Their link will stop working. The game or resource itself is not affected.</p>
        </ConfirmDelete>
      )}
    </div>
  );
}
