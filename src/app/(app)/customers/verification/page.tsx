import { CustomerVerificationPanel } from "@/components/customers/customer-verification-panel";
import { PageHeader } from "@/components/ui/page-header";
import { getCustomerDataRows, getRequiredCurrentUser } from "@/lib/api";

export default async function CustomerVerificationPage() {
  await getRequiredCurrentUser();
  const { data } = await getCustomerDataRows();

  return (
    <div className="page">
      <PageHeader
        eyebrow="Record verification"
        title="Verify company / customer data"
        description="Assigned staff review imported or intake records before portal submissions can use them."
      />
      <CustomerVerificationPanel initialRows={data} />
    </div>
  );
}
