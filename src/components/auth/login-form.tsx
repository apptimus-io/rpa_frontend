"use client";

import { Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
import { useState } from "react";
import { loginUser, verifyMfaLogin } from "@/lib/api-client";

function setSessionCookie(name: string, value: string, maxAgeSeconds: number) {
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
}

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [mfaChallengeToken, setMfaChallengeToken] = useState("");
  const [mfaCode, setMfaCode] = useState("");

  async function handleSubmit() {
    setError("");
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setIsSubmitting(true);
    const result = await loginUser(email.trim(), password);
    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    if ("mfaRequired" in result.data) {
      setMfaChallengeToken(result.data.challengeToken);
      setPassword("");
      return;
    }

    completeLogin(result.data.token, result.data.refreshToken);
  }

  async function handleMfaSubmit() {
    setError("");
    if (!/^\d{6}$/.test(mfaCode.trim())) {
      setError("Enter the 6-digit authentication code.");
      return;
    }

    setIsSubmitting(true);
    const result = await verifyMfaLogin(mfaChallengeToken, mfaCode.trim());
    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    completeLogin(result.data.token, result.data.refreshToken);
  }

  function completeLogin(token: string, refreshToken: string) {
    window.localStorage.setItem("brokerflow_access_token", token);
    window.localStorage.setItem("brokerflow_refresh_token", refreshToken);
    setSessionCookie("brokerflow_access_token", token, 60 * 30);
    setSessionCookie("brokerflow_refresh_token", refreshToken, 60 * 60 * 24 * 14);
    window.location.href = "/dashboard";
  }

  return (
    <form
      className="card"
      style={{ width: "100%", maxWidth: 420, padding: 24 }}
      onSubmit={(event) => {
        event.preventDefault();
        void (mfaChallengeToken ? handleMfaSubmit() : handleSubmit());
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
        <LockKeyhole size={20} />
        <div>
          <h1 style={{ fontSize: 22 }}>Sign in</h1>
          <div className="muted">Use a database-backed local account to continue.</div>
        </div>
      </div>
      <div className="grid">
        {mfaChallengeToken ? (
          <div className="field">
            <label htmlFor="mfa-code">Authentication code</label>
            <input
              className="input"
              id="mfa-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={mfaCode}
              placeholder="000000"
              onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            />
          </div>
        ) : (
          <>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input className="input" id="email" type="email" autoComplete="email" value={email} placeholder="admin@example.test" onChange={(event) => setEmail(event.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="password-field">
                <input
                  className="input"
                  id="password"
                  value={password}
                  placeholder="Enter password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="password-toggle"
                  title={showPassword ? "Hide password" : "Show password"}
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </>
        )}
        {error ? <div className="alert alert-error">{error}</div> : null}
        <button className="button primary" type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 size={16} /> : null}
          {mfaChallengeToken ? "Verify and continue" : "Continue to dashboard"}
        </button>
        {mfaChallengeToken ? (
          <button className="button" type="button" onClick={() => { setMfaChallengeToken(""); setMfaCode(""); }} disabled={isSubmitting}>
            Use another account
          </button>
        ) : (
          <div className="badge neutral">Local admin: admin@example.test</div>
        )}
      </div>
    </form>
  );
}
