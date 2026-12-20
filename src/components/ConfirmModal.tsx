import { CloseIcon, WarningIcon } from '../icons/Icons';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = '确认执行',
  cancelLabel = '取消',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel} role="presentation">
      <div
        className="modal-card modal-card-sm"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
      >
        <div className="modal-head">
          <div className="modal-title" id="confirm-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {danger && <WarningIcon size={18} style={{ color: 'var(--danger-bright)' }} />}
            <span>{title}</span>
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onCancel} aria-label="关闭">
            <CloseIcon size={16} />
          </button>
        </div>
        <div className="modal-body">
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.65 }}>{message}</p>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className={danger ? 'btn btn-danger' : 'btn btn-emerald'} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
