import { Link } from 'react-router';
import '../../styles/coins.css';
import { COIN_ENTRY_LABEL, useMyCoins, type MyCoins } from '../../data/coins';
import { errorMessage } from '../../lib/api';
import { formatDate } from '../../lib/format';

/** My TO Coins: balance, when coins expire, and every movement. */
export default function CoinsTab() {
  const q = useMyCoins();
  if (q.isPending) return <p className="profile-empty-text">Loading your coins…</p>;
  if (q.error) return <p className="form-error">{errorMessage(q.error)}</p>;
  const c = q.data;
  // One order can use coins from several batches: show that as one line.
  const entries = c.entries.reduce<MyCoins['entries']>((out, e) => {
    const prev = out.at(-1);
    if (prev && e.orderId && prev.orderId === e.orderId && prev.type === e.type && e.type !== 'EARNED') {
      out[out.length - 1] = { ...prev, amount: prev.amount + e.amount, expiresAt: null };
      return out;
    }
    return [...out, e];
  }, []);
  const byDate = new Map<string, number>();
  for (const l of c.lots) byDate.set(formatDate(l.expiresAt), (byDate.get(formatDate(l.expiresAt)) ?? 0) + l.remaining);

  return (
    <section className="profile-section">
      <div className="profile-section-header"><h2>My TO Coins</h2></div>

      <div className="tc-balance">
        <p className="tc-balance-num"><strong>{c.balance}</strong> <span>TO Coins</span></p>
        <p className="tc-balance-worth">{c.balance > 0 ? `Worth ₹${c.balance} off your next order.` : 'You earn coins on every order.'}</p>
        {c.onTheWay > 0 && <p className="tc-balance-note">{c.onTheWay} more on the way. They arrive when your order is delivered.</p>}
        {c.held > 0 && <p className="tc-balance-note">{c.held} held by a payment you didn’t finish. They come back on their own.</p>}
        <Link to="/products" className="btn-primary">Shop cashews</Link>
      </div>

      {c.lots.length > 0 && (
        <>
          <h3 className="tc-heading">Use them before</h3>
          <ul className="tc-lots">
            {[...byDate].map(([date, coins]) => (
              <li key={date}><span>{date}</span><strong>{coins} coins</strong></li>
            ))}
          </ul>
        </>
      )}

      <h3 className="tc-heading">History</h3>
      {entries.length === 0 ? (
        <p className="profile-empty-text">Nothing yet. You earn coins on every order.</p>
      ) : (
        <ul className="tc-history">
          {entries.map((e) => (
            <li key={e.id}>
              <div>
                <strong>{COIN_ENTRY_LABEL[e.type]}</strong>
                <span>
                  {formatDate(e.createdAt)}
                  {e.orderId && ` · Order #${e.orderId.slice(-8).toUpperCase()}`}
                  {e.expiresAt && ` · Use by ${formatDate(e.expiresAt)}`}
                </span>
                {e.note && <span>{e.note}</span>}
              </div>
              <div className="tc-amount">
                <strong className={e.amount > 0 ? 'is-plus' : e.amount < 0 ? 'is-minus' : ''}>{e.amount > 0 ? `+${e.amount}` : e.amount < 0 ? `−${-e.amount}` : '0'}</strong>
                <span>Balance {e.balanceAfter}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="tc-fine">1 coin = ₹1. Coins last {c.expiryDays} days and the oldest are used first. <Link to="/to-coins">How TO Coins work</Link></p>
    </section>
  );
}
