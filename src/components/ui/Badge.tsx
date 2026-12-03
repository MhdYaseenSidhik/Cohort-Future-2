import type { ReactNode } from 'react';

type Kind = 'success' | 'warning' | 'danger' | 'info' | 'muted';
const CLS: Record<Kind, string> = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
  muted: 'bg-surface-3 text-ink-2',
};

export function Badge({ kind, children }: { kind: Kind; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-sm px-2 text-xs font-semibold ${CLS[kind]}`}>{children}</span>;
}

export const priorityKind = (p: string): Kind => (p === 'HIGH' ? 'danger' : p === 'MEDIUM' ? 'warning' : 'info');
export const statusKind = (s: string): Kind => (s === 'CRITICAL_SHORTAGE' ? 'danger' : s === 'UNDERSTOCK' ? 'warning' : 'success');
export const statusLabel = (s: string): string => (s === 'CRITICAL_SHORTAGE' ? 'Critical shortage' : s === 'UNDERSTOCK' ? 'Understock' : 'Normal');
