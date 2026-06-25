"use client";

import { Loader2, ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { submitSubmissionFeedback } from "@/lib/api-client";

export function SubmissionFeedbackButtons({ submissionId }: { submissionId: string }) {
  const [pending, setPending] = useState<"positive" | "negative" | null>(null);
  const [selected, setSelected] = useState<"positive" | "negative" | null>(null);
  const [error, setError] = useState("");

  async function submit(sentiment: "positive" | "negative") {
    setError("");
    setPending(sentiment);
    try {
      await submitSubmissionFeedback(submissionId, sentiment);
      setSelected(sentiment);
    } catch (feedbackError) {
      setError(feedbackError instanceof Error ? feedbackError.message : "Unable to record feedback.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="grid" style={{ gap: 8 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className={`icon-button${selected === "positive" ? " active" : ""}`} type="button" title="Helpful automation" aria-label="Helpful automation" disabled={Boolean(pending)} onClick={() => submit("positive")}>
          {pending === "positive" ? <Loader2 size={16} /> : <ThumbsUp size={16} />}
        </button>
        <button className={`icon-button${selected === "negative" ? " active" : ""}`} type="button" title="Needs review" aria-label="Needs review" disabled={Boolean(pending)} onClick={() => submit("negative")}>
          {pending === "negative" ? <Loader2 size={16} /> : <ThumbsDown size={16} />}
        </button>
        {selected ? <span className="badge success">Feedback recorded</span> : null}
      </div>
      {error ? <div className="alert alert-error">{error}</div> : null}
    </div>
  );
}
