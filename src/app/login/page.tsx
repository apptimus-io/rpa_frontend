import { ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/api";

export default async function LoginPage() {
  const session = await getCurrentUser().catch(() => null);
  if (session) {
    redirect("/dashboard");
  }

  return (
    <main className="auth-page">
      <section className="auth-hero">
        <div className="brand-mark">BF</div>
        <div>
          <p className="eyebrow" style={{ color: "#cbd5e1" }}>BrokerFlow AI</p>
          <h1 style={{ fontSize: 36, lineHeight: "44px", maxWidth: 620 }}>Secure insurance portal automation console</h1>
          <p style={{ color: "#cbd5e1", maxWidth: 620 }}>
            RBAC, audit logs, encrypted credential storage, and human-in-the-loop escalation workflows for broker operations teams.
          </p>
        </div>
        <div className="badge info" style={{ width: "fit-content" }}><ShieldCheck size={14} /> Permission protected</div>
      </section>
      <section className="auth-form-panel">
        <LoginForm />
      </section>
    </main>
  );
}
