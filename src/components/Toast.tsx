import { CheckIcon, CloseIcon, WarningIcon, SparklesIcon } from '../icons/Icons';

export type ToastKind = 'success' | 'warning' | 'error' | 'info';

export interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.kind}`}>
          {toast.kind === 'success' && <CheckIcon size={16} style={{ color: 'var(--emerald-bright)' }} />}
          {toast.kind === 'warning' && <WarningIcon size={16} style={{ color: 'var(--gold-bright)' }} />}
          {toast.kind === 'error' && <WarningIcon size={16} style={{ color: 'var(--danger-bright)' }} />}
          {toast.kind === 'info' && <SparklesIcon size={16} style={{ color: 'var(--rare-bright)' }} />}
          <span className="toast-text">{toast.message}</span>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() => onDismiss(toast.id)}
            aria-label="关闭提示"
          >
            <CloseIcon size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
