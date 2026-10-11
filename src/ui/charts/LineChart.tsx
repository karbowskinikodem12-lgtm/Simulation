import { useState } from 'react';
import { useWidth } from '../components/common';

export interface Series {
  id: string;
  label: string;
  color: string;
  values: number[]; // y per x index
}

interface Props {
  series: Series[];
  xLabels?: (i: number) => string;
  height?: number;
  yMin?: number;
  yMax?: number;
  yFormat?: (v: number) => string;
  markers?: { x: number; label: string }[];
  refLine?: number;
  refLabel?: string;
  /** Translucent wash under each line (best for one or two series). */
  area?: boolean;
  /** Legend row above the plot. Defaults to on for two or more series. */
  legend?: boolean;
}

const PAD = { l: 40, r: 56, t: 14, b: 24 };

function niceTicks(lo: number, hi: number, count = 4): number[] {
  const span = hi - lo || 1;
  const raw = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v * 1000) / 1000);
  return out;
}

/** Responsive SVG line chart: hairline grid, direct end labels, crosshair tooltip. */
export function LineChart({ series, xLabels, height = 200, yMin, yMax, yFormat = (v) => v.toFixed(0), markers = [], refLine, refLabel, area = false, legend }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = Math.max(...series.map((s) => s.values.length), 1);
  const all = series.flatMap((s) => s.values).filter((v) => Number.isFinite(v));
  const dataLo = all.length ? Math.min(...all) : 0;
  const dataHi = all.length ? Math.max(...all) : 1;
  const lo = yMin ?? Math.floor(dataLo - Math.max(1, (dataHi - dataLo) * 0.15));
  const hi = yMax ?? Math.ceil(dataHi + Math.max(1, (dataHi - dataLo) * 0.15));
  const showLegend = legend ?? series.length >= 2;
  const w = Math.max(120, width);
  const iw = w - PAD.l - PAD.r;
  const ih = height - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => PAD.t + ih - ((v - lo) / (hi - lo || 1)) * ih;
  const yTicks = niceTicks(lo, hi);
  const xTickCount = Math.min(n, Math.max(2, Math.floor(iw / 110)));
  const xTicks = [...new Set(Array.from({ length: xTickCount }, (_, i) => Math.round((i * (n - 1)) / Math.max(1, xTickCount - 1))))];

  // Direct end labels only when they do not collide; otherwise the legend and tooltip carry identity.
  const ends = series
    .filter((s) => s.values.length)
    .map((s) => ({ s, v: s.values[s.values.length - 1], py: y(s.values[s.values.length - 1]) }))
    .sort((a, b) => a.py - b.py);
  const labelsFit = ends.every((e, i) => i === 0 || e.py - ends[i - 1].py >= 13);

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    const px = e.clientX - r.left - PAD.l;
    setHover(Math.max(0, Math.min(n - 1, Math.round((px / iw) * (n - 1)))));
  };

  return (
    <div className="chart" ref={ref}>
      {showLegend && (
        <div className="chart-legend">
          {series.map((s) => (
            <span key={s.id} className="legend-item">
              <span className="legend-key" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      )}
      <div style={{ position: 'relative' }}>
        {width > 0 && (
          <svg width={w} height={height} onMouseMove={onMove} onMouseLeave={() => setHover(null)} style={{ display: 'block' }}>
            {yTicks.map((t) => (
              <g key={t}>
                <line className="grid" x1={PAD.l} x2={w - PAD.r} y1={y(t)} y2={y(t)} />
                <text className="axis" x={PAD.l - 8} y={y(t) + 3.5} textAnchor="end">
                  {yFormat(t)}
                </text>
              </g>
            ))}
            {xLabels &&
              xTicks.map((i, k) => (
                <text key={i} className="axis" x={x(i)} y={height - 6} textAnchor={k === 0 ? 'start' : k === xTicks.length - 1 ? 'end' : 'middle'}>
                  {xLabels(i)}
                </text>
              ))}
            {markers.map((m) => (
              <g key={m.label + m.x} className="chart-marker">
                <line x1={x(m.x)} x2={x(m.x)} y1={PAD.t} y2={PAD.t + ih} />
                <rect x={x(m.x) - 10} y={PAD.t - 1} width={20} height={13} rx={2} />
                <text x={x(m.x)} y={PAD.t + 9} textAnchor="middle">
                  {m.label}
                </text>
              </g>
            ))}
            {refLine !== undefined && refLine >= lo && refLine <= hi && (
              <g className="chart-ref">
                <line x1={PAD.l} x2={w - PAD.r} y1={y(refLine)} y2={y(refLine)} />
                {refLabel && (
                  <text x={w - PAD.r + 6} y={y(refLine) + 3.5}>
                    {refLabel}
                  </text>
                )}
              </g>
            )}
            {area &&
              series.map((s) =>
                s.values.length > 1 ? (
                  <path
                    key={`a-${s.id}`}
                    d={`${s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}L${x(s.values.length - 1).toFixed(1)},${(PAD.t + ih).toFixed(1)}L${x(0).toFixed(1)},${(PAD.t + ih).toFixed(1)}Z`}
                    fill={s.color}
                    opacity={0.1}
                  />
                ) : null,
              )}
            {series.map((s) => (
              <path
                key={s.id}
                className="chart-line"
                d={s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')}
                stroke={s.color}
              />
            ))}
            {ends.map(({ s, v, py }) => (
              <g key={`e-${s.id}`}>
                <circle className="chart-dot" cx={x(s.values.length - 1)} cy={py} r={4} fill={s.color} />
                {labelsFit && hover === null && (
                  <text className="chart-end" x={x(s.values.length - 1) + 9} y={py + 3.5}>
                    {yFormat(v)}
                  </text>
                )}
              </g>
            ))}
            {hover !== null && (
              <g>
                <line className="crosshair" x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} />
                {series.map((s) => s.values[hover] !== undefined && <circle key={s.id} className="chart-dot" cx={x(hover)} cy={y(s.values[hover])} r={4} fill={s.color} />)}
              </g>
            )}
          </svg>
        )}
        {hover !== null && (
          <div className="tooltip inline" style={{ left: Math.max(0, Math.min(x(hover) + 14, w - 210)), top: 4, minWidth: 180 }}>
            <div className="tt-head">
              <span className="muted">{xLabels?.(hover) ?? hover}</span>
            </div>
            {[...series]
              .sort((a, b) => (b.values[hover] ?? 0) - (a.values[hover] ?? 0))
              .map((s) => (
                <div key={s.id} className="tt-row">
                  <span className="row ellipsis">
                    <span className="legend-key" style={{ background: s.color }} />
                    <span className="ellipsis">{s.label}</span>
                  </span>
                  <b className="mono">{s.values[hover] !== undefined ? yFormat(s.values[hover]) : '–'}</b>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Minimal trend line with an emphasized last point. */
export function Sparkline({ values, color, width = 80, height = 22 }: { values: number[]; color: string; width?: number; height?: number }) {
  if (values.length < 2) return <svg width={width} height={height} />;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const x = (i: number) => 2 + (i / (values.length - 1)) * (width - 6);
  const y = (v: number) => height - 3 - ((v - lo) / (hi - lo || 1)) * (height - 6);
  const last = values.length - 1;
  return (
    <svg width={width} height={height} className="sparkline">
      <path d={values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />
      <circle cx={x(last)} cy={y(values[last])} r={2.5} fill={color} />
    </svg>
  );
}
