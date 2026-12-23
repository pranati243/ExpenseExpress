// All amounts are stored as integer paise (1 rupee = 100 paise) so totals never drift.

const fmtWhole = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const fmtFrac = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 123450 -> "₹1,234.50", 120000 -> "₹1,200" */
export function formatINR(paise: number, opts: { sign?: boolean } = {}): string {
  const negative = paise < 0;
  const abs = Math.abs(paise);
  const body = abs % 100 === 0 ? fmtWhole.format(abs / 100) : fmtFrac.format(abs / 100);
  const prefix = negative ? '-' : opts.sign && paise > 0 ? '+' : '';
  return `${prefix}₹${body}`;
}

/** Compact form for tight spaces: ₹1.2L, ₹45K */
export function formatINRShort(paise: number): string {
  const r = Math.abs(paise) / 100;
  const s = paise < 0 ? '-' : '';
  if (r >= 1_00_00_000) return `${s}₹${trim(r / 1_00_00_000)}Cr`;
  if (r >= 1_00_000) return `${s}₹${trim(r / 1_00_000)}L`;
  if (r >= 10_000) return `${s}₹${trim(r / 1000)}K`;
  return formatINR(paise);
}

function trim(n: number): string {
  return n.toFixed(1).replace(/\.0$/, '');
}

/** Parses what a person types ("1,200", "45.5", "₹ 300") into paise. Returns null when not a valid amount. */
export function parseINR(input: string): number | null {
  const cleaned = input.replace(/[₹,\s]/g, '');
  if (cleaned === '' || !/^\d*\.?\d{0,2}$/.test(cleaned) || cleaned === '.') return null;
  const value = Math.round(parseFloat(cleaned) * 100);
  return Number.isFinite(value) ? value : null;
}

/** Like parseINR, but adds up what's joined with +: "20+50" -> 7000. A + left at the end is fine. */
export function parseSum(input: string): number | null {
  const parts = input.split('+').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  let sum = 0;
  for (const p of parts) {
    const v = parseINR(p);
    if (v === null) return null;
    sum += v;
  }
  return sum;
}

/** Paise -> editable string without symbol or grouping: 120050 -> "1200.50" */
export function toInputString(paise: number): string {
  if (!paise) return '';
  return paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2);
}
