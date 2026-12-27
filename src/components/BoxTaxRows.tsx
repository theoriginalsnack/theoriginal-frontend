import '../styles/settings.css';
import { useShop } from '../context/ShopContext';
import { boxProgress } from '../lib/toBox';
import { formatBoxWeight } from '../config/box.config';
import { inr } from '../lib/format';

/** TO Box saving + GST (added on top only when prices exclude GST), shared by the bag drawer, cart page and checkout. */
export function BoxTaxRows({ rowClass, gstAmount }: { rowClass: string; /** GST after TO Coins (checkout). */ gstAmount?: number }) {
  const { boxDiscount, boxRate, gst: bagGst, gstIncluded } = useShop();
  const gst = gstAmount ?? bagGst;
  return (
    <>
      {boxDiscount > 0 && (
        <div className={`${rowClass} savings`}><span>TO Box ({Math.round(boxRate * 100)}% off)</span><span>−{inr(boxDiscount)}</span></div>
      )}
      {!gstIncluded && gst > 0 && <div className={rowClass}><span>GST</span><span>{inr(gst)}</span></div>}
    </>
  );
}

/** Under the total when prices include GST: "Inc. GST". */
export function GstIncludedNote() {
  const { gstIncluded } = useShop();
  if (!gstIncluded) return null;
  return <p className="cart-gst-note">Inc. GST</p>;
}

/** Delivery row value for the bag and cart (checkout shows the live quote instead). */
export function deliveryLabel(freeDelivery: boolean) {
  return freeDelivery ? 'Free' : 'At checkout';
}

/** "Add ₹X more for free delivery." when the bag is below the admin threshold. */
export function FreeDeliveryNudge() {
  const { toFreeDelivery, cartCount } = useShop();
  if (!cartCount || toFreeDelivery <= 0) return null;
  return <p className="cp-box-nudge">Add {inr(toFreeDelivery)} more for free delivery.</p>;
}

export function BoxNudge() {
  const { packs, bagGrams, boxDiscount } = useShop();
  if (!packs) return null;
  const { nextRate, overGrams } = boxProgress(bagGrams);
  const more = nextRate ? ` Go over ${formatBoxWeight(overGrams)} for ${Math.round(nextRate * 100)}% off.` : '';
  const text = boxDiscount > 0 ? `TO Box applied. You saved ${inr(boxDiscount)}.${more}` : `TO Box: 5% off up to 2 kg, 10% over 2 kg, 15% over 5 kg.`;
  return <p className="cp-box-nudge">{text}</p>;
}
