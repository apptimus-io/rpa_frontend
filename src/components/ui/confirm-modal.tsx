"use client";

import { Loader2, X } from "lucide-react";

type ConfirmModalProps = {
  title: string;
  eyebrow?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  isBusy?: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmModal({
  title,
  eyebrow = "Confirm action",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  isBusy = false,
  error,
  onCancel,
  onConfirm
}: ConfirmModalProps) {
  return (
    <div className="modal-backdrop" role="presentation" onClick={isBusy ? undefined : onCancel}>
      <div className="modal confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2 className="card-title" id="confirm-modal-title">{title}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onCancel} disabled={isBusy} title="Close"><X size={18} /></button>
        </div>
        <div className="grid">
          <p className="muted">{message}</p>
          {error ? <div className="alert alert-error">{error}</div> : null}
          <div className="form-actions">
            <button className="button" type="button" onClick={onCancel} disabled={isBusy}>{cancelLabel}</button>
            <button className={tone === "danger" ? "button danger" : "button primary"} type="button" onClick={onConfirm} disabled={isBusy}>
              {isBusy ? <Loader2 size={16} className="spin-icon" /> : null}
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
