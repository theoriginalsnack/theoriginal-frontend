import { useState } from 'react';
import { PageShell, Hero, Section, Steps, Table, Small, Sloth, Btn, Actions, Bullets } from '../components/content/Blocks';
import { useAuth } from '../context/AuthContext';
import { useCoinRules } from '../data/coins';
import { coinsForValue } from '../lib/coins';
import { inr } from '../lib/format';

/** Every number on this page comes from Admin → TO Coins. */
export default function ToCoins() {
  const [amount, setAmount] = useState(1000);
  const r = useCoinRules();
  const { isLoggedIn, openLoginModal } = useAuth();
  const coinsFor = (v: number) => coinsForValue(v, r.earnPercent);
  const coins = coinsFor(amount);
  return (
    <PageShell title="TO Coins | Eat. Earn. Repeat. | The Original" description="Earn TO Coins on every order and use them on your next one. 1 coin is worth ₹1. See what you would earn.">
      <Hero eyebrow={r.enabled ? 'TO Coins' : 'TO Coins · Coming soon'} title="Eat. Earn. Repeat." sub="Every order earns you TO Coins. 1 coin = ₹1. Use them on your next order." />
      <Section>
        <div className="cp-panel">
          <label className="cp-q-label" htmlFor="coin-amount">Order value before GST: {inr(amount)}</label>
          <input
            id="coin-amount"
            type="range"
            min={300}
            max={3000}
            step={50}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            style={{ width: '100%', marginTop: 12, accentColor: 'var(--gold-soft)' }}
          />
          <p className="cp-callout" aria-live="polite">
            Order {inr(amount)} → you earn {coins} TO Coins. That’s worth {inr(coins)} off your next order.
          </p>
          <Small>{r.earnPercent}% back in coins, rounded down. {r.enabled ? 'Checkout shows the exact number for your bag.' : 'Final rules shown at launch.'}</Small>
        </div>
        <Table
          head={['Order value before GST', 'Coins earned']}
          rows={[300, 600, 1000, 1500, 2000, 3000].map((v) => [inr(v), `${coinsFor(v)} (${inr(coinsFor(v))} off)`])}
        />
      </Section>
      <Section title="How it works" tone="paper">
        <Steps items={[{ title: 'Order any grade and pack.' }, { title: 'Your coins arrive when the order is delivered. 1 coin = ₹1.' }, { title: 'Use them on your next order.' }]} />
        <Sloth>Earn lazy. Spend lazy.</Sloth>
        <Actions>
          <Btn to="/products">Shop now</Btn>
          {r.enabled && isLoggedIn && <Btn to="/profile?tab=coins" ghost>My TO Coins</Btn>}
          {r.enabled && !isLoggedIn && (
            <button type="button" className="cp-btn cp-btn-ghost" onClick={() => openLoginModal('sign-up')}>
              Create account
            </button>
          )}
        </Actions>
      </Section>
      {r.enabled && (
        <Section title="The rules">
          <Bullets
            items={[
              ...(r.welcomeCoins > 0 ? [`Complete your profile (name, email, mobile number and address) and get ${r.welcomeCoins} TO Coins once.`] : []),
              `You earn ${r.earnPercent}% of the order value before GST and delivery, after any discount.`,
              `You can pay up to ${r.redeemCapPercent}% of an order (before GST) with coins. They don’t pay for delivery.`,
              `Coins last ${r.expiryDays} days. The oldest are used first.`,
              'You need to be signed in to earn and use coins. Orders placed without an account don’t earn any.',
              'If an order is cancelled or returned, the coins it earned are taken back and the coins you used are given back.',
              'Coins can’t be turned into cash or moved to another account. Some launch offers don’t earn coins.',
            ]}
          />
        </Section>
      )}
    </PageShell>
  );
}
