import { notFound } from "next/navigation";
import { PortalCredentialsForm } from "@/components/portals/portal-credentials-form";
import { PortalHealthCheckButton } from "@/components/portals/portal-health-check-button";
import { PortalMetadataForm } from "@/components/portals/portal-metadata-form";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getPortal, getRequiredCurrentUser } from "@/lib/api";

export default async function PortalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await getRequiredCurrentUser();
  const { data: portal } = await getPortal(id).catch(() => ({ data: null }));
  if (!portal) notFound();

  return (
    <div className="page">
      <PageHeader
        eyebrow="Portal detail"
        title={portal.name}
        description={`${portal.portalType} - ${portal.loginUrl}`}
        actions={<StatusBadge status={portal.health} />}
      />
      <div className="grid two">
        <Card title="Metadata">
          <div className="grid">
            <div><strong>Login URL</strong><div className="muted">{portal.loginUrl}</div></div>
            <div><strong>Success rate</strong><div className="muted">{portal.successRate}%</div></div>
            <div><strong>Last health check</strong><div className="muted">{new Date(portal.lastHealthCheck).toLocaleString()}</div></div>
            <PortalMetadataForm portal={portal} />
          </div>
        </Card>
        <Card title="Credentials and health">
          <div className="grid">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <strong>Credential state</strong>
              <StatusBadge status={portal.credentialsConfigured ? "healthy" : "offline"} />
            </div>
            <PortalCredentialsForm portalId={portal.id} />
            <PortalHealthCheckButton portalId={portal.id} />
          </div>
        </Card>
      </div>
    </div>
  );
}
