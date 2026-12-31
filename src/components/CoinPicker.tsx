import { useState } from 'react';
import { inr } from '../lib/format';

/** Choose how many TO Coins to spend: any whole number from 0 to `max`. 1 coin = ₹1. */
export default function CoinPicker({ balance, max, value, payable, onChange }: { balance: number; max: number; value: number; payable: number; onChange: (n: number) => void }) {
  // What is being typed, so the box can be empty for a moment.
  const [text, setText] = useState<string | null>(null);
  const set = (n: number) => { setText(null); onChange(n); };
  const tip = max < balance
    ? `Our tip: use ${max} now, keep ${balance - max} for your next order.`
    : `Our tip: use all ${max} and pay ${inr(payable - max)} for your items.`;
  return (
    <div className="co-pick">
      <div className="co-pick-head">
        <label htmlFor="co-coins-n"><strong>Use my TO Coins</strong><small>You have {balance}. Up to {max} on this order.</small></label>
        <input
          id="co-coins-n" type="text" inputMode="numeric" autoComplete="off" value={text ?? String(value)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 7);
            const n = Math.min(max, Number(digits));
            setText(digits === '' ? '' : String(n));
            onChange(n);
          }}
          onBlur={() => setText(null)}
        />
      </div>
      <input
        type="range" className="co-range" min={0} max={max} step={1} value={value} aria-label="TO Coins to use"
        style={{ backgroundSize: `${(value / max) * 100}% 100%` }} onChange={(e) => set(Number(e.target.value))}
      />
      <p className="co-pick-tip">
        {value === max ? `${max} coins used. You save ${inr(max)}.` : tip}
        <button type="button" onClick={() => set(value === max ? 0 : max)}>{value === max ? 'Remove' : `Use ${max}`}</button>
      </p>
    </div>
  );
}
