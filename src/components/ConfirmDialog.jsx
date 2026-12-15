import { AlertCircle, X } from 'lucide-react';
import ModalPortal from './ModalPortal';
import BusyLabel from './BusyLabel';

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  loading = false,
}) {
  if (!open) return null;

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-[1px] p-4">
      <div className="bg-white border border-border rounded-lg max-w-md w-full p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-brand-wash flex items-center justify-center text-accent shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-lg text-ink">{title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-caption hover:text-ink p-1 rounded-sm transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3 text-sm text-muted leading-relaxed">{description}</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2.5 rounded-md bg-surface text-muted hover:text-ink text-sm font-medium transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="px-4 py-2.5 rounded-md bg-brand text-white hover:bg-brand-dark text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {loading ? <BusyLabel>{confirmLabel}</BusyLabel> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}

