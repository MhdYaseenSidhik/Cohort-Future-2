import { AlertTriangle, Inbox } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({ title, hint, action }: { title: string; hint: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 p-8 text-center" role="status">
      <Inbox size={24} className="text-ink-3" aria-hidden="true" />
      <p className="text-base font-semibold">{title}</p>
      <p className="max-w-md text-ink-2">{hint}</p>
      {action}
    </div>
  );
}

export function ErrorState({ title, message, onRetry }: { title: string; message: string; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-start gap-2 border-danger/40 bg-danger-soft p-4" role="alert">
      <div className="flex items-center gap-2 text-danger">
        <AlertTriangle size={16} aria-hidden="true" />
        <p className="font-semibold">{title}</p>
      </div>
      <p className="text-ink-2">{message}</p>
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
