import { supabase } from './supabase';
import type { Homework, HomeworkView } from './types';

/** What a homework is attached to: an uploaded item, or a game bundled with the site. */
export interface HomeworkTarget {
  itemId?: string;
  localSlug?: string;
  title: string;
}

// No 0/O/1/I/L so codes survive being read aloud or retyped.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 10;

/** Unguessable share code (~49 bits). The code is the student's only key, so it uses crypto randomness. */
export function makeCode(): string {
  const bytes = new Uint8Array(CODE_LENGTH);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

export function homeworkUrl(code: string): string {
  return `${window.location.origin}/homework/${code}`;
}

export function whatsappShareUrl(studentName: string, title: string, url: string, due?: string | null): string {
  const dueText = due ? ` Please finish it by ${formatDue(due)}.` : '';
  const text = `Hi ${studentName}! Your English homework: “${title}”.${dueText}\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Splits a textarea into unique, trimmed student names. */
export function parseStudentNames(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[\n,;]+/)) {
    const name = part.trim().replace(/\s+/g, ' ');
    if (name && !seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      out.push(name.slice(0, 80));
    }
  }
  return out;
}

export const MAX_STUDENTS_PER_ASSIGNMENT = 30;

export interface AssignInput {
  target: HomeworkTarget;
  students: string[];
  instructions: string;
  dueDate: string; // '' when none
}

/** Creates one assignment (own link) per student. Returns the created rows, or an error message. */
export async function createHomework(input: AssignInput): Promise<{ rows: Homework[]; error: string | null }> {
  const records = input.students.map((student_name) => ({
    code: makeCode(),
    item_id: input.target.itemId ?? null,
    local_slug: input.target.localSlug ?? null,
    item_title: input.target.title,
    student_name,
    instructions: input.instructions.trim() || null,
    due_date: input.dueDate || null,
  }));
  const { data, error } = await supabase.from('homework').insert(records).select();
  if (error) return { rows: [], error: homeworkErrorMessage(error.message) };
  return { rows: (data ?? []) as Homework[], error: null };
}

/** Friendly message when the homework table hasn't been created yet. */
export function homeworkErrorMessage(message: string): string {
  if (/homework/i.test(message) && /(schema cache|does not exist|relation)/i.test(message)) {
    return 'Homework isn’t set up in the database yet. Run the updated supabase/schema.sql in the Supabase SQL Editor, then try again.';
  }
  return message;
}

export async function fetchHomeworkByCode(code: string): Promise<HomeworkView | null> {
  const { data, error } = await supabase.rpc('get_homework', { p_code: code });
  if (error) throw error;
  return (data as HomeworkView | null) ?? null;
}

export async function completeHomework(code: string, note: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('complete_homework', { p_code: code, p_note: note });
  if (error) throw error;
  return Boolean(data);
}

/* ───────────── Dates & status ───────────── */

/** due_date is a plain calendar date; parse it as local so it never shifts a day. */
function parseDue(due: string): Date {
  const [y, m, d] = due.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDue(due: string): string {
  return parseDue(due).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function isOverdue(h: { due_date: string | null; status: string }): boolean {
  if (!h.due_date || h.status === 'completed') return false;
  const end = parseDue(h.due_date);
  end.setDate(end.getDate() + 1); // due through the end of that day
  return Date.now() >= end.getTime();
}

export type HomeworkState = 'completed' | 'overdue' | 'opened' | 'assigned';

export function homeworkState(h: Homework): HomeworkState {
  if (h.status === 'completed') return 'completed';
  if (isOverdue(h)) return 'overdue';
  return h.opened_at ? 'opened' : 'assigned';
}

export const STATE_LABEL: Record<HomeworkState, string> = {
  completed: 'Completed',
  overdue: 'Overdue',
  opened: 'Opened',
  assigned: 'Not opened',
};
