import type { Uom } from '../data/types';

const IN = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** Indian grouping of a whole number: 47,67,97,638. */
export function num(v: number, digits = 0): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(v);
}

/** INR in lakh / crore: ₹1.25 Cr, ₹4.3 L. Full value goes in the tooltip (inrFull). */
export function inr(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '–';
  const sign = v < 0 ? '-' : '';
  const a = Math.abs(v);
  if (a >= 1e7) return `${sign}₹${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(a / 1e7)} Cr`;
  if (a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(1)} L`;
  if (a >= 1e3) return `${sign}₹${(a / 1e3).toFixed(1)} K`;
  return `${sign}₹${a.toFixed(0)}`;
}

export function inrFull(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '–';
  return `${v < 0 ? '-' : ''}₹${IN.format(Math.abs(Math.round(v)))}`;
}

export function qty(v: number, uom: Uom | string): string {
  return `${num(v, v % 1 === 0 ? 0 : 1)} ${uom}`;
}

export function pct(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '–';
  return `${v.toFixed(1)}%`;
}

/** Format a KPI value by its catalog unit. */
export function kpiValue(v: number, uom: string): string {
  switch (uom) {
    case 'INR': return inr(v);
    case 'PCT': return pct(v);
    case 'DAYS': return `${v.toFixed(1)} days`;
    case 'RATIO': return v.toFixed(2);
    case 'COUNT': return num(v);
    default: return num(v);
  }
}

export function kpiFull(v: number, uom: string): string {
  return uom === 'INR' ? inrFull(v) : kpiValue(v, uom);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function monthLabel(m: string): string {
  const [y, mm] = m.split('-');
  return `${MONTHS[Number(mm) - 1]} ${y}`;
}
export function dateLabel(d: string): string {
  const [y, m, day] = d.split('-');
  return `${Number(day)} ${MONTHS[Number(m) - 1]} ${y}`;
}
