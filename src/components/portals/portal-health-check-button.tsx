"use client";

import { Loader2, RotateCw, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { runPortalHealthCheck } from "@/lib/api-client";
import { EvidenceImagePreview } from "@/components/ui/evidence-image-preview";

export function PortalHealthCheckButton({ portalId }: { portalId: string }) {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ status?: string; message: string; screenshotUrl?: string | null; screenshotMessage?: string; screenshotUpload?: { configured: boolean; folder: string; publicId: string; resourceType: string } } | null>(null);

  async function handleCheck() {
    setError("");
    setResult(null);
    setIsChecking(true);
    try {
      const response = await runPortalHealthCheck(portalId);
      setResult({
        status: response.data.checkStatus,
        message: response.data.message ?? "Health check completed.",
        screenshotUrl: response.data.screenshotUrl,
        screenshotMessage: response.data.screenshotMessage,
        screenshotUpload: response.data.screenshotUpload
      });
      router.refresh();
    } catch (checkError) {
      setError(checkError instanceof Error ? checkError.message : "Unable to run health check.");
    } finally {
      setIsChecking(false);
    }
  }

  return (
    <div className="grid" style={{ gap: 6 }}>
      <button className="button" type="button" onClick={handleCheck} disabled={isChecking}>
        {isChecking ? <Loader2 size={14} /> : <RotateCw size={14} />}
        {isChecking ? "Checking..." : "Check"}
      </button>
      {isChecking ? (
        <div className="modal-backdrop" role="presentation">
          <div className="modal health-check-loading" role="dialog" aria-modal="true" aria-live="polite" aria-labelledby={`portal-health-loading-${portalId}`}>
            <div className="modal-header">
              <div>
                <p className="eyebrow">Portal health</p>
                <h2 className="card-title" id={`portal-health-loading-${portalId}`}>Checking portal</h2>
              </div>
            </div>
            <div className="grid">
              <div className="alert alert-info">
                <strong>Opening portal and capturing screenshot</strong>
                <span>This can take a few seconds while the browser loads the portal and uploads evidence to Cloudinary.</span>
              </div>
              <div className="screenshot-placeholder health-loading-frame" style={{ minHeight: 220 }}>
                <Loader2 size={28} />
                <span>Capturing health screenshot...</span>
                <div className="indeterminate-track" aria-hidden="true">
                  <span />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
      {error ? <span className="muted">{error}</span> : null}
      {result ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setResult(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby={`portal-health-${portalId}`} onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <p className="eyebrow">Portal health</p>
                <h2 className="card-title" id={`portal-health-${portalId}`}>{result.status ?? "checked"}</h2>
              </div>
              <button className="icon-button" type="button" onClick={() => setResult(null)} aria-label="Dismiss health result">
                <X size={16} />
              </button>
            </div>
            <div className="grid">
              <div className="alert alert-info">
                <strong>Health check completed</strong>
                <span>{result.message}</span>
              </div>
              <div className="evidence-frame">
                <EvidenceImagePreview
                  src={result.screenshotUrl}
                  alt="Portal health check screenshot"
                  label="Portal health screenshot"
                  emptyTitle="Health screenshot unavailable"
                  emptyMessage={result.screenshotMessage ?? "The portal screenshot could not be uploaded to Cloudinary."}
                />
                {result.screenshotMessage ? <span className="muted">{result.screenshotMessage}</span> : null}
                {!result.screenshotUrl && result.screenshotUpload ? (
                  <code>{result.screenshotUpload.folder}/{result.screenshotUpload.publicId}</code>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
