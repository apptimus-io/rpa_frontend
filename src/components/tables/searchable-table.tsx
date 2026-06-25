import { Search } from "lucide-react";
import type { ReactNode } from "react";

export function SearchableTable({
  title,
  filters,
  children
}: {
  title: string;
  filters?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="card">
      <div className="card-header">
        <h2 className="card-title">{title}</h2>
        {filters}
      </div>
      <div className="card-body">
        <div className="table-toolbar">
          <div className="field table-search">
            <label htmlFor={`${title}-search`}>Search</label>
            <div style={{ position: "relative" }}>
              <Search size={16} style={{ position: "absolute", left: 10, top: 11, color: "var(--text-muted)" }} />
              <input className="input" id={`${title}-search`} placeholder="Search records" style={{ paddingLeft: 34 }} />
            </div>
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
