import { useEffect, useRef } from 'react';
import { inr } from '../lib/format';

/** Shown once when a coupon goes through. A native dialog: focus stays inside and Esc closes it. */
export default function CouponPopup({ code, saving, coinsRemoved, onClose }: { code: string; saving: number; coinsRemoved: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className="cpn" aria-labelledby="cpn-title" onClose={onClose} onClick={(e) => e.target === e.currentTarget && ref.current?.close()}>
      <div className="cpn-body">
        <div className="cpn-ticket">
          <span>{code}</span>
          <strong>{inr(saving)} off</strong>
        </div>
        <h2 id="cpn-title">Congratulations!</h2>
        <p>Your coupon is applied. You save {inr(saving)} on this order.</p>
        {coinsRemoved && <p className="cpn-note">Your TO Coins stay in your account, as a coupon and coins can’t be used together.</p>}
        <button type="button" className="btn-primary" autoFocus onClick={() => ref.current?.close()}>Continue</button>
      </div>
    </dialog>
  );
}
