import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { PortalTemplateBuilderPanel } from "@/components/agent/portal-template-builder-panel";
import { getCoverageTypes, getDomSnapshots, getPortalTemplates, getPortals, getRequiredCurrentUser } from "@/lib/api";

export default async function PortalTemplatesPage() {
  await getRequiredCurrentUser();
  const [{ data: portals }, { data: coverageTypes }, { data: templates }, { data: snapshots }] = await Promise.all([
    getPortals(),
    getCoverageTypes(),
    getPortalTemplates(),
    getDomSnapshots()
  ]);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Browser Agent templates"
        title="Portal template builder"
        description="Configure portal-agnostic quotation workflows from approved DOM snapshots, census templates, dialog rules, and quote capture settings."
      />
      <div style={{ marginBottom: 16 }}>
        <Alert tone="warning" title="Deterministic live execution only">
          Gemini and VLM can suggest changes during review, but live jobs only use published templates, approved selectors, approved census mappings, and approved dialog decisions.
        </Alert>
      </div>
      <PortalTemplateBuilderPanel portals={portals} coverageTypes={coverageTypes} initialTemplates={templates} snapshots={snapshots} />
    </div>
  );
}
