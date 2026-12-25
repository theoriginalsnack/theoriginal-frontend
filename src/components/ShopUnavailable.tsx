import Nav from './Nav';

/** Full-page message when the store's data can't be reached (API down or offline), with a retry. */
export default function ShopUnavailable({ onRetry }: { onRetry: () => void }) {
  return (
    <>
      <Nav />
      <main className="page-loader" role="alert">
        <span className="page-loader-label">Can’t reach the store right now. Check your connection and try again.</span>
        <button type="button" className="btn-primary" onClick={onRetry}>Try again</button>
      </main>
    </>
  );
}
