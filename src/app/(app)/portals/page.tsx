import { KeyRound } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getPortals, getRequiredCurrentUser } from "@/lib/api";
import { PermissionGate } from "@/components/auth/permission-gate";
import { PortalHealthCheckButton } from "@/components/portals/portal-health-check-button";
import { PortalCreateForm } from "@/components/portals/portal-create-form";
import { PortalCredentialsForm } from "@/components/portals/portal-credentials-form";
import { PortalDeleteButton } from "@/components/portals/portal-delete-button";
import { PortalMetadataForm } from "@/components/portals/portal-metadata-form";

export default async function PortalsPage() {
  const { user } = await getRequiredCurrentUser();
  const { data: portals } = await getPortals();

  return (
    <div className="page">
      <PageHeader
        eyebrow="Portal configuration"
        title="Insurer portal registry"
        description="Manage login URLs, health checks, and encrypted credential status."
        actions={
          <PermissionGate permissions={user.permissions} require="portals:manage">
            <Link className="button primary" href="/portals/new"><KeyRound size={16} /> Add portal</Link>
          </PermissionGate>
        }
      />
      <PermissionGate permissions={user.permissions} require="portals:manage">
        <div style={{ marginBottom: 16 }}>
          <PortalCreateForm />
        </div>
      </PermissionGate>
      <Card title="Configured portals">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Portal</th>
                <th>Type</th>
                <th>Login URL</th>
                <th>Credential state</th>
                <th>Active</th>
                <th>Success</th>
                <th>Health</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {portals.map((portal) => (
                <tr key={portal.id}>
                  <td><Link href={`/portals/${portal.id}`}><strong>{portal.name}</strong></Link></td>
                  <td>{portal.portalType}</td>
                  <td className="muted">{portal.loginUrl}</td>
                  <td>
                    <div className="stack-sm">
                      <StatusBadge status={portal.credentialsConfigured ? "healthy" : "offline"} />
                      {portal.credentialsConfigured ? (
                        <span className={`badge ${portal.credentialRotationDue ? "danger" : "neutral"}`}>
                          {portal.credentialRotationDue ? "rotation due" : `${portal.credentialAgeDays ?? 0}d old`}
                        </span>
                      ) : (
                        <span className="muted">Not configured</span>
                      )}
                    </div>
                  </td>
                  <td><StatusBadge status={portal.isActive === false ? "offline" : "healthy"} /></td>
                  <td>{portal.successRate}%</td>
                  <td><StatusBadge status={portal.health} /></td>
                  <td>
                    <PermissionGate permissions={user.permissions} require="portals:manage" fallback={<span className="muted">View only</span>}>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "start" }}>
                        <PortalMetadataForm portal={portal} />
                        <PortalHealthCheckButton portalId={portal.id} />
                        <PortalCredentialsForm portalId={portal.id} />
                        <PortalDeleteButton portalId={portal.id} portalName={portal.name} />
                      </div>
                    </PermissionGate>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
