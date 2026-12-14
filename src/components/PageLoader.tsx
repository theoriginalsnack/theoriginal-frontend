import Nav from './Nav';

/** Full-page placeholder while a page's data loads. */
export default function PageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <>
      <Nav />
      <main className="page-loader" aria-busy="true">
        <span className="page-loader-spinner" aria-hidden="true" />
        <span className="page-loader-label">{label}</span>
      </main>
    </>
  );
}
