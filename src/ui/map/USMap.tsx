import { memo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { CALLOUT_STATES, INNER_BORDERS, LABEL_OFFSET, MAP_HEIGHT, MAP_WIDTH, OUTLINE, SHAPE_BY_CODE, STATE_SHAPES } from './geo';
import { STATE_BY_CODE } from '../../data/states';
import { Icon } from '../components/Icon';
import type { IconName } from '../../data/icons';
import { EMPTY, inkOn } from '../colors';

/** A per-state marker: a data icon, or a "called" check. */
export type MapMarker = IconName | 'check';

interface Props {
  fills: Record<string, string>;
  selected?: string | null;
  dimmed?: Set<string>;
  onSelect?: (code: string) => void;
  tooltip?: (code: string) => ReactNode;
  showLabels?: boolean;
  markers?: Record<string, MapMarker>;
  /** States that should flash briefly (e.g. just called on election night). */
  flash?: Set<string>;
  /** Extra SVG definitions (patterns referenced by fills as url(#id)). */
  defs?: ReactNode;
  /** Show the callout column for small north-eastern states. */
  callouts?: boolean;
  className?: string;
}

const CALLOUT_X = MAP_WIDTH + 14;
const CALLOUT_Y0 = 132;
const CALLOUT_STEP = 27;
const VIEW_W = MAP_WIDTH + 100;

const StatePath = memo(function StatePath({
  code,
  d,
  fill,
  dim,
  flash,
  interactive,
  onSelect,
  onHover,
}: {
  code: string;
  d: string;
  fill: string;
  dim: boolean;
  flash: boolean;
  interactive: boolean;
  onSelect?: (c: string) => void;
  onHover: (c: string | null, e?: React.MouseEvent) => void;
}) {
  return (
    <path
      className={`state${dim ? ' dim' : ''}${flash ? ' flash' : ''}${interactive ? ' interactive' : ''}`}
      d={d}
      style={{ fill }}
      onClick={() => onSelect?.(code)}
      onMouseMove={(e) => onHover(code, e)}
      onMouseLeave={() => onHover(null)}
    />
  );
});

function Marker({ x, y, kind }: { x: number; y: number; kind: MapMarker }) {
  return (
    <g className={`map-marker${kind === 'check' ? ' check' : ''}`} transform={`translate(${x},${y})`} pointerEvents="none">
      <circle r={8.5} />
      {kind === 'check' ? <Check x={-5.5} y={-5.5} width={11} height={11} strokeWidth={3} /> : <Icon name={kind} x={-5.5} y={-5.5} width={11} height={11} strokeWidth={2.2} />}
    </g>
  );
}

export function USMap({ fills, selected, dimmed, onSelect, tooltip, showLabels = true, markers, flash, defs, callouts = true, className = '' }: Props) {
  const [hover, setHover] = useState<{ code: string; x: number; y: number } | null>(null);
  const onHover = (code: string | null, e?: React.MouseEvent) => setHover(code && e ? { code, x: e.clientX, y: e.clientY } : null);
  const fillOf = (code: string) => fills[code] ?? EMPTY;
  const hovered = hover ? SHAPE_BY_CODE[hover.code] : null;
  const sel = selected ? SHAPE_BY_CODE[selected] : null;
  const interactive = !!onSelect;

  return (
    <>
      <svg className={`usmap ${className}`} viewBox={`0 0 ${callouts ? VIEW_W : MAP_WIDTH} ${MAP_HEIGHT}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Map of the United States">
        {defs && <defs>{defs}</defs>}
        <g>
          {STATE_SHAPES.map((s) => (
            <StatePath key={s.code} code={s.code} d={s.d} fill={fillOf(s.code)} dim={!!dimmed?.has(s.code)} flash={!!flash?.has(s.code)} interactive={interactive} onSelect={onSelect} onHover={onHover} />
          ))}
        </g>
        <path className="map-borders" d={INNER_BORDERS} />
        <path className="map-outline" d={OUTLINE} />
        {hovered && hovered.code !== selected && <path className="state-hover" d={hovered.d} />}
        {sel && <path className="state-selected" d={sel.d} />}

        {showLabels && (
          <g className="map-labels" pointerEvents="none">
            {STATE_SHAPES.filter((s) => !CALLOUT_STATES.includes(s.code)).map((s) => {
              const off = LABEL_OFFSET[s.code] ?? [0, 0];
              const small = s.area < 2500;
              const ink = inkOn(fillOf(s.code));
              const x = s.centroid[0] + off[0];
              const y = s.centroid[1] + off[1];
              return (
                <text key={s.code} className={`label${ink === '#ffffff' ? '' : ' dark'}`} x={x} y={y}>
                  {s.code}
                  {!small && (
                    <tspan className="ev" x={x} dy="11">
                      {STATE_BY_CODE[s.code].ev}
                    </tspan>
                  )}
                </text>
              );
            })}
          </g>
        )}

        {markers && (
          <g>
            {Object.entries(markers).map(([code, kind]) => {
              const s = SHAPE_BY_CODE[code];
              if (!s) return null;
              const ci = CALLOUT_STATES.indexOf(code);
              if (ci >= 0 && callouts) return <Marker key={code} x={CALLOUT_X + 73} y={CALLOUT_Y0 + ci * CALLOUT_STEP + 10} kind={kind} />;
              const off = LABEL_OFFSET[code] ?? [0, 0];
              return <Marker key={code} x={s.centroid[0] + off[0]} y={s.centroid[1] + off[1] - (s.area < 2500 ? 14 : 20)} kind={kind} />;
            })}
          </g>
        )}

        {callouts && (
          <g className="callouts">
            {CALLOUT_STATES.map((code, i) => {
              const s = SHAPE_BY_CODE[code];
              const y = CALLOUT_Y0 + i * CALLOUT_STEP;
              const fill = fillOf(code);
              const ink = inkOn(fill);
              return (
                <g
                  key={code}
                  className={`callout${selected === code ? ' selected' : ''}${hover?.code === code ? ' hover' : ''}${dimmed?.has(code) ? ' dim' : ''}${flash?.has(code) ? ' flash' : ''}`}
                  onClick={() => onSelect?.(code)}
                  onMouseMove={(e) => onHover(code, e)}
                  onMouseLeave={() => onHover(null)}
                  style={{ cursor: interactive ? 'pointer' : 'default' }}
                >
                  {s && <path className="leader" d={`M${s.centroid[0]},${s.centroid[1]} L${CALLOUT_X - 6},${y + 10.5} L${CALLOUT_X},${y + 10.5}`} />}
                  <rect x={CALLOUT_X} y={y} width={60} height={21} rx={3} style={{ fill }} />
                  <text x={CALLOUT_X + 8} y={y + 14.5} style={{ fill: ink }}>
                    {code}
                  </text>
                  <text className="ev" x={CALLOUT_X + 53} y={y + 14.5} textAnchor="end" style={{ fill: ink }}>
                    {STATE_BY_CODE[code].ev}
                  </text>
                </g>
              );
            })}
          </g>
        )}
      </svg>
      {hover &&
        tooltip &&
        createPortal(
          <div className="tooltip" style={{ left: Math.min(hover.x + 18, window.innerWidth - 300), top: Math.min(hover.y + 14, window.innerHeight - 230) }}>
            {tooltip(hover.code)}
          </div>,
          document.body,
        )}
    </>
  );
}

/** Diagonal hatch pattern in a candidate's color, used for "leading but not called" states. */
export function HatchPattern({ id, color, base = '#1b2332' }: { id: string; color: string; base?: string }) {
  return (
    <pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="7" height="7" fill={base} />
      <rect width="3" height="7" fill={color} opacity="0.75" />
    </pattern>
  );
}
