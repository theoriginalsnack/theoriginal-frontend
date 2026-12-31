import type { ReactNode } from 'react';
import Nav from './Nav';
import Footer from './Footer';

/** Centered card layout for standalone account pages (2FA challenge, password reset, payment status). */
export default function AuthCard({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <>
      <Nav />
      <main className="auth-page">
        <section className="auth-card" aria-labelledby="auth-card-title">
          <div className="auth-card-mark" aria-hidden="true">TO</div>
          <h1 id="auth-card-title" className="auth-card-title">{title}</h1>
          {subtitle && <p className="auth-card-sub">{subtitle}</p>}
          {children}
        </section>
      </main>
      <Footer />
    </>
  );
}
