"use client";

import { Edit3, Loader2, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { updatePortal } from "@/lib/api-client";
import type { Portal } from "@/types/domain";

export function PortalMetadataForm({ portal }: { portal: Portal }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(portal.name);
  const [loginUrl, setLoginUrl] = useState(portal.loginUrl);
  const [portalType, setPortalType] = useState(portal.portalType);
  const [isActive, setIsActive] = useState(portal.isActive !== false);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    setError("");
    if (name.trim().length < 2 || portalType.trim().length < 2) {
      setError("Portal name and type are required.");
      return;
    }
    try {
      new URL(loginUrl);
    } catch {
      setError("Enter a valid portal login URL.");
      return;
    }

    setIsSaving(true);
    try {
      await updatePortal(portal.id, {
        name: name.trim(),
        loginUrl: loginUrl.trim(),
        portalType: portalType.trim(),
        isActive
      });
      setIsOpen(false);
      router.refresh();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to update portal.");
    } finally {
      setIsSaving(false);
    }
  }

  if (!isOpen) {
    return (
      <button className="button" type="button" onClick={() => setIsOpen(true)}>
        <Edit3 size={14} /> Edit
      </button>
    );
  }

  return (
    <div className="grid" style={{ gap: 8, minWidth: 280 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <strong>Edit metadata</strong>
        <button className="button" type="button" onClick={() => setIsOpen(false)} aria-label="Close portal metadata form">
          <X size={14} />
        </button>
      </div>
      <input className="input" aria-label="Portal name" value={name} onChange={(event) => setName(event.target.value)} />
      <input className="input" aria-label="Portal login URL" value={loginUrl} onChange={(event) => setLoginUrl(event.target.value)} />
      <input className="input" aria-label="Portal type" value={portalType} onChange={(event) => setPortalType(event.target.value)} />
      <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
        Active for new submissions
      </label>
      <button className="button primary" type="button" onClick={handleSave} disabled={isSaving}>
        {isSaving ? <Loader2 size={14} /> : <Save size={14} />}
        Save metadata
      </button>
      {error ? <span className="muted">{error}</span> : null}
    </div>
  );
}
