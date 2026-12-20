import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { useProfileProgress, type ProfileStep } from '../../data/coins';
import '../../styles/profile-meter.css';

const STEP: Record<ProfileStep['key'], { label: string; tab: string }> = {
  name: { label: 'Add your name', tab: 'profile' },
  email: { label: 'Confirm your email', tab: 'security' },
  mobile: { label: 'Add mobile number', tab: 'profile' },
  address: { label: 'Add delivery address', tab: 'addresses' },
};

const R = 34;
const LENGTH = 2 * Math.PI * R;
const SHOW_DONE_MS = 8000;
/** Someone who finished long ago (or on another device) doesn't need the message again. */
const RECENT_MS = 10 * 60_000;

const seenKey = (userId: string) => `to_profile_done_${userId}`;
const wasSeen = (userId: string) => {
  try {
    return localStorage.getItem(seenKey(userId)) === '1';
  } catch {
    return false;
  }
};

/** Progress ring in the account header. At 100% it says the coins were added, then goes away for good. */
export default function ProfileMeter({ onStep }: { onStep: (tab: string) => void }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const p = useProfileProgress().data;
  const userId = user?.id ?? '';
  const [hidden, setHidden] = useState(() => wasSeen(userId));
  const [openedAt] = useState(() => Date.now());

  const added = Boolean(p?.addedAt);
  const justAdded = added && !hidden && openedAt - new Date(p!.addedAt!).getTime() < RECENT_MS;

  useEffect(() => {
    if (!justAdded) return;
    void qc.invalidateQueries({ queryKey: ['coins', 'me'] });
    const t = setTimeout(() => {
      try {
        localStorage.setItem(seenKey(userId), '1');
      } catch {
        /* shows once more next time */
      }
      setHidden(true);
    }, SHOW_DONE_MS);
    return () => clearTimeout(t);
  }, [justAdded, qc, userId]);

  if (!p?.enabled || hidden || (added && !justAdded)) return null;
  const left = p.steps.filter((s) => !s.done);

  return (
    <div className={`pm ${justAdded ? 'is-done' : ''}`} role="status">
      <div className="pm-ring" role="img" aria-label={`Profile ${p.percent}% complete`}>
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <circle cx="40" cy="40" r={R} className="pm-track" />
          <circle cx="40" cy="40" r={R} className="pm-fill" strokeDasharray={LENGTH} strokeDashoffset={LENGTH * (1 - p.percent / 100)} />
        </svg>
        <strong>{justAdded ? `+${p.coins}` : `${p.percent}%`}</strong>
      </div>
      <div className="pm-text">
        {justAdded ? (
          <>
            <strong>{p.coins} TO Coins added</strong>
            <span>Your profile is complete. Use them on your next order.</span>
          </>
        ) : p.percent === 100 ? (
          <>
            <strong>Your profile is complete</strong>
            <span>{p.numberUsed ? 'This mobile number has already received its coins.' : 'Your coins are on the way.'}</span>
          </>
        ) : (
          <>
            <strong>Complete your profile, get {p.coins} TO Coins</strong>
            <div className="pm-steps">
              {left.map((s) => (
                <button key={s.key} type="button" onClick={() => onStep(STEP[s.key].tab)}>{STEP[s.key].label}</button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
