// Hand-built SVG/HTML charts for the wrap-up. Colors were checked with the dataviz palette
// validator against the card surface (#ffffff): the three phase colors pass CVD and
// normal-vision separation; gold sits under 3:1, so its figures are always printed beside it.

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { Phase } from '../db';
import { PHASE_LABEL } from '../lib/calc';
import { formatDay, formatShort, fromISO } from '../lib/dates';
import { formatINR, formatINRShort } from '../lib/money';
import type { DayTotal } from '../lib/wrapup';
import { CHART } from '../lib/chartColors';


function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/* ---------- Meter: one ratio against a limit ---------- */

export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const ratio = max > 0 ? value / max : 0;
  const over = ratio > 1;
  return (
    <div className="viz-meter" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
      <motion.div
        className="viz-meter-fill"
        style={{ background: over ? CHART.over : CHART.accent }}
        initial={{ width: 0 }}
        whileInView={{ width: `${Math.min(ratio, 1) * 100}%` }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

/* ---------- Ranked bars: compare parts, largest first, one hue ---------- */

export interface RankedDetail {
  key: string;
  title: string;
  sub: string;
  value: number;
}

export interface RankedRow {
  key: string;
  label: string;
  icon?: React.ReactNode;
  value: number;
  share: number;
  /** When given, tapping the row opens a list of what makes up its total. */
  details?: RankedDetail[];
  /** Optional split of the details by type; shown instead of the flat list when there are named types. */
  groups?: RankedGroup[];
}

export interface RankedGroup {
  key: string;
  label: string;
  icon?: React.ReactNode;
  value: number;
  items: RankedDetail[];
}

export function RankedBars({ rows }: { rows: RankedRow[] }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className="ranked">
      {rows.map((r, i) => {
        const expandable = Boolean(r.details?.length);
        const isOpen = open === r.key;
        const head = (
          <>
            <span className="ranked-name">
              {r.icon}
              {r.label}
              {expandable && <span className={`chev ${isOpen ? 'open' : ''}`} aria-hidden="true" />}
            </span>
            <span className="ranked-figs">
              <b>{formatINR(r.value)}</b>
              <small>{Math.round(r.share * 100)}%</small>
            </span>
            <span className="ranked-track">
              <motion.span
                className="ranked-bar"
                style={{ background: CHART.accent }}
                initial={{ width: 0 }}
                whileInView={{ width: `${(r.value / max) * 100}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
              />
            </span>
          </>
        );
        const label = `${r.label}: ${formatINR(r.value)}, ${Math.round(r.share * 100)}%`;
        return (
          <li key={r.key}>
            {expandable ? (
              <button
                type="button"
                className="ranked-row as-button"
                aria-expanded={isOpen}
                aria-label={`${label}. ${isOpen ? 'Hide' : 'Show'} ${r.details!.length} spend${r.details!.length === 1 ? '' : 's'}`}
                onClick={() => setOpen(isOpen ? null : r.key)}
              >
                {head}
              </button>
            ) : (
              <div className="ranked-row" tabIndex={0} aria-label={label}>
                {head}
              </div>
            )}
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.ul
                  className="ranked-details"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {r.groups && r.groups.some((g) => g.key !== '') ? (
                    r.groups.map((g) => (
                      <li key={g.key} className="rd-group">
                        <div className="rd-group-head">
                          <span className="rd-group-name">
                            {g.icon}
                            {g.label}
                          </span>
                          <span className="rd-amt">{formatINR(g.value)}</span>
                        </div>
                        <span className="rd-group-track">
                          <motion.span
                            style={{ background: CHART.accentLight }}
                            initial={{ width: 0 }}
                            animate={{ width: `${(g.value / r.value) * 100}%` }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                          />
                        </span>
                        <ul>
                          {g.items.map((d) => (
                            <li key={d.key}>
                              <span>
                                <b>{d.title}</b>
                                <small>{d.sub}</small>
                              </span>
                              <span className="rd-amt light">{formatINR(d.value)}</span>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))
                  ) : (
                    r.details!.map((d) => (
                      <li key={d.key}>
                        <span>
                          <b>{d.title}</b>
                          <small>{d.sub}</small>
                        </span>
                        <span className="rd-amt">{formatINR(d.value)}</span>
                      </li>
                    ))
                  )}
                </motion.ul>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- Tall segmented bar: one whole split into a few parts ---------- */

const PHASE_ORDER: Phase[] = ['pre', 'during', 'post'];

export function PhaseBar({ totals }: { totals: Record<Phase, number> }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const total = PHASE_ORDER.reduce((s, p) => s + totals[p], 0);
  const parts = PHASE_ORDER.filter((p) => totals[p] > 0);
  if (total === 0) return null;
  const gaps = (parts.length - 1) * 2;

  return (
    <div>
      <div ref={ref} className="seg-bar" role="img" aria-label={parts.map((p) => `${PHASE_LABEL[p]} ${formatINR(totals[p])}`).join(', ')}>
        {parts.map((p, i) => {
          const share = totals[p] / total;
          const px = (width - gaps) * share;
          const text = `${Math.round(share * 100)}%`;
          const fits = px >= text.length * 8 + 14;
          return (
            <motion.div
              key={p}
              className="seg"
              title={`${PHASE_LABEL[p]}: ${formatINR(totals[p])}`}
              style={{ background: CHART.phase[p], color: CHART.phaseText[p], flexGrow: share }}
              initial={{ opacity: 0, scaleX: 0.6 }}
              whileInView={{ opacity: 1, scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            >
              {fits && text}
            </motion.div>
          );
        })}
      </div>
      <ul className="seg-legend">
        {parts.map((p) => (
          <li key={p}>
            <span className="swatch" style={{ background: CHART.phase[p] }} />
            {PHASE_LABEL[p]}
            <b>{formatINR(totals[p])}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Day columns: spend per trip day ---------- */

function niceStep(max: number): number {
  // Aim for ~4 gridlines on clean rupee values.
  const raw = max / 4;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / pow;
  const nice = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10;
  return nice * pow;
}

function tickLabel(paise: number, top: number): string {
  // Full figures under ₹10,000; compact once the axis reaches it.
  return top >= 10_000_00 ? formatINRShort(paise) : formatINR(paise);
}

export function DayColumns({ days, average }: { days: DayTotal[]; average: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  const height = 190;
  const pad = { top: 22, right: 8, bottom: 26, left: 52 };
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = height - pad.top - pad.bottom;

  const maxVal = Math.max(...days.map((d) => d.amount), average, 1);
  const step = niceStep(maxVal);
  const top = Math.ceil(maxVal / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const y = (v: number) => pad.top + innerH - (v / top) * innerH;

  const band = days.length ? innerW / days.length : 0;
  const barW = Math.min(24, Math.max(4, band - 6));
  const maxIdx = days.reduce((best, d, i) => (d.amount > (days[best]?.amount ?? -1) ? i : best), 0);
  const labelEvery = Math.ceil(days.length / Math.max(1, Math.floor(innerW / 44)));

  const r = 4;
  const colPath = (x: number, yTop: number, w: number, h: number) => {
    const rr = Math.min(r, h, w / 2);
    const yb = yTop + h;
    return `M${x},${yb} V${yTop + rr} Q${x},${yTop} ${x + rr},${yTop} H${x + w - rr} Q${x + w},${yTop} ${x + w},${yTop + rr} V${yb} Z`;
  };

  const act = active !== null ? days[active] : null;

  return (
    <div className="day-chart">
      <div ref={ref} style={{ position: 'relative' }}>
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-label={`Spending per day. Average ${formatINR(average)} a day.`}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? CHART.axis : CHART.grid} strokeWidth={1} />
                <text x={pad.left - 8} y={y(t) + 4} textAnchor="end" className="axis-text">
                  {tickLabel(t, top)}
                </text>
              </g>
            ))}

            {days.map((d, i) => {
              const h = (d.amount / top) * innerH;
              const x = pad.left + band * i + (band - barW) / 2;
              const isMax = i === maxIdx && d.amount > 0;
              return (
                <g key={d.date}>
                  {h > 0 && (
                    <motion.path
                      d={colPath(x, y(d.amount), barW, h)}
                      fill={isMax ? CHART.accent : CHART.accentLight}
                      opacity={active === null || active === i ? 1 : 0.55}
                      initial={{ scaleY: 0 }}
                      whileInView={{ scaleY: 1 }}
                      viewport={{ once: true }}
                      style={{ transformOrigin: `0px ${pad.top + innerH}px`, transformBox: 'view-box' }}
                      transition={{ duration: 0.6, delay: i * 0.03, ease: [0.22, 1, 0.36, 1] }}
                    />
                  )}
                  {isMax && (
                    <text x={x + barW / 2} y={y(d.amount) - 6} textAnchor="middle" className="cap-text">
                      {formatINRShort(d.amount)}
                    </text>
                  )}
                  {(i % labelEvery === 0 || i === days.length - 1) && (
                    <text x={pad.left + band * i + band / 2} y={height - 8} textAnchor="middle" className="axis-text">
                      {fromISO(d.date).getDate()}
                    </text>
                  )}
                  {/* Hit target: the whole column band, not just the painted bar. */}
                  <rect
                    x={pad.left + band * i}
                    y={pad.top}
                    width={band}
                    height={innerH}
                    fill="transparent"
                    tabIndex={0}
                    aria-label={`${formatDay(d.date)}: ${formatINR(d.amount)}`}
                    onPointerEnter={() => setActive(i)}
                    onPointerLeave={() => setActive(null)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    onClick={() => setActive((a) => (a === i ? null : i))}
                    style={{ outline: 'none', cursor: 'pointer' }}
                  />
                </g>
              );
            })}

            {average > 0 && (
              <g pointerEvents="none">
                <line x1={pad.left} x2={width - pad.right} y1={y(average)} y2={y(average)} stroke={CHART.ink2} strokeWidth={1.5} strokeDasharray="6 4" />
                <text x={width - pad.right} y={y(average) - 5} textAnchor="end" className="ref-text">
                  Avg {formatINRShort(average)}
                </text>
              </g>
            )}
          </svg>
        )}

        {act && active !== null && (
          <div
            className="viz-tip"
            style={{
              left: Math.min(Math.max(pad.left + band * active + band / 2, 70), width - 70),
              top: Math.max(0, y(act.amount) - 52),
            }}
          >
            <b>{formatINR(act.amount)}</b>
            <span>{formatDay(act.date)}</span>
          </div>
        )}
      </div>

      <button type="button" className="link-btn" onClick={() => setShowTable((s) => !s)} aria-expanded={showTable} data-noexport>
        {showTable ? 'Hide the numbers' : 'See the numbers'}
      </button>
      {showTable && (
        <table className="viz-table">
          <thead>
            <tr>
              <th>Day</th>
              <th>Spent</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d, i) => (
              <tr key={d.date}>
                <td>
                  Day {i + 1} · {formatShort(d.date)}
                </td>
                <td>{formatINR(d.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
