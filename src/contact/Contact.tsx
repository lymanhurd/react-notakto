import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CONTACT_EMAIL } from '../shared/links';
import { CONTACT_ENDPOINT, MAX_MESSAGE, mailtoFor } from './contactForm';
import { sectionFromVisit } from '../shared/section';
import { track } from '../shared/analytics';

type Status = 'idle' | 'sending' | 'sent' | 'failed';

/** Send the form to the script. True only when the script says the email went out. */
async function send(data: FormData): Promise<boolean> {
  try {
    const res = await fetch(CONTACT_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
    if (!res.ok) return false;
    const body: unknown = await res.json();
    return typeof body === 'object' && body !== null && (body as { ok?: unknown }).ok === true;
  } catch {
    // Network error, or the host returned something other than JSON (no PHP).
    return false;
  }
}

export default function Contact() {
  const section = sectionFromVisit();
  const [status, setStatus] = useState<Status>('idle');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  // When the page opened: the script ignores forms filled in faster than a person could.
  const opened = useRef(0);
  useEffect(() => {
    opened.current = Date.now();
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    data.set('elapsed', String(Math.round((Date.now() - opened.current) / 1000)));
    data.set('section', section);
    setStatus('sending');
    const ok = await send(data);
    setStatus(ok ? 'sent' : 'failed');
    track(ok ? 'contact-sent' : 'contact-failed', { section });
  }

  return (
    <main className="contact-page">
      <p className="eyebrow">Contact</p>
      <h1>Send me a message</h1>
      <p className="contact-intro">
        {section === 'computing'
          ? "Questions about the lessons, ideas for new explorations, or a story from your classroom? I'd love to hear from you."
          : "Questions about the games or the worksheets, ideas, or a story from your classroom? I'd love to hear from you."}{' '}
        I'll reply to the email address you give.
      </p>

      {status === 'sent' ? (
        <div className="contact-done" role="status">
          <h2>Thanks, your message is on its way.</h2>
          <p>I read every message and will reply as soon as I can.</p>
        </div>
      ) : (
        <form className="contact-form" onSubmit={onSubmit} aria-describedby="contact-privacy">
          <label htmlFor="contact-name">Your name <span className="optional">(optional)</span></label>
          <input id="contact-name" name="name" type="text" autoComplete="name" maxLength={100}
            value={name} onChange={e => setName(e.target.value)} />

          <label htmlFor="contact-email">Your email</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={200} />

          <label htmlFor="contact-message">Message</label>
          <textarea id="contact-message" name="message" required rows={8} maxLength={MAX_MESSAGE}
            value={message} onChange={e => setMessage(e.target.value)} />

          {/* A field people never see: bots that fill in every field give themselves away. */}
          <div className="contact-trap" aria-hidden="true">
            <label htmlFor="contact-website">Leave this empty</label>
            <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>

          <p id="contact-privacy" className="contact-note">
            Your message and address go only to me, by email. Nothing is stored on this site.
          </p>

          <div className="contact-submit">
            <button type="submit" className="btn-theme primary" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending…' : 'Send message'}
            </button>
          </div>

          {status === 'failed' && (
            <div className="contact-failed" role="alert">
              <p>
                Sorry, the message couldn't be sent from here.{' '}
                <a href={mailtoFor(name, message)}>Send it from your email app instead</a>, or write to{' '}
                <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
              </p>
            </div>
          )}
        </form>
      )}

      <p className="contact-direct">
        Prefer your own email? Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </main>
  );
}
