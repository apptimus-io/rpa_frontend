import { Settings } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getRequiredCurrentUser, getRuntimeConfig } from "@/lib/api";
import { PermissionGate } from "@/components/auth/permission-gate";

export default async function SettingsPage() {
  const { user } = await getRequiredCurrentUser();
  const { data: config } = await getRuntimeConfig();
  const frontendDemoFallback = process.env.NEXT_PUBLIC_ENABLE_DEMO_FALLBACK === "true";
  const featureRows = [
    ["MySQL / Sequelize", config.features.databaseConfigured],
    ["Redis / BullMQ", config.features.redisConfigured],
    ["Cloudinary", config.features.cloudinaryConfigured],
    ["Gemini fallback", config.features.geminiConfigured],
    ["SMTP notifications", config.features.smtpConfigured]
  ] as const;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Settings"
        title="Runtime configuration"
        description="Non-secret environment readiness for backend services and integrations."
        actions={
          <PermissionGate permissions={user.permissions} require="settings:manage">
            <a className="button" href="#backend-integration-contracts"><Settings size={16} /> Review contracts</a>
          </PermissionGate>
        }
      />
      <div className="grid" style={{ marginBottom: 16 }}>
        <Alert tone="info" title="Secret-safe view">
          This page only reports whether integration groups are configured. It never displays secret values.
        </Alert>
      </div>
      <Card title="Environment">
        <div className="table-wrap">
          <table className="data-table">
            <tbody>
              <tr><th>Environment</th><td>{config.environment}</td></tr>
              <tr><th>API public URL</th><td>{config.apiPublicUrl}</td></tr>
              <tr><th>Frontend origin</th><td>{config.frontendOrigin}</td></tr>
              <tr><th>Data source</th><td><StatusBadge status={config.database.dataSource === "database" ? "healthy" : "pending"} /> <span style={{ marginLeft: 8 }}>{config.database.dataSource}</span></td></tr>
              <tr><th>DB connect on start</th><td>{config.database.connectOnStart ? "enabled" : "disabled"}</td></tr>
              <tr><th>DB sync on start</th><td>{config.database.syncOnStart ? "enabled" : "disabled"}</td></tr>
              <tr><th>Backend demo fallback</th><td>{config.database.allowDemoFallback ? "enabled" : "disabled"}</td></tr>
              <tr><th>Frontend demo fallback</th><td>{frontendDemoFallback ? "enabled" : "disabled"}</td></tr>
            </tbody>
          </table>
        </div>
      </Card>
      <div style={{ height: 16 }} />
      <Card title="Sequelize model registry">
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          {config.database.models.map((model) => (
            <div className="card" style={{ padding: 12 }} key={model}>
              <strong>{model}</strong>
              <div className="muted">MySQL model loaded</div>
            </div>
          ))}
        </div>
      </Card>
      <div style={{ height: 16 }} />
      <Card title="Integration readiness">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Integration</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {featureRows.map(([label, configured]) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td><StatusBadge status={configured ? "healthy" : "pending"} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div style={{ height: 16 }} />
      <div id="backend-integration-contracts">
        <Card title="Backend integration contracts">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Route</th>
                  <th>Purpose</th>
                  <th>Secret exposure</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>/api/integrations/cloudinary/sign-upload</code></td>
                  <td>Creates signed upload metadata for documents and screenshots.</td>
                  <td><StatusBadge status="healthy" /></td>
                </tr>
                <tr>
                  <td><code>/api/integrations/gemini/dom-fallback</code></td>
                  <td>Accepts sanitized DOM context for portal-change mapping.</td>
                  <td><StatusBadge status="healthy" /></td>
                </tr>
                <tr>
                  <td><code>/api/integrations/mail/test</code></td>
                  <td>Creates email notification flow records through mail service boundary.</td>
                  <td><StatusBadge status="healthy" /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
