"use client";

import { KeyRound, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createPortal } from "@/lib/api-client";

export function PortalCreateForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [loginUrl, setLoginUrl] = useState("");
  const [portalType, setPortalType] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleCreate() {
    setError("");
    setMessage("");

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
      await createPortal({ name: name.trim(), loginUrl: loginUrl.trim(), portalType: portalType.trim() });
      setName("");
      setLoginUrl("");
      setPortalType("");
      setMessage("Portal created. Add encrypted credentials before using it for submissions.");
      router.refresh();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create portal.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="card" id="add-portal">
      <div className="card-header">
        <h2 className="card-title">Add portal</h2>
      </div>
      <div className="card-body">
        <form className="grid" onSubmit={(event) => event.preventDefault()}>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="portal-name">Portal name</label>
              <input className="input" id="portal-name" placeholder="Insurer portal name" value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="portal-login-url">Login URL</label>
              <input className="input" id="portal-login-url" placeholder="https://portal.example.test/login" value={loginUrl} onChange={(event) => setLoginUrl(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="portal-type">Portal type</label>
              <input className="input" id="portal-type" placeholder="motor, property, commercial" value={portalType} onChange={(event) => setPortalType(event.target.value)} />
            </div>
          </div>
          {error ? <div className="alert alert-error">{error}</div> : null}
          {message ? <div className="alert alert-success">{message}</div> : null}
          <div className="form-actions">
            <button className="button primary" type="button" onClick={handleCreate} disabled={isSaving}>
              {isSaving ? <Loader2 size={16} /> : <KeyRound size={16} />}
              Create portal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
