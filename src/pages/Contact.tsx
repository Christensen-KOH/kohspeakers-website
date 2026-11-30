import { useState, type FormEvent } from 'react';

const PURPOSE_TEXT: Record<string, string> = {
  general: 'general inquiry',
  technical: 'technical English question',
  curriculum: 'curriculum details request',
};

export default function Contact() {
  const [sent, setSent] = useState<{ name: string; email: string; purpose: string } | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const msg = {
      name: String(f.get('name') ?? ''),
      email: String(f.get('email') ?? ''),
      purpose: String(f.get('purpose') ?? 'general'),
      message: String(f.get('message') ?? ''),
      subscribeToNewsletter: f.get('newsletter') === 'on',
      timestamp: new Date().toLocaleString(),
    };
    try {
      const all = JSON.parse(localStorage.getItem('contactMessages') ?? '[]') as unknown[];
      all.push(msg);
      localStorage.setItem('contactMessages', JSON.stringify(all));
    } catch {
      /* storage unavailable */
    }
    setSent(msg);
  }

  return (
    <>
      <div className="company-header">
        <h1>Have a question or suggestion for us?</h1>
        <div className="company-info">
          <address>
            8XQJ+X8H, Abidjan, Côte d’Ivoire
            <br />
            Online lessons worldwide
            <br />
            WhatsApp: <a href="https://WA.me/79528366025">+7 952 836 6025</a>
            <br />
            Email: <a href="mailto:christendedios@gmail.com">christendedios@gmail.com</a>
          </address>
        </div>
      </div>

      <div className="contact-grid">
        <div className="map">
          <iframe
            title="KOH Speakers office map"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3972.502825327143!2d-4.0217009242878445!3d5.339931894638667!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xfc1ebd5efd93b5f%3A0x82bcf54193827db4!2sPlateau%20cit%20administratives!5e0!3m2!1sen!2slt!4v1775952498654!5m2!1sen!2slt"
            width="400"
            height="300"
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>

        {sent ? (
          <div id="contact-confirmation">
            <h3>Message Sent!</h3>
            <p>
              Thank you, <strong>{sent.name}</strong>. We have received your {PURPOSE_TEXT[sent.purpose] ?? sent.purpose}.
            </p>
            <p>
              A reply will be sent to <em>{sent.email}</em> shortly.
            </p>
          </div>
        ) : (
          <form id="contact-form" onSubmit={onSubmit}>
            <div className="form-row">
              <label htmlFor="name">Name</label>
              <input type="text" id="name" name="name" placeholder="Your Name" required />
            </div>
            <div className="form-row">
              <label htmlFor="email">Email</label>
              <input type="email" id="email" name="email" placeholder="Your Email" required />
            </div>

            <p>Purpose of Message:</p>
            <div className="radio-group">
              <label>
                <input type="radio" name="purpose" value="general" defaultChecked /> General Inquiry
              </label>
              <label>
                <input type="radio" name="purpose" value="technical" /> Technical English Question
              </label>
              <label>
                <input type="radio" name="purpose" value="curriculum" /> Curriculum Details
              </label>
            </div>

            <label htmlFor="message">Message</label>
            <textarea name="message" id="message" rows={4} placeholder="Tell us about your English learning goals..." required />

            <label className="checkbox-label">
              <input type="checkbox" name="newsletter" /> Send me English tips and updates
            </label>

            <button type="submit">Send Message</button>
          </form>
        )}
      </div>

      <section className="employees">
        <h2>Your Mentors</h2>
        <div className="employee-grid">
          <figure>
            <img src="/images/profile.webp" loading="lazy" alt="Christensen KOH" />
            <figcaption>Christensen - Technical English Specialist</figcaption>
          </figure>
          <figure>
            <img src="/images/mifa.webp" loading="lazy" alt="Maria KOH" />
            <figcaption>Maria - Conversational Fluency Tutor</figcaption>
          </figure>
        </div>
      </section>
    </>
  );
}
