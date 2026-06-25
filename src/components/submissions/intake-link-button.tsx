"use client";

import { LinkIcon, Loader2 } from "lucide-react";
import { useState } from "react";
import { createIntakeLink } from "@/lib/api-client";

export function IntakeLinkButton({ submissionId }: { submissionId: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  async function handleCreate() {
    setError("");
    setIsLoading(true);
    try {
      const response = await createIntakeLink(submissionId);
      setUrl(response.data.url);
      await navigator.clipboard?.writeText(response.data.url).catch(() => undefined);
    } catch (linkError) {
      setError(linkError instanceof Error ? linkError.message : "Unable to create intake link.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="grid">
      <button className="button" type="button" onClick={handleCreate} disabled={isLoading}>
        {isLoading ? <Loader2 size={16} /> : <LinkIcon size={16} />}
        Create public intake link
      </button>
      {url ? <div className="alert alert-success"><strong>Link ready</strong><span style={{ overflowWrap: "anywhere" }}>{url}</span></div> : null}
      {error ? <div className="alert alert-error">{error}</div> : null}
    </div>
  );
}
