import Icon from './Icon';
import { STAGES } from '@/lib/data';

export function Chip({ children, tone = 'neutral', dot, icon, large, className = '' }) {
  return (
    <span className={`chip chip--${tone} ${large ? 'chip--lg' : ''} ${className}`}>
      {dot && <span className="chip__dot" />}
      {icon && <Icon name={icon} size={14} />}
      {children}
    </span>
  );
}

export function Logo({ sub, onDark, markOnly, size = 34 }) {
  return (
    <span className={`logo ${onDark ? 'logo--dark' : ''}`}>
      <span className="logo__mark" style={{ width: size, height: size }}>
        <Icon name="moon" size={Math.round(size * 0.55)} />
      </span>
      {!markOnly && (
        <span className="logo__text">
          <span className="logo__name">Quartal</span>
          {sub && <span className="logo__sub">{sub}</span>}
        </span>
      )}
    </span>
  );
}

export function stageTone(stage) {
  return stage >= 7 ? 'success' : stage === 1 ? 'info' : 'warning';
}

export function StageProgress({ stage, height = 6 }) {
  const done = stage >= STAGES.length;
  return (
    <div className="seg" role="progressbar" aria-valuemin={0} aria-valuemax={7} aria-valuenow={stage} aria-label={`Stage ${stage} of 7`}>
      {STAGES.map((s, i) => (
        <span key={s} style={{ height }} className={`seg__item ${i < stage ? (done ? 'is-success' : 'is-on') : ''}`} />
      ))}
    </div>
  );
}

export function Placeholder({ label, icon = 'image', className = '', dark, iconSize = 22, children }) {
  return (
    <div className={`ph ${dark ? 'ph--dark' : ''} ${className}`}>
      <Icon name={icon} size={iconSize} className="ph__icon" />
      {label && <span className="ph__label">{label}</span>}
      {children}
    </div>
  );
}

export function Avatar({ name, size = 32 }) {
  const initials = name.replace(/^H\.\s*/, '').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return <span className="avatar" style={{ width: size, height: size, fontSize: size >= 40 ? 14 : 12 }}>{initials}</span>;
}

export function IconTile({ icon, size = 40, tone = 'primary', round, solid }) {
  return (
    <span className={`tile tile--${tone} ${solid ? 'tile--solid' : ''} ${round ? 'tile--round' : ''}`} style={{ width: size, height: size }}>
      <Icon name={icon} size={Math.round(size * 0.5)} />
    </span>
  );
}

export function Alert({ tone = 'info', title, children, action }) {
  const icon = tone === 'success' ? 'checkCircle' : tone === 'info' ? 'info' : 'alert';
  return (
    <div className={`alert alert--${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon name={icon} size={18} />
      <div className="alert__body">
        <strong>{title}</strong>
        {children && <span>{children}</span>}
      </div>
      {action}
    </div>
  );
}
