import Link from "next/link";
import { CustomerTemplateSettingsPanel } from "@/components/customers/customer-template-settings-panel";
import { PageHeader } from "@/components/ui/page-header";
import { getCoverageTypes, getIntakeFormTemplates, getRequiredCurrentUser } from "@/lib/api";

export default async function CustomerTemplatesPage() {
  await getRequiredCurrentUser();
  const [{ data: templates }, { data: coverageTypes }] = await Promise.all([getIntakeFormTemplates(), getCoverageTypes()]);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Template settings"
        title="Company / customer templates"
        description="Configure Medical company and customer intake templates with stable field codes for automation."
        actions={<Link className="button" href="/customers">Back to records</Link>}
      />
      <CustomerTemplateSettingsPanel initialTemplates={templates} coverageTypes={coverageTypes} />
    </div>
  );
}
