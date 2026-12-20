import { isRouteErrorResponse, useRouteError } from 'react-router';
import '../styles/route-error.css';

/** Shown when something unexpected breaks. Stands alone (no store data, no menu), so it can't break with the page. */
export default function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className="re">
      <div className="re-text">
        <h1>{notFound ? 'Our sloth looked. Nothing here.' : 'Even our sloth loads faster.'}</h1>
        <p>{notFound ? 'This page has moved or never existed.' : 'This page didn’t open. Reload it, your bag is safe.'}</p>
        <div className="re-actions">
          {!notFound && <button type="button" onClick={() => window.location.reload()}>Reload page</button>}
          <a href="/products">Go to the shop</a>
        </div>
      </div>
      <img className="re-sloth" src="/know-sizes/sloth.webp" alt="" width={413} height={635} onError={(e) => { e.currentTarget.hidden = true; }} />
    </main>
  );
}
