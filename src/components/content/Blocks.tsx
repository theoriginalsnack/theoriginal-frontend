import type { ReactNode } from 'react';
import { Link } from 'react-router';
import Nav from '../Nav';
import Footer from '../Footer';
import { usePageMeta } from '../../usePageMeta';

/** Building blocks for the content pages (Cashew School, TO Box, Bulk Orders, FAQ, …). Styles: styles/content.css */

export function PageShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  usePageMeta(title, description);
  return (
    <>
      <Nav />
      <main className="cp-page">{children}</main>
      <Footer />
    </>
  );
}

export function Hero({ eyebrow, title, sub, children }: { eyebrow?: string; title: string; sub?: string; children?: ReactNode }) {
  return (
    <header className="cp-hero">
      <div className="cp-wrap">
        {eyebrow && <p className="cp-eyebrow">{eyebrow}</p>}
        <h1 className="cp-title">{title}</h1>
        {sub && <p className="cp-sub">{sub}</p>}
        {children && <div className="cp-actions">{children}</div>}
      </div>
    </header>
  );
}

export function Section({
  id, eyebrow, title, sub, tone = 'cream', children,
}: { id?: string; eyebrow?: string; title?: string; sub?: string; tone?: 'cream' | 'paper' | 'navy'; children?: ReactNode }) {
  return (
    <section id={id} className={`cp-section cp-${tone}`}>
      <div className="cp-wrap">
        {eyebrow && <p className="cp-eyebrow">{eyebrow}</p>}
        {title && <h2 className="cp-h2">{title}</h2>}
        {sub && <p className="cp-lead">{sub}</p>}
        {children}
      </div>
    </section>
  );
}

/** Paragraphs from plain text: blank line = new paragraph. */
export function Prose({ text }: { text: string }) {
  return (
    <div className="cp-prose">
      {text.split(/\n\s*\n/).map((p, i) => <p key={i}>{p.trim()}</p>)}
    </div>
  );
}

export function Steps({ items }: { items: { title: string; body?: string }[] }) {
  return (
    <ol className="cp-steps">
      {items.map((s, i) => (
        <li key={s.title} className="cp-step" style={{ ['--i' as string]: i }}>
          <span className="cp-step-num" aria-hidden="true">{i + 1}</span>
          <div>
            <p className="cp-step-title">{s.title}</p>
            {s.body && <p className="cp-step-body">{s.body}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Tiles({ items, cols = 3 }: { items: { title: string; body: string; to?: string }[]; cols?: 2 | 3 | 4 | 5 }) {
  return (
    <div className={`cp-tiles cp-cols-${cols}`}>
      {items.map((t, i) => {
        const style = { ['--i' as string]: i };
        const inner = (
          <>
            <p className="cp-tile-title">{t.title}</p>
            <p className="cp-tile-body">{t.body}</p>
          </>
        );
        return t.to ? (
          <Link key={t.title} to={t.to} className="cp-tile cp-tile-link" style={style}>{inner}</Link>
        ) : (
          <div key={t.title} className="cp-tile" style={style}>{inner}</div>
        );
      })}
    </div>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="cp-faq">
      {items.map((f) => (
        <details key={f.q} className="cp-faq-item">
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="cp-table-wrap">
      <table className="cp-table">
        <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function Bullets({ items }: { items: string[] }) {
  return <ul className="cp-bullets">{items.map((b) => <li key={b}>{b}</li>)}</ul>;
}

/** Button: internal route (to) or external link (href). */
export function Btn({ to, href, children, ghost }: { to?: string; href?: string; children: ReactNode; ghost?: boolean }) {
  const cls = `cp-btn ${ghost ? 'cp-btn-ghost' : 'cp-btn-primary'}`;
  if (href) return <a href={href} className={cls} data-magnetic target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">{children}</a>;
  return <Link to={to ?? '/'} className={cls} data-magnetic>{children}</Link>;
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="cp-actions">{children}</div>;
}

export function Small({ children }: { children: ReactNode }) {
  return <p className="cp-small">{children}</p>;
}

export function Sloth({ children }: { children: ReactNode }) {
  return <p className="cp-sloth">{children}</p>;
}
