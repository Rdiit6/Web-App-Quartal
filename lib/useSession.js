'use client';
import { useEffect, useState } from 'react';
import { getSession, onSessionChange } from './session';

// Returns undefined while loading (server render), null when logged out, or the session.
export function useSession() {
  const [session, set] = useState(undefined);
  useEffect(() => {
    const update = () => set(getSession());
    update();
    return onSessionChange(update);
  }, []);
  return session;
}
