import { useState } from 'react';
import { PageShell, Hero, Section, Steps, Table, Small, Sloth, Btn, Actions } from '../components/content/Blocks';
import { inr } from '../lib/format';

/** Proposed rule (doc §11): 5% of the order value, rounded down to a whole coin. Not live yet. */
const coinsFor = (amount: number) => Math.floor(amount * 0.05);

export default function ToCoins() {
  const [amount, setAmount] = useState(1000);
  const coins = coinsFor(amount);
  return (
    <PageShell title="TO Coins | Eat. Earn. Repeat. | The Original" description="Earn TO Coins on every order and use them on your next one. 1 coin is worth ₹1. See what you would earn.">
      <Hero eyebrow="TO Coins · Coming soon" title="Eat. Earn. Repeat." sub="Every order earns you TO Coins. 1 coin = ₹1. Use them on your next order." />
      <Section>
        <div className="cp-panel">
          <label className="cp-q-label" htmlFor="coin-amount">Order value: {inr(amount)}</label>
          <input
            id="coin-amount"
            type="range"
            min={300}
            max={3000}
            step={50}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            style={{ width: '100%', marginTop: 12 }}
          />
          <p className="cp-callout" aria-live="polite">
            Order {inr(amount)} → you earn {coins} TO Coins. That’s worth {inr(coins)} off your next order.
          </p>
          <Small>Proposed: 5% back, usable on a later order. Final rules shown at launch.</Small>
        </div>
        <Table
          head={['Order value', 'Coins earned', 'Worth on next order']}
          rows={[300, 600, 1000, 1500, 2000, 3000].map((v) => [inr(v), String(coinsFor(v)), inr(coinsFor(v))])}
        />
      </Section>
      <Section title="How it works" tone="paper">
        <Steps items={[{ title: 'Order any grade and pack.' }, { title: 'Earn TO Coins on your order. 1 coin = ₹1.' }, { title: 'Use them on your next order.' }]} />
        <Sloth>Earn lazy. Spend lazy. 🦥</Sloth>
        <Actions>
          <Btn to="/products">Shop now</Btn>
          <Btn to="/pack-calculator" ghost>Back to pick your pack</Btn>
        </Actions>
      </Section>
    </PageShell>
  );
}
