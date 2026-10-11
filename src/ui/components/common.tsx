import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDownRight, ArrowUpRight, CircleAlert, CircleCheck, Info, Minus, X } from 'lucide-react';
import type { Candidate } from '../../engine/types';
import { PARTIES } from '../../data/parties';
import { alpha } from '../colors';
import { loc } from '../../i18n';
import { useGame } from '../../store/gameStore';

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

/** Candidate portrait placeholder: a party-colored ring around a monogram and silhouette. */
export function Avatar({ name, color, size = 40, ring = true }: { name: string; color: string; size?: number; ring?: boolean }) {
  const ringW = size >= 72 ? 3 : 2;
  return (
    <div
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        background: `linear-gradient(180deg, ${alpha(color, 0.34)}, ${alpha(color, 0.1)})`,
        boxShadow: ring ? `inset 0 0 0 ${ringW}px ${color}` : `inset 0 0 0 1px ${alpha(color, 0.5)}`,
      }}
    >
      <svg className="avatar-silhouette" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="16" r="7" fill={alpha(color, 0.28)} />
        <path d="M5 41c1.5-9 7.5-13.5 15-13.5S33.5 32 35 41z" fill={alpha(color, 0.28)} />
      </svg>
      <span>{initials(name) || '?'}</span>
    </div>
  );
}

export function PartyTag({ c }: { c: Pick<Candidate, 'party' | 'color'> }) {
  const lang = useGame((s) => s.lang);
  return (
    <span className="tag party-tag">
      <span className="dot" style={{ background: c.color }} />
      {loc(PARTIES[c.party].short, lang)}
    </span>
  );
}

export function Modal({ children, wide, xl, onClose, className = '' }: { children: ReactNode; wide?: boolean; xl?: boolean; onClose?: () => void; className?: string }) {
  // Register once and read the latest callback from a ref: re-registering on every render can
  // drop the very keydown that triggered a synchronous store update elsewhere.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current?.();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  // Portal to <body> so fixed positioning is never trapped by a transformed ancestor.
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal${wide ? ' wide' : ''}${xl ? ' xl' : ''} ${className}`} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function CloseButton({ onClick, title }: { onClick: () => void; title?: string }) {
  return (
    <button className="btn ghost icon sm" onClick={onClick} title={title} aria-label={title ?? 'Close'}>
      <X />
    </button>
  );
}

export function Toasts() {
  const toasts = useGame((s) => s.toasts);
  const lang = useGame((s) => s.lang);
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          {t.kind === 'ok' ? <CircleCheck /> : t.kind === 'err' ? <CircleAlert /> : <Info />}
          <span>{loc(t.text, lang)}</span>
        </div>
      ))}
    </div>
  );
}

export function StatBar({ label, value, color = 'var(--text-2)' }: { label: string; value: number; color?: string }) {
  return (
    <div className="col" style={{ gap: 5 }}>
      <div className="spread tiny">
        <span className="muted">{label}</span>
        <span className="mono text-2">{Math.round(value)}</span>
      </div>
      <div className="meter">
        <div style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

/** Element width tracking for responsive SVG charts. */
export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver((entries) => setW(entries[0].contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}


/** Smoothly animated number. */
export function AnimatedNumber({ value, digits = 0, suffix = '' }: { value: number; digits?: number; suffix?: string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 600);
      const e = 1 - Math.pow(1 - k, 3);
      const v = a + (value - a) * e;
      setShown(v);
      from.current = v;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return (
    <>
      {shown.toFixed(digits)}
      {suffix}
    </>
  );
}

/** Signed change with a direction arrow. `goodWhenUp` flips the color logic for "lower is better" metrics. */
export function Delta({ v, digits = 1, suffix = '', goodWhenUp = true }: { v: number; digits?: number; suffix?: string; goodWhenUp?: boolean }) {
  if (Math.abs(v) < Math.pow(10, -digits) / 2) {
    return (
      <span className="delta muted">
        <Minus size={12} />0{suffix}
      </span>
    );
  }
  const up = v > 0;
  return (
    <span className={`delta ${up === goodWhenUp ? 'good' : 'bad'}`}>
      {up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
      {Math.abs(v).toFixed(digits)}
      {suffix}
    </span>
  );
}

/** Label / value pair used across dashboards. */
export function Kpi({ label, value, sub, tone }: { label: ReactNode; value: ReactNode; sub?: ReactNode; tone?: 'good' | 'bad' | 'warn' }) {
  return (
    <div className="kpi">
      <div className="kpi-label">{label}</div>
      <div className={`kpi-value${tone ? ` ${tone}` : ''}`}>{value}</div>
      {sub !== undefined && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}
