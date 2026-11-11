'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Icon from './Icon';
import { useSession } from '@/lib/useSession';
import { getFollows, setFollow } from '@/lib/session';

// States (US-05, US-10): guest → login, default → ask push permission, subscribed.
export default function NotifyButton({ animalId }) {
  const session = useSession();
  const [subscribed, setSubscribed] = useState(false);
  const [msg, setMsg] = useState('Get a browser push when this animal changes stage.');

  useEffect(() => {
    if (session) setSubscribed(getFollows(session.email).includes(animalId));
  }, [session, animalId]);

  async function subscribe() {
    try {
      if ('Notification' in window && Notification.permission !== 'granted') {
        const p = await Notification.requestPermission();
        if (p === 'denied') { setMsg('Notifications are blocked in this browser. Allow them in site settings.'); return; }
      }
    } catch { /* unsupported browser: still save the follow */ }
    setFollow(session.email, animalId, true);
    setSubscribed(true);
    setMsg('You’ll get a push notification at every stage change.');
  }

  function unsubscribe() {
    setFollow(session.email, animalId, false);
    setSubscribed(false);
    setMsg('Get a browser push when this animal changes stage.');
  }

  if (session === undefined) return <div className="notify"><span className="btn btn--primary btn--lg is-loading"><Icon name="bell" size={20} />Notify me on updates</span></div>;

  if (!session) {
    return (
      <div className="notify">
        <Link href={`/login?next=/hewan/${animalId}`} className="btn btn--secondary btn--lg"><Icon name="bell" size={20} />Log in to get notified</Link>
        <span className="caption muted">Only verified donor accounts can subscribe.</span>
      </div>
    );
  }

  return (
    <div className="notify">
      {subscribed ? (
        <div className="row gap-12">
          <span className="btn btn--soft btn--lg"><Icon name="check" size={20} />Subscribed</span>
          <button className="link muted" onClick={unsubscribe}>Unsubscribe</button>
        </div>
      ) : (
        <button className="btn btn--primary btn--lg" onClick={subscribe}><Icon name="bell" size={20} />Notify me on updates</button>
      )}
      <span className="caption muted">{msg}</span>
    </div>
  );
}
