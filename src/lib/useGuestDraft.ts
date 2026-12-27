import { useEffect, useState } from 'react';
import { loadGuestDraft, saveGuestDraft, type GuestDetails } from './guestDetails';

/** Guest checkout details that survive a round trip to the payment page and back in the same tab. */
export function useGuestDraft() {
  const state = useState<GuestDetails>(loadGuestDraft);
  const [guest] = state;
  useEffect(() => saveGuestDraft(guest), [guest]);
  return state;
}
