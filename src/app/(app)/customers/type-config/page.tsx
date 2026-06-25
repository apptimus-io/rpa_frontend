import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { getCoverageTypes, getRequiredCurrentUser } from "@/lib/api";

export default async function CustomerTypeConfigPage() {
  await getRequiredCurrentUser();
  const { data: coverageTypes } = await getCoverageTypes();

  return (
    <div className="page">
      <PageHeader
        eyebrow="Type config"
        title="Coverage type configuration"
        description="Coverage type codes are used by templates, imports, grouping, and portal automation."
        actions={<Link className="button" href="/customers/templates">Template settings</Link>}
      />
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Configured types</h2>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Name</th><th>Code</th><th>Status</th><th>Sort</th><th>Description</th></tr></thead>
              <tbody>
                {coverageTypes.map((type) => (
                  <tr key={type.id}>
                    <td><strong>{type.name}</strong></td>
                    <td><code>{type.code}</code></td>
                    <td>{type.isActive ? "active" : "inactive"}</td>
                    <td>{type.sortOrder}</td>
                    <td>{type.description ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="alert alert-info" style={{ marginTop: 16 }}>
            <strong>Medical is active as code `medical`.</strong>
            <span>Template and portal mappings should use the stable code, while the UI keeps showing the friendly name.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
