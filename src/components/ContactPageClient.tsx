import { useState, type FormEvent } from 'react';
import { PageShell, Hero, Section, Tiles } from './content/Blocks';
import { BRAND } from '../content/site';

const NEEDS = ['An order', 'A question about grades', 'Gifting', 'Bulk order', 'Something else'];

/** Contact form: no backend — it opens WhatsApp with the message filled in. */
export default function ContactPageClient() {
  const [form, setForm] = useState({ name: '', phone: '', need: NEEDS[0], message: '' });
  const [status, setStatus] = useState<'idle' | 'error' | 'sent'>('idle');
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const missing = (k: 'name' | 'phone' | 'message') => status === 'error' && !form[k].trim();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.message.trim()) {
      setStatus('error');
      return;
    }
    const text = `Hi The Original,\n\nName: ${form.name}\nPhone: ${form.phone}\nI need help with: ${form.need}\n\n${form.message}`;
    window.open(BRAND.whatsapp(text), '_blank', 'noopener,noreferrer');
    setStatus('sent');
  };

  return (
    <PageShell title="Contact | The Original" description="Talk to The Original. WhatsApp, call or email. Support is available 24/7.">
      <Hero eyebrow="Contact" title="Say hi." sub="Orders, questions, gifting or bulk. We reply fast." />

      <Section>
        <Tiles
          cols={4}
          items={[
            { title: 'WhatsApp and call', body: BRAND.phoneDisplay },
            { title: 'Email', body: BRAND.email },
            { title: 'Instagram', body: `@${BRAND.instagram}` },
            { title: 'Support', body: '24/7' },
          ]}
        />
        <div className="cp-actions">
          <a className="cp-btn cp-btn-primary" href={BRAND.whatsapp()} target="_blank" rel="noopener noreferrer">WhatsApp us</a>
          <a className="cp-btn cp-btn-ghost" href={`tel:${BRAND.phoneE164}`}>Call {BRAND.phoneDisplay}</a>
          <a className="cp-btn cp-btn-ghost" href={`mailto:${BRAND.email}`}>Email us</a>
          <a className="cp-btn cp-btn-ghost" href={BRAND.instagramUrl} target="_blank" rel="noopener noreferrer">Instagram</a>
        </div>
      </Section>

      <Section tone="paper" title="Send us a message">
        <form className="cp-form" onSubmit={onSubmit} noValidate>
          <label className="cp-field">
            Name
            <input value={form.name} onChange={set('name')} autoComplete="name" aria-invalid={missing('name')} required />
          </label>
          <label className="cp-field">
            Phone
            <input value={form.phone} onChange={set('phone')} type="tel" inputMode="tel" autoComplete="tel" aria-invalid={missing('phone')} required />
          </label>
          <label className="cp-field cp-full">
            What do you need?
            <select value={form.need} onChange={set('need')}>
              {NEEDS.map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
          <label className="cp-field cp-full">
            Message
            <textarea value={form.message} onChange={set('message')} aria-invalid={missing('message')} required />
          </label>
          {status === 'error' && <p className="cp-form-msg is-error" role="alert">Something is missing. Check the highlighted fields.</p>}
          {status === 'sent' && <p className="cp-form-msg is-ok" role="status">Thanks. We will get back to you soon.</p>}
          <div className="cp-full">
            <button type="submit" className="cp-btn cp-btn-primary">Send message</button>
          </div>
        </form>
      </Section>
    </PageShell>
  );
}
