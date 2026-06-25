"use client";

import { Loader2, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { retryPortalJob } from "@/lib/api-client";

export function JobRetryButton({ jobId, label = "Retry" }: { jobId: string; label?: string }) {
  const router = useRouter();
  const [isRetrying, setIsRetrying] = useState(false);
  const [error, setError] = useState("");

  async function handleRetry() {
    setError("");
    setIsRetrying(true);
    try {
      await retryPortalJob(jobId);
      router.refresh();
    } catch (retryError) {
      setError(retryError instanceof Error ? retryError.message : "Unable to retry job.");
    } finally {
      setIsRetrying(false);
    }
  }

  return (
    <div className="grid" style={{ gap: 6 }}>
      <button className="button" type="button" onClick={handleRetry} disabled={isRetrying}>
        {isRetrying ? <Loader2 size={14} /> : <RefreshCw size={14} />}
        {label}
      </button>
      {error ? <span className="muted">{error}</span> : null}
    </div>
  );
}
