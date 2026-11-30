import { useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase, supabaseConfigured } from '../lib/supabase';

type Tutor = 'Christensen' | 'Maria';

interface BookingSummary {
  tutor: string;
  name: string;
  email: string;
  lessonTime: string;
  level: string;
  goal: string;
}

const FAQ = [
  ['How much does a session cost', 'An individual session costs 20$/h while a group session costs 10$/h'],
  [
    'Do you work with all ages ?',
    'Although we accept students of all ages, Christensen has more experience working with teenagers and adults while Maria works more with children',
  ],
  [
    'Do you have in person programs?',
    'We work both online and in person. You are welcome to visit our office in Abidjan, plateau, cite administrative',
  ],
  ['What platforms do you use for lessons?', 'We primarily use Zoom and Google Meet, but we can accommodate other platforms if needed.'],
  [
    'Do you provide learning materials?',
    'Yes! We provide custom-made slides, vocabulary lists, and interactive tools tailored to your specific focus area.',
  ],
];

function Confirmation({ summary }: { summary: BookingSummary }) {
  return (
    <div className="confirmation-container">
      <div className="success-card">
        <div className="success-icon">✔</div>
        <h1>Request Received!</h1>
        <p>Thank you for reaching out. We will get in touch with you within 24 hours to confirm your lesson details.</p>
        <div id="booking-details">
          <h3>Your Booking Summary:</h3>
          <ul>
            <li><strong>Name:</strong> {summary.name}</li>
            <li><strong>Email:</strong> {summary.email}</li>
            <li><strong>Mentor:</strong> {summary.tutor}</li>
            <li><strong>English Level:</strong> <span className="capitalize">{summary.level}</span></li>
            <li><strong>Requested Time:</strong> {new Date(summary.lessonTime).toLocaleString()}</li>
            <li><strong>Goal:</strong> <em>"{summary.goal}"</em></li>
          </ul>
        </div>
        <div className="confirmation-cta">
          <Link to="/" className="cta-button">Return to Home</Link>
        </div>
      </div>
    </div>
  );
}

export default function Book() {
  const [params] = useSearchParams();
  const [tutor, setTutor] = useState<Tutor>(params.get('tutor') === 'Maria' ? 'Maria' : 'Christensen');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<BookingSummary | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  function choose(t: Tutor) {
    setTutor(t);
    formRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const data: BookingSummary = {
      tutor,
      name: String(f.get('name') ?? '').trim(),
      email: String(f.get('email') ?? '').trim(),
      lessonTime: String(f.get('lesson-time') ?? ''),
      level: String(f.get('level') ?? 'beginner'),
      goal: String(f.get('goal') ?? '').trim(),
    };
    if (!supabaseConfigured) {
      setError('Booking is temporarily unavailable. Please contact us on WhatsApp.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const { error } = await supabase.from('bookings').insert({
      tutor: data.tutor,
      name: data.name,
      email: data.email,
      lesson_time: data.lessonTime ? new Date(data.lessonTime).toISOString() : null,
      level: data.level,
      goal: data.goal,
    });
    setSubmitting(false);
    if (error) {
      setError('Sorry, we could not save your request. Please try again or contact us on WhatsApp.');
      return;
    }
    setSummary(data);
    window.scrollTo(0, 0);
  }

  if (summary) return <Confirmation summary={summary} />;

  return (
    <>
      <section className="booking-welcome">
        <h1>Ready to Find Your Voice?</h1>
        <p>
          Whether you are prepping for a promotion in the engineering field or just want to speak more naturally during
          your travels, KOH Speakers has a path for you. Choose the mentor that best fits your goals.
        </p>
      </section>

      <section className="mentor-grid">
        <div className="mentor-card">
          <img src="/images/profile.webp" loading="lazy" alt="Christensen KOH" />
          <h2>Christensen</h2>
          <p className="tagline">The Technical Specialist</p>
          <ul>
            <li><strong>Specialty:</strong> Business &amp; Technical English, Interview Prep.</li>
            <li><strong>Experience:</strong> Mechanical Engineer and Software Developer.</li>
            <li><strong>Skills:</strong> Specialized vocabulary for tech and maritime professionals, French-to-English transitions.</li>
            <li><strong>Preferred Audience:</strong> Engineers, IT students, and professionals aiming for career growth.</li>
          </ul>
          <button type="button" className="cta-button" onClick={() => choose('Christensen')}>Book with Christensen</button>
        </div>

        <div className="mentor-card">
          <img src="/images/mifa.webp" loading="lazy" alt="Maria KOH" />
          <h2>Maria</h2>
          <p className="tagline">The Confidence Architect</p>
          <ul>
            <li><strong>Specialty:</strong> Conversational Fluency &amp; General English.</li>
            <li><strong>Experience:</strong> Professional Language Tutor with a passion for educational joy.</li>
            <li><strong>Skills:</strong> Building speaking confidence, natural pronunciation, and creative language games.</li>
            <li><strong>Preferred Audience:</strong> Beginners, travelers, and students looking for a relaxed, fun environment.</li>
          </ul>
          <button type="button" className="cta-button" onClick={() => choose('Maria')}>Book with Maria</button>
        </div>
      </section>

      <div className="booking-container" ref={formRef}>
        <section className="form-header">
          <h2>Secure Your Spot</h2>
          <p>Complete the details below to start your journey toward English fluency.</p>
        </section>

        <form className="styled-form" onSubmit={onSubmit}>
          <div className="form-section">
            <span className="field-label">Selected Mentor</span>
            <div className="tutor-toggle" role="radiogroup" aria-label="Selected Mentor">
              {(['Christensen', 'Maria'] as Tutor[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={tutor === t}
                  className={tutor === t ? 'active' : ''}
                  onClick={() => setTutor(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="student-name">Full Name</label>
              <input type="text" id="student-name" name="name" placeholder="John Doe" required />
            </div>
            <div className="form-group">
              <label htmlFor="student-email">Email Address</label>
              <input type="email" id="student-email" name="email" placeholder="john@example.com" required />
            </div>
          </div>

          <div className="form-section">
            <label htmlFor="lesson-date">Preferred Lesson Date &amp; Time</label>
            <input type="datetime-local" id="lesson-date" name="lesson-time" required />
            <small>We will confirm the final slot based on availability.</small>
          </div>

          <div className="form-section">
            <label htmlFor="english-level">Current English Level</label>
            <select id="english-level" name="level" defaultValue="beginner">
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div className="form-section">
            <label htmlFor="goal">Primary Learning Goal</label>
            <textarea
              id="goal"
              name="goal"
              rows={3}
              placeholder="e.g., Prepping for a promotion interview or traveling to Europe..."
              required
            />
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <button type="submit" disabled={submitting}>
            {submitting ? 'Sending…' : 'Confirm Booking Request'}
          </button>
        </form>
      </div>

      <section className="social-proof">
        <div className="reviews-container">
          <h2>Success Stories</h2>
          <div className="review-item">
            <img src="/images/avito-review-1.png" loading="lazy" alt="Student reviews of Christensen on Avito" />
          </div>
          <div className="review-item">
            <img src="/images/avito-review-2.png" loading="lazy" alt="More student reviews of Christensen on Avito" />
          </div>
        </div>

        <div className="faq-container">
          <h2>Frequently Asked Questions</h2>
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
