"use client";

import { CheckCircle2, Clock, FileCheck2, Loader2, LockKeyhole, Plus, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { submitDynamicPublicIntake } from "@/lib/api-client";
import type { CensusMember, IntakeFormTemplate } from "@/types/domain";
import { SearchableSelect } from "@/components/ui/searchable-select";

type IntakeValues = Record<string, unknown>;

const fallbackTemplate: IntakeFormTemplate = {
  id: "default",
  name: "Company intake",
  isDefault: true,
  formType: "company",
  fields: [
    { id: "companyName", label: "Company name", type: "text", required: false, target: "company.companyName" },
    { id: "email", label: "Email", type: "email", required: true, target: "contact.email" },
    { id: "phone", label: "Phone", type: "phone", target: "contact.phone" }
  ]
};

export function PublicIntakeForm({ token, customer, coverageType, template }: { token: string; customer: string; coverageType: string; template?: IntakeFormTemplate }) {
  const activeTemplate = template ?? fallbackTemplate;
  const [values, setValues] = useState<IntakeValues>(() => initialValues(activeTemplate, customer, coverageType));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit() {
    setError("");
    const visibleFields = fieldsForFormType(activeTemplate);
    const missing = visibleFields.find((field) => field.required && !hasValue(values[field.id]));
    if (missing) {
      setError(`${missing.label} is required.`);
      return;
    }
    const formType = activeTemplate.formType ?? "company";
    if (formType === "individual_customer" && !visibleFields.some((field) => field.target === "contact.fullName")) {
      setError("Individual customer name field is required for individual customer intake.");
      return;
    }
    if (formType === "company" && !visibleFields.some((field) => field.target === "company.companyName")) {
      setError("Company name field is required for company intake.");
      return;
    }
    setIsSubmitting(true);
    try {
      await submitDynamicPublicIntake(token, values);
      setDone(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to submit intake.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="intake-page" style={{ display: "grid", placeItems: "center" }}>
        <div className="card" style={{ width: "min(640px, 100%)" }}>
          <div className="card-body empty-state">
            <CheckCircle2 size={34} />
            <strong>Information submitted</strong>
            <span className="muted">Your broker can now review the customer record.</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="intake-page">
      <section className="intake-shell">
        <aside className="intake-copy">
          <div>
            <p className="eyebrow">Secure Customer Intake</p>
            <h1>{activeTemplate.name}</h1>
            <p className="intake-lede">{activeTemplate.description ?? "Complete the requested details so your broker can prepare the right insurance submission."}</p>
          </div>
          <div className="intake-guidance">
            <div className="intake-guidance-item">
              <LockKeyhole size={18} />
              <span>Your information is submitted through a private, time-limited link.</span>
            </div>
            <div className="intake-guidance-item">
              <FileCheck2 size={18} />
              <span>Please enter details exactly as they should appear on the insurer quote request.</span>
            </div>
            <div className="intake-guidance-item">
              <Clock size={18} />
              <span>You can complete this in a few minutes. Required fields are marked with an asterisk.</span>
            </div>
          </div>
          <div className="intake-note">
            <strong>Before you submit</strong>
            <span>Review dates, contact details, and any uploaded file names. Your broker will verify the record before portal submission.</span>
          </div>
        </aside>
        <div className="intake-form-panel">
          <div className="intake-form-heading">
            <p className="eyebrow">Requested Details</p>
            <h2>Complete the form</h2>
          </div>
          <div className="card">
            <div className="card-body grid">
              <div className="form-grid">
                {fieldsForFormType(activeTemplate).filter((field) => field.type !== "member_table").map((field) => (
                  <DynamicField
                    key={field.id}
                    field={field}
                    value={values[field.id]}
                    onChange={(value) => setValues((current) => ({ ...current, [field.id]: value }))}
                  />
                ))}
              </div>
              {fieldsForFormType(activeTemplate).filter((field) => field.type === "member_table").map((field) => (
                <MemberTable
                  key={field.id}
                  label={field.label}
                  columns={activeTemplate.memberColumns ?? []}
                  members={Array.isArray(values[field.id]) ? values[field.id] as CensusMember[] : []}
                  onChange={(members) => setValues((current) => ({ ...current, [field.id]: members }))}
                />
              ))}
              {error ? <div className="alert alert-error">{error}</div> : null}
              <button className="button primary" type="button" onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? <Loader2 size={16} /> : <Send size={16} />}
                Submit information
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function DynamicField({ field, value, onChange }: { field: IntakeFormTemplate["fields"][number]; value: unknown; onChange: (value: unknown) => void }) {
  const stringValue = typeof value === "string" ? value : "";
  if (field.type === "select") {
    return (
      <div className="field">
        <label>{field.label}{field.required ? " *" : ""}</label>
        <SearchableSelect
          value={stringValue}
          onChange={onChange}
          options={[{ value: "", label: "Select" }, ...(field.options ?? []).map((option) => ({ value: option, label: option }))]}
        />
      </div>
    );
  }
  if (field.type === "textarea") {
    return <div className="field"><label>{field.label}{field.required ? " *" : ""}</label><textarea className="input" rows={4} value={stringValue} onChange={(event) => onChange(event.target.value)} /></div>;
  }
  if (field.type === "file") {
    return (
      <div className="field">
        <label>{field.label}{field.required ? " *" : ""}</label>
        <input className="input" type="file" onChange={(event) => onChange(event.target.files?.[0]?.name ?? "")} />
      </div>
    );
  }
  const type = field.type === "phone" ? "tel" : field.type;
  return <div className="field"><label>{field.label}{field.required ? " *" : ""}</label><input className="input" type={type} value={stringValue} onChange={(event) => onChange(event.target.value)} /></div>;
}

function MemberTable({ label, columns, members, onChange }: { label: string; columns: NonNullable<IntakeFormTemplate["memberColumns"]>; members: CensusMember[]; onChange: (members: CensusMember[]) => void }) {
  const visibleColumns = columns.length ? columns : [
    { id: "employeeName", label: "EmployeeName", target: "employeeName", type: "text" as const },
    { id: "dateOfBirth", label: "DateOfBirth", target: "dateOfBirth", type: "date" as const },
    { id: "relationship", label: "Relation", target: "relationship", type: "text" as const },
    { id: "category", label: "CategoryName", target: "category", type: "text" as const },
    { id: "gender", label: "Gender", target: "gender", type: "text" as const },
    { id: "maritalStatus", label: "MaritalStatus", target: "maritalStatus", type: "text" as const },
    { id: "nationality", label: "Nationality", target: "nationality", type: "text" as const },
    { id: "emiratesLocation", label: "Location", target: "emiratesLocation", type: "text" as const },
    { id: "salaryBand", label: "SalaryBand", target: "salaryBand", type: "text" as const },
    { id: "age", label: "Age", target: "age", type: "number" as const }
  ];
  function updateMember(index: number, patch: Partial<CensusMember>) {
    onChange(members.map((member, itemIndex) => itemIndex === index ? { ...member, ...patch } : member));
  }
  return (
    <div className="grid">
      <div className="table-toolbar">
        <div><strong>{label}</strong><div className="muted">Add rows only when this customer has member/census data.</div></div>
        <button className="button" type="button" onClick={() => onChange([...members, { employeeName: "", relationship: "Employee" }])}><Plus size={16} /> Add member</button>
      </div>
      {members.map((member, index) => (
        <div className="document-row document-row-progress" key={index}>
          <span>{index + 1}</span>
          <div className="form-grid">
            {visibleColumns.map((column) => (
              <input
                className="input"
                key={column.id}
                placeholder={column.label}
                type={column.type === "date" ? "date" : column.type === "number" ? "number" : "text"}
                value={String(member[column.target as keyof CensusMember] ?? "")}
                onChange={(event) => updateMember(index, { [column.target]: event.target.value } as Partial<CensusMember>)}
              />
            ))}
          </div>
          <button className="icon-button" type="button" onClick={() => onChange(members.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={15} /></button>
        </div>
      ))}
    </div>
  );
}

function initialValues(template: IntakeFormTemplate, customer: string, coverageType: string) {
  const values: IntakeValues = {};
  for (const field of template.fields) {
    if (field.target === "company.companyName" || field.target === "contact.fullName") values[field.id] = customer === "New customer" ? "" : customer;
    else if (field.target === "policy.coverageType") values[field.id] = coverageType === "Customer intake" ? "" : coverageType;
    else if (field.type === "member_table") values[field.id] = [];
    else values[field.id] = "";
  }
  return values;
}

function hasValue(value: unknown) {
  return Array.isArray(value) ? value.length > 0 : String(value ?? "").trim().length > 0;
}

function fieldsForFormType(template: IntakeFormTemplate) {
  const formType = template.formType ?? "company";
  return template.fields.filter((field) => {
    if (formType === "individual_customer") {
      return field.target !== "company.companyName" && field.type !== "member_table" && field.target !== "censusMembers";
    }
    return field.target !== "contact.fullName";
  });
}
