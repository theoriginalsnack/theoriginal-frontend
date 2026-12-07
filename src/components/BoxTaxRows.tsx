import { useShop } from '../context/ShopContext';
import { TO_BOX_SIZE } from '../lib/toBox';
import { inr } from '../lib/format';

/** TO Box saving + GST rows, shared by the bag drawer, cart page and checkout. */
export function BoxTaxRows({ rowClass }: { rowClass: string }) {
  const { boxDiscount, gst } = useShop();
  return (
    <>
      {boxDiscount > 0 && (
        <div className={`${rowClass} savings`}><span>TO Box (10% off)</span><span>−{inr(boxDiscount)}</span></div>
      )}
      <div className={rowClass}><span>GST (5%)</span><span>{inr(gst)}</span></div>
    </>
  );
}

export function BoxNudge() {
  const { packs, boxDiscount } = useShop();
  if (!packs) return null;
  const left = (TO_BOX_SIZE - (packs % TO_BOX_SIZE)) % TO_BOX_SIZE;
  const text = boxDiscount > 0
    ? `TO Box applied. You saved ${inr(boxDiscount)}.${left ? ` Add ${left} more for another box.` : ''}`
    : `Pick ${left} more pack${left === 1 ? '' : 's'} to unlock your TO Box (10% off).`;
  return <p className="cp-box-nudge">{text}</p>;
}
