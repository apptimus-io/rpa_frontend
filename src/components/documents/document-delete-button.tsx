"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteSubmissionDocument } from "@/lib/api-client";

export function DocumentDeleteButton({ submissionId, documentId }: { submissionId: string; documentId: string }) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setError("");
    setIsDeleting(true);
    try {
      await deleteSubmissionDocument(submissionId, documentId);
      router.refresh();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete document.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="grid" style={{ gap: 6, justifyItems: "end" }}>
      <button className="button" type="button" onClick={handleDelete} disabled={isDeleting}>
        {isDeleting ? <Loader2 size={14} /> : <Trash2 size={14} />}
        Delete
      </button>
      {error ? <span className="muted">{error}</span> : null}
    </div>
  );
}
