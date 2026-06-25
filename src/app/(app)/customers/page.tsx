import { CustomerDataPanel } from "@/components/customers/customer-data-panel";
import { getCoverageTypes, getCustomerDataRows, getIntakeFormTemplates, getRequiredCurrentUser } from "@/lib/api";

export default async function CustomersPage() {
  await getRequiredCurrentUser();
  const [{ data }, { data: templates }, { data: coverageTypes }] = await Promise.all([getCustomerDataRows(), getIntakeFormTemplates(), getCoverageTypes()]);

  return (
    <div className="page">
      <CustomerDataPanel initialRows={data} initialTemplates={templates} coverageTypes={coverageTypes} />
    </div>
  );
}
