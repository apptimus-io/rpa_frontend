"use client";

import { KeyRound, Loader2, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { savePortalCredentials } from "@/lib/api-client";

export function PortalCredentialsForm({ portalId }: { portalId: string }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [totpSeed, setTotpSeed] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    setError("");
    setMessage("");

    if (!username.trim()) {
      setError("Username is required.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setIsSaving(true);
    try {
      await savePortalCredentials(portalId, {
        username: username.trim(),
        password,
        ...(totpSeed.trim() ? { totpSeed: totpSeed.trim() } : {})
      });
      setUsername("");
      setPassword("");
      setTotpSeed("");
      setMessage("Credentials encrypted and rotated.");
      router.refresh();
    } catch (credentialError) {
      setError(credentialError instanceof Error ? credentialError.message : "Unable to save credentials.");
    } finally {
      setIsSaving(false);
    }
  }

  if (!isOpen) {
    return (
      <button className="button" type="button" onClick={() => setIsOpen(true)}>
        <KeyRound size={14} /> Credentials
      </button>
    );
  }

  return (
    <div className="grid" style={{ gap: 8, minWidth: 260 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <strong>Rotate credentials</strong>
        <button className="button" type="button" onClick={() => setIsOpen(false)} aria-label="Close credential form">
          <X size={14} />
        </button>
      </div>
      <input className="input" aria-label="Portal username" placeholder="Username" value={username} onChange={(event) => setUsername(event.target.value)} />
      <input className="input" aria-label="Portal password" placeholder="Password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
      <input className="input" aria-label="TOTP seed" placeholder="TOTP seed optional" value={totpSeed} onChange={(event) => setTotpSeed(event.target.value)} />
      <button className="button primary" type="button" onClick={handleSave} disabled={isSaving}>
        {isSaving ? <Loader2 size={14} /> : <Save size={14} />}
        Save encrypted
      </button>
      {error ? <span className="muted">{error}</span> : null}
      {message ? <span className="muted">{message}</span> : null}
    </div>
  );
}
