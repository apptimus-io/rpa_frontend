"use client";

import { CheckCircle2, Loader2, Octagon, PencilLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { resolveEscalation } from "@/lib/api-client";
import type { EscalationResolutionInput } from "@/types/domain";

export function EscalationResolutionPanel({ escalationId, status, reason = "", suggestedAction = "" }: { escalationId: string; status: string; reason?: string; suggestedAction?: string }) {
  const router = useRouter();
  const [overrideValue, setOverrideValue] = useState("");
  const [pendingAction, setPendingAction] = useState<EscalationResolutionInput["action"] | null>(null);
  const [confirmOverride, setConfirmOverride] = useState(false);
  const [error, setError] = useState("");
  const isDomMappingEscalation = /DOM|snapshot|mapping|published field mapping/i.test(`${reason} ${suggestedAction}`);

  async function submitResolution(action: EscalationResolutionInput["action"]) {
    setError("");
    if (action === "override" && !overrideValue.trim()) {
      setError("Enter an override value before submitting an override.");
      return;
    }
    if (action === "override" && !confirmOverride) {
      setConfirmOverride(true);
      return;
    }

    setPendingAction(action);
    try {
      await resolveEscalation(escalationId, {
        action,
        ...(action === "override" ? { overrideValue: overrideValue.trim() } : {})
      });
      setConfirmOverride(false);
      router.refresh();
    } catch (resolutionError) {
      setError(resolutionError instanceof Error ? resolutionError.message : "Unable to resolve escalation.");
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <div className="grid">
      {status !== "pending" ? <div className="badge neutral">Resolution already recorded</div> : null}
      {isDomMappingEscalation ? (
        <div className="alert alert-warning">
          <strong>Approve DOM is the portal safety gate</strong>
          <span>Use the DOM approval panel on this page to confirm the observed portal form version and publish field mappings. Acknowledge here only closes this escalation note; it does not approve selectors or retry the job.</span>
        </div>
      ) : null}
      {!isDomMappingEscalation ? (
        <div className="field">
          <label htmlFor="override">Override value</label>
          <input className="input" id="override" placeholder="Optional manual field value" value={overrideValue} onChange={(event) => setOverrideValue(event.target.value)} />
        </div>
      ) : null}
      {confirmOverride && !isDomMappingEscalation ? (
        <div className="alert alert-warning" role="alert">
          <strong>Confirm override</strong>
          <span>{overrideValue.trim()}</span>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
            <button className="button primary" type="button" onClick={() => submitResolution("override")} disabled={Boolean(pendingAction)}>
              {pendingAction === "override" ? <Loader2 size={16} /> : <CheckCircle2 size={16} />}
              Confirm
            </button>
            <button className="button" type="button" onClick={() => setConfirmOverride(false)} disabled={Boolean(pendingAction)}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
      {error ? <div className="alert alert-error">{error}</div> : null}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="button primary" type="button" onClick={() => submitResolution("approve")} disabled={Boolean(pendingAction) || status !== "pending"}>
          {pendingAction === "approve" ? <Loader2 size={16} /> : <CheckCircle2 size={16} />}
          {isDomMappingEscalation ? "Acknowledge" : "Approve"}
        </button>
        {!isDomMappingEscalation ? (
          <button className="button" type="button" onClick={() => submitResolution("override")} disabled={Boolean(pendingAction) || status !== "pending"}>
            {pendingAction === "override" ? <Loader2 size={16} /> : <PencilLine size={16} />}
            Override
          </button>
        ) : null}
        <button className="button" type="button" onClick={() => submitResolution("abort")} disabled={Boolean(pendingAction) || status !== "pending"}>
          {pendingAction === "abort" ? <Loader2 size={16} /> : <Octagon size={16} />}
          Abort
        </button>
      </div>
    </div>
  );
}
