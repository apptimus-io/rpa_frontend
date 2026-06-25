import { NewSubmissionForm } from "@/components/submissions/new-submission-form";
import { PageHeader } from "@/components/ui/page-header";
import { getCoverageTypes, getCustomerDataRows, getPortals, getRequiredCurrentUser } from "@/lib/api";

export default async function NewSubmissionPage() {
  await getRequiredCurrentUser();
  const [{ data: portals }, { data: customers }, { data: coverageTypes }] = await Promise.all([getPortals(), getCustomerDataRows(), getCoverageTypes()]);

  return (
    <div className="page">
      <PageHeader
        eyebrow="New submission"
        title="Coverage batch and portal selection"
        description="Choose a coverage type, select saved customer records from intake or Excel, and queue portal automation for each record."
      />
      <NewSubmissionForm portals={portals} customers={customers} coverageTypes={coverageTypes} />
    </div>
  );
}
