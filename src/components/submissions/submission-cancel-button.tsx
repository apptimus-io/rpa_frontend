"use client";

import { Loader2, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cancelSubmission } from "@/lib/api-client";

export function SubmissionCancelButton({ submissionId }: { submissionId: string }) {
  const router = useRouter();
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState("");

  async function handleCancel() {
    setError("");
    setIsCancelling(true);
    try {
      await cancelSubmission(submissionId);
      router.refresh();
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : "Unable to cancel submission.");
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <div className="grid" style={{ gap: 6 }}>
      <button className="button" type="button" onClick={handleCancel} disabled={isCancelling}>
        {isCancelling ? <Loader2 size={16} /> : <XCircle size={16} />}
        Cancel
      </button>
      {error ? <span className="muted">{error}</span> : null}
    </div>
  );
}
