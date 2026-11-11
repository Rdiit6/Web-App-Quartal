import Icon from './Icon';
import { STAGES } from '@/lib/data';

export default function StageTimeline({ stage, times }) {
  return (
    <ol className="timeline">
      {STAGES.map((name, i) => {
        const n = i + 1;
        const state = n < stage || stage >= 7 ? 'done' : n === stage ? 'current' : 'pending';
        return (
          <li key={name} className={`timeline__step is-${state}`}>
            <div className="timeline__track">
              <span className={`timeline__line ${i === 0 ? 'is-hidden' : n <= stage ? 'is-on' : ''}`} />
              <span className="timeline__marker">
                {state === 'done' ? <Icon name="check" size={18} /> : n}
              </span>
              <span className={`timeline__line ${i === 6 ? 'is-hidden' : n < stage ? 'is-on' : ''}`} />
            </div>
            <span className="timeline__name">{name}</span>
            <span className="timeline__time">
              {state === 'done' ? `${times[i] || '—'} WIB` : state === 'current' ? 'In progress' : 'Pending'}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
