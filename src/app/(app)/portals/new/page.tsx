import { PortalCreateForm } from "@/components/portals/portal-create-form";
import { PageHeader } from "@/components/ui/page-header";
import { getRequiredCurrentUser } from "@/lib/api";

export default async function NewPortalPage() {
  await getRequiredCurrentUser();

  return (
    <div className="page">
      <PageHeader
        eyebrow="Portal configuration"
        title="Add portal"
        description="Create insurer portal metadata first, then rotate encrypted credentials before enabling submissions."
      />
      <PortalCreateForm />
    </div>
  );
}
