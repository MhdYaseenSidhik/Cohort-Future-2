import { ArrowDown, ArrowRight, ArrowUp } from 'lucide-react';
import type { Change, Tone } from '../../lib/select';
import { pct } from '../../lib/format';

const CLS: Record<Tone, string> = { good: 'text-success', bad: 'text-danger', neutral: 'text-ink-2', flat: 'text-ink-3' };

export function Delta({ ch, label }: { ch: Change | null; label: string }) {
  if (!ch) return <span className="text-xs text-ink-3">{label}: no value</span>;
  const Icon = ch.abs > 0 ? ArrowUp : ch.abs < 0 ? ArrowDown : ArrowRight;
  const text = ch.pct === null ? (ch.abs === 0 ? '0.0%' : 'n/a') : `${ch.abs > 0 ? '+' : ''}${pct(ch.pct)}`;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${CLS[ch.tone]}`} data-tone={ch.tone}>
      <Icon size={12} aria-hidden="true" />
      {text}
      <span className="font-normal text-ink-3">{label}</span>
    </span>
  );
}
