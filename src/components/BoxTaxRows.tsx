import '../styles/settings.css';
import { useShop } from '../context/ShopContext';
import { TO_BOX_SIZE } from '../lib/toBox';
import { inr } from '../lib/format';

/** TO Box saving + GST (added on top only when prices exclude GST), shared by the bag drawer, cart page and checkout. */
export function BoxTaxRows({ rowClass }: { rowClass: string }) {
  const { boxDiscount, gst, gstIncluded, gstRate } = useShop();
  return (
    <>
      {boxDiscount > 0 && (
        <div className={`${rowClass} savings`}><span>TO Box (10% off)</span><span>−{inr(boxDiscount)}</span></div>
      )}
      {!gstIncluded && gst > 0 && <div className={rowClass}><span>GST ({gstRate}%)</span><span>{inr(gst)}</span></div>}
    </>
  );
}

/** Under the total when prices include GST: "Includes ₹102 GST". */
export function GstIncludedNote() {
  const { gst, gstIncluded } = useShop();
  if (!gstIncluded || gst <= 0) return null;
  return <p className="cart-gst-note">Includes {inr(gst)} GST</p>;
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
  const { packs, boxDiscount } = useShop();
  if (!packs) return null;
  const left = (TO_BOX_SIZE - (packs % TO_BOX_SIZE)) % TO_BOX_SIZE;
  const text = boxDiscount > 0
    ? `TO Box applied. You saved ${inr(boxDiscount)}.${left ? ` Add ${left} more for another box.` : ''}`
    : `Pick ${left} more pack${left === 1 ? '' : 's'} to unlock your TO Box (10% off).`;
  return <p className="cp-box-nudge">{text}</p>;
}
