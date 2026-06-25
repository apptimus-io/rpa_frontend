"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deletePortal } from "@/lib/api-client";
import { ConfirmModal } from "@/components/ui/confirm-modal";

export function PortalDeleteButton({ portalId, portalName }: { portalId: string; portalName: string }) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  async function handleDelete() {
    setIsDeleting(true);
    setMessage("");
    try {
      await deletePortal(portalId);
      setIsConfirmOpen(false);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to delete portal.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="stack-sm">
      <button className="button danger" type="button" onClick={() => setIsConfirmOpen(true)} disabled={isDeleting}>
        {isDeleting ? <Loader2 size={16} className="spin-icon" /> : <Trash2 size={16} />}
        Delete
      </button>
      {message ? <span className="muted" style={{ maxWidth: 260 }}>{message}</span> : null}
      {isConfirmOpen ? (
        <ConfirmModal
          eyebrow="Delete portal"
          title={portalName}
          message="This portal will be deleted only if no jobs, DOM snapshots, mappings, workflows, templates, or quotes reference it. If it has history, deactivate it instead."
          confirmLabel="Delete portal"
          tone="danger"
          isBusy={isDeleting}
          error={message}
          onCancel={() => {
            if (!isDeleting) {
              setIsConfirmOpen(false);
              setMessage("");
            }
          }}
          onConfirm={() => void handleDelete()}
        />
      ) : null}
    </div>
  );
}
