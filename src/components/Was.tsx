import { inr, percentOff } from '../lib/format';
import '../styles/was.css';

/** The price before a discount, crossed out in red, with the % off. Nothing when there is no discount. */
export default function Was({ price, mrp }: { price: number; mrp: number }) {
  const off = percentOff(price, mrp);
  if (!(mrp > price)) return null;
  return (
    <span className="was">
      <s><span className="was-sr">Before discount </span>{inr(mrp)}</s>
      {off > 0 && <b>{off}% off</b>}
    </span>
  );
}
