import { useEffect, useState, type FormEvent } from 'react';
import Icon from './Icon';
import { Modal } from './ui';
import { supabase } from '../lib/supabase';
import {
  createHomework,
  homeworkErrorMessage,
  homeworkUrl,
  MAX_STUDENTS_PER_ASSIGNMENT,
  parseStudentNames,
  whatsappShareUrl,
  type HomeworkTarget,
} from '../lib/homework';
import type { Homework } from '../lib/types';

export function CopyLinkButton({ text, label = 'Copy link' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1600);
        } catch {
          window.prompt('Copy this link:', text);
        }
      }}
    >
      <Icon name={copied ? 'check' : 'copy'} /> {copied ? 'Copied' : label}
    </button>
  );
}

/**
 * Teacher-only. Creates one private homework link per student for a game or resource,
 * then shows the links ready to copy or send on WhatsApp.
 */
export default function AssignHomeworkModal({
  target,
  open,
  onClose,
  onCreated,
}: {
  target: HomeworkTarget | null;
  open: boolean;
  onClose: () => void;
  onCreated?: (rows: Homework[]) => void;
}) {
  const [students, setStudents] = useState('');
  const [known, setKnown] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Homework[] | null>(null);

  // Fresh form each time the window opens for a (new) target; suggest students from earlier assignments.
  useEffect(() => {
    if (!open) return;
    setStudents('');
    setError(null);
    setCreated(null);
    let cancelled = false;
    supabase
      .from('homework')
      .select('student_name, created_at')
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => {
        if (cancelled || !data) return;
        setKnown(Array.from(new Set(data.map((r) => r.student_name as string))).slice(0, 12));
      });
    return () => {
      cancelled = true;
    };
  }, [open, target?.itemId, target?.localSlug]);

  if (!target) return null;
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  function addKnown(name: string) {
    const current = parseStudentNames(students);
    if (current.some((n) => n.toLowerCase() === name.toLowerCase())) return;
    setStudents([...current, name].join('\n'));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!target) return;
    const f = new FormData(e.currentTarget);
    const names = parseStudentNames(students);
    if (names.length === 0) {
      setError('Add at least one student name.');
      return;
    }
    if (names.length > MAX_STUDENTS_PER_ASSIGNMENT) {
      setError(`That’s a lot at once — please assign to ${MAX_STUDENTS_PER_ASSIGNMENT} students or fewer.`);
      return;
    }
    setBusy(true);
    setError(null);
    const { rows, error } = await createHomework({
      target,
      students: names,
      instructions: String(f.get('instructions') ?? ''),
      dueDate: String(f.get('due') ?? ''),
    });
    setBusy(false);
    if (error) {
      setError(homeworkErrorMessage(error));
      return;
    }
    setCreated(rows);
    onCreated?.(rows);
  }

  if (created) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        size="md"
        title="Homework ready to send"
        subtitle={`“${target.title}” · each student has their own private link`}
        footer={
          <button type="button" className="btn btn-primary" onClick={onClose} data-autofocus>
            Done
          </button>
        }
      >
        <ul className="hw-links">
          {created.map((h) => {
            const url = homeworkUrl(h.code);
            return (
              <li key={h.id}>
                <div className="hw-link-head">
                  <strong>{h.student_name}</strong>
                  <div className="card-actions">
                    <CopyLinkButton text={url} />
                    <a className="btn btn-secondary btn-sm" href={whatsappShareUrl(h.student_name, h.item_title, url, h.due_date)} target="_blank" rel="noreferrer">
                      <Icon name="chat" /> WhatsApp
                    </a>
                  </div>
                </div>
                <code className="hw-url">{url}</code>
              </li>
            );
          })}
        </ul>
        <p className="hint" style={{ marginTop: 14 }}>You can find these again anytime in Teacher Studio → Homework.</p>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      size="md"
      title="Assign as homework"
      subtitle={target.title}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" form="assign-hw-form" className="btn btn-primary" disabled={busy}>
            <Icon name="check" /> {busy ? 'Creating…' : 'Create homework link'}
          </button>
        </>
      }
    >
      <form id="assign-hw-form" className="form" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="hw-students">Students</label>
          <textarea
            id="hw-students"
            rows={3}
            value={students}
            onChange={(e) => setStudents(e.target.value)}
            placeholder={'One name per line, e.g.\nAmina\nKouadio'}
            required
            data-autofocus
          />
          <small>Each student gets their own link, so you can see who has finished.</small>
          {known.length > 0 && (
            <div className="pills hw-suggest" aria-label="Recent students">
              {known.map((n) => (
                <button key={n} type="button" className="pill" onClick={() => addKnown(n)}>+ {n}</button>
              ))}
            </div>
          )}
        </div>
        <div className="field">
          <label htmlFor="hw-due">Due date <span className="muted">(optional)</span></label>
          <input id="hw-due" name="due" type="date" min={today} />
        </div>
        <div className="field">
          <label htmlFor="hw-instructions">Instructions <span className="muted">(optional)</span></label>
          <textarea id="hw-instructions" name="instructions" rows={3} maxLength={600} placeholder="e.g., Play level 2 twice and note three new words." />
        </div>
        {error && <p className="alert alert-error" role="alert">{error}</p>}
      </form>
    </Modal>
  );
}
