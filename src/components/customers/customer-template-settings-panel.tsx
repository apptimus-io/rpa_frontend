"use client";

import { LockKeyhole, Plus, Save, Settings2, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { saveIntakeFormTemplate } from "@/lib/api-client";
import type { CoverageType, IntakeFormField, IntakeFormTemplate, MemberColumnDefinition } from "@/types/domain";
import { SearchableSelect } from "@/components/ui/searchable-select";

type TemplateType = "company" | "individual_customer";

const medicalMemberDefaults: MemberColumnDefinition[] = [
  { id: "employeeName", label: "EmployeeName", target: "employeeName", type: "text", required: true, locked: true },
  { id: "dateOfBirth", label: "DateOfBirth", target: "dateOfBirth", type: "date", required: true, locked: true },
  { id: "relationship", label: "Relation", target: "relationship", type: "select", required: true, locked: true },
  { id: "category", label: "CategoryName", target: "category", type: "select", required: true, locked: true },
  { id: "gender", label: "Gender", target: "gender", type: "select", required: true, locked: true },
  { id: "maritalStatus", label: "MaritalStatus", target: "maritalStatus", type: "select", required: false, locked: true },
  { id: "nationality", label: "Nationality", target: "nationality", type: "text", required: true, locked: true },
  { id: "emiratesLocation", label: "Location", target: "emiratesLocation", type: "text", required: true, locked: true },
  { id: "salaryBand", label: "SalaryBand", target: "salaryBand", type: "select", required: false, locked: true },
  { id: "age", label: "Age", target: "age", type: "number", required: false, locked: true }
];

const targetOptions = [
  "company.companyName",
  "contact.fullName",
  "contact.email",
  "contact.phone",
  "policy.coverageType",
  "policy.policyStartDate",
  "policy.policyEndDate",
  "documents",
  "censusMembers"
];

export function CustomerTemplateSettingsPanel({
  initialTemplates,
  coverageTypes
}: {
  initialTemplates: IntakeFormTemplate[];
  coverageTypes: CoverageType[];
}) {
  const medical = coverageTypes.find((item) => item.code === "medical") ?? coverageTypes.find((item) => item.name === "Medical") ?? coverageTypes[0];
  const [coverageCode, setCoverageCode] = useState(medical?.code ?? "medical");
  const [templateType, setTemplateType] = useState<TemplateType>("company");
  const [templates, setTemplates] = useState(initialTemplates);
  const [draft, setDraft] = useState<IntakeFormTemplate>(() => resolveTemplate(initialTemplates, coverageTypes, coverageCode, templateType));
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const coverage = useMemo(() => coverageTypes.find((item) => item.code === coverageCode) ?? medical, [coverageCode, coverageTypes, medical]);
  const isMedical = coverageCode === "medical";
  const memberColumns = isMedical && templateType === "company" ? mergeMedicalColumns(draft.memberColumns ?? []) : draft.memberColumns ?? [];
  const coverageOptions = coverageTypes.map((item) => ({ value: item.code, label: `${item.name} (${item.code})` }));
  const fieldTypeOptions = ["text", "email", "phone", "date", "number", "textarea", "select", "file", "member_table"].map((type) => ({ value: type, label: type }));
  const targetSelectOptions = targetOptions.map((target) => ({ value: target, label: target }));
  const memberColumnTypeOptions = ["text", "date", "number", "select"].map((type) => ({ value: type, label: type }));

  function switchContext(nextCoverageCode: string, nextTemplateType: TemplateType) {
    setCoverageCode(nextCoverageCode);
    setTemplateType(nextTemplateType);
    setDraft(resolveTemplate(templates, coverageTypes, nextCoverageCode, nextTemplateType));
    setMessage("");
  }

  function updateField(index: number, patch: Partial<IntakeFormField>) {
    setDraft((current) => ({
      ...current,
      fields: current.fields.map((field, fieldIndex) => fieldIndex === index ? { ...field, ...patch } : field)
    }));
  }

  function updateMemberColumn(index: number, patch: Partial<MemberColumnDefinition>) {
    setDraft((current) => ({
      ...current,
      memberColumns: memberColumns.map((column, columnIndex) => columnIndex === index ? { ...column, ...patch } : column)
    }));
  }

  async function saveDraft() {
    setSaving(true);
    setMessage("");
    try {
      const payload = {
        ...draft,
        coverageType: coverage?.name ?? "Medical",
        coverageTypeCode: coverageCode,
        formType: templateType,
        templateType,
        memberColumns: templateType === "company" ? memberColumns : []
      };
      const response = await saveIntakeFormTemplate(payload);
      setTemplates((current) => [response.data, ...current.filter((item) => item.id !== response.data.id)]);
      setDraft(response.data);
      setMessage("Template saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save template.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Template context</h2>
            <span className="muted">Configure data collection templates by type. Medical uses stable code mapping for automation.</span>
          </div>
          <button className="button primary" type="button" onClick={() => void saveDraft()} disabled={saving}>
            <Save size={16} />
            {saving ? "Saving..." : "Save template"}
          </button>
        </div>
        <div className="card-body grid">
          <div className="form-grid">
            <div className="field">
              <label>Coverage type</label>
              <SearchableSelect value={coverageCode} onChange={(value) => switchContext(value, templateType)} options={coverageOptions} />
            </div>
            <div className="field">
              <label>Template type</label>
              <SearchableSelect
                value={templateType}
                onChange={(value) => switchContext(coverageCode, value as TemplateType)}
                options={[
                  { value: "company", label: "Company with members" },
                  { value: "individual_customer", label: "Individual customer" }
                ]}
              />
            </div>
            <div className="field">
              <label>Template name</label>
              <input className="input" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </div>
            <div className="field">
              <label>Description</label>
              <input className="input" value={draft.description ?? ""} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
            </div>
          </div>
          {message ? <div className="alert alert-info">{message}</div> : null}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Form fields</h2>
            <span className="muted">These fields appear on the public intake form and map to normalized data targets.</span>
          </div>
          <button className="button" type="button" onClick={() => setDraft({ ...draft, fields: [...draft.fields, newField(draft.fields.length + 1)] })}>
            <Plus size={16} /> Add field
          </button>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Label</th><th>Type</th><th>Target/code</th><th>Options</th><th>Required</th><th></th></tr></thead>
              <tbody>
                {draft.fields.map((field, index) => (
                  <tr key={`${field.id}-${index}`}>
                    <td><input className="input table-input" value={field.label} onChange={(event) => updateField(index, { label: event.target.value })} /></td>
                    <td>
                      <SearchableSelect className="table-input" value={field.type} onChange={(value) => updateField(index, { type: value as IntakeFormField["type"] })} options={fieldTypeOptions} />
                    </td>
                    <td>
                      <SearchableSelect className="table-input" value={field.target ?? ""} onChange={(value) => updateField(index, { target: value })} options={targetSelectOptions} />
                    </td>
                    <td><input className="input table-input" value={(field.options ?? []).join(", ")} onChange={(event) => updateField(index, { options: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} placeholder="For select" /></td>
                    <td><input type="checkbox" checked={Boolean(field.required)} onChange={(event) => updateField(index, { required: event.target.checked })} /></td>
                    <td><button className="icon-button" type="button" onClick={() => setDraft({ ...draft, fields: draft.fields.filter((_, fieldIndex) => fieldIndex !== index) })}><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {templateType === "company" ? (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Medical member columns</h2>
              <span className="muted">Locked defaults are required for Medical census import and portal automation. Labels/order can be adjusted; locked columns cannot be deleted.</span>
            </div>
            <button className="button" type="button" onClick={() => setDraft({ ...draft, memberColumns: [...memberColumns, newMemberColumn(memberColumns.length + 1)] })}>
              <Plus size={16} /> Add column
            </button>
          </div>
          <div className="card-body">
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Label</th><th>Code target</th><th>Type</th><th>Required</th><th>Lock</th><th></th></tr></thead>
                <tbody>
                  {memberColumns.map((column, index) => (
                    <tr key={`${column.target}-${index}`}>
                      <td><input className="input table-input" value={column.label} onChange={(event) => updateMemberColumn(index, { label: event.target.value })} /></td>
                      <td><code>{column.target}</code></td>
                      <td>
                        <SearchableSelect
                          className="table-input"
                          value={column.type}
                          onChange={(value) => updateMemberColumn(index, { type: value as MemberColumnDefinition["type"] })}
                          options={memberColumnTypeOptions}
                          disabled={Boolean(column.locked)}
                        />
                      </td>
                      <td><input type="checkbox" checked={Boolean(column.required)} onChange={(event) => updateMemberColumn(index, { required: event.target.checked })} /></td>
                      <td>{column.locked ? <span className="badge neutral"><LockKeyhole size={13} /> Locked</span> : <span className="badge neutral">Custom</span>}</td>
                      <td>
                        {column.locked ? null : (
                          <button className="icon-button" type="button" onClick={() => setDraft({ ...draft, memberColumns: memberColumns.filter((_, columnIndex) => columnIndex !== index) })}><Trash2 size={15} /></button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function resolveTemplate(templates: IntakeFormTemplate[], coverageTypes: CoverageType[], coverageCode: string, templateType: TemplateType) {
  return templates.find((item) => (item.coverageTypeCode ?? "") === coverageCode && (item.templateType ?? item.formType) === templateType)
    ?? defaultTemplate(coverageTypes, coverageCode, templateType);
}

function defaultTemplate(coverageTypes: CoverageType[], coverageCode: string, templateType: TemplateType): IntakeFormTemplate {
  const coverage = coverageTypes.find((item) => item.code === coverageCode);
  const baseFields: IntakeFormField[] = templateType === "company"
    ? [
      { id: "companyName", label: "Company name", type: "text", required: true, target: "company.companyName" },
      { id: "contactName", label: "Contact person", type: "text", required: true, target: "contact.fullName" },
      { id: "email", label: "Email", type: "email", required: true, target: "contact.email" },
      { id: "phone", label: "Phone", type: "phone", required: true, target: "contact.phone" },
      { id: "coverageType", label: "Coverage type", type: "select", required: true, target: "policy.coverageType", options: coverageTypes.map((item) => item.name) },
      { id: "members", label: "Medical member census", type: "member_table", required: false, target: "censusMembers" }
    ]
    : [
      { id: "fullName", label: "Customer name", type: "text", required: true, target: "contact.fullName" },
      { id: "email", label: "Email", type: "email", required: true, target: "contact.email" },
      { id: "phone", label: "Phone", type: "phone", required: true, target: "contact.phone" },
      { id: "coverageType", label: "Coverage type", type: "select", required: true, target: "policy.coverageType", options: coverageTypes.map((item) => item.name) }
    ];
  return {
    id: coverageCode === "medical" ? `medical_${templateType === "company" ? "company" : "customer"}` : `${coverageCode}_${templateType}`,
    name: `${coverage?.name ?? coverageCode} ${templateType === "company" ? "company" : "customer"}`,
    description: "Complete the requested details so your broker can prepare the right insurance submission.",
    coverageType: coverage?.name ?? null,
    coverageTypeCode: coverageCode,
    formType: templateType,
    templateType,
    fields: baseFields,
    memberColumns: templateType === "company" && coverageCode === "medical" ? medicalMemberDefaults : [],
    isDefault: false
  };
}

function mergeMedicalColumns(columns: MemberColumnDefinition[]) {
  const byTarget = new Map(columns.map((column) => [column.target, column]));
  const locked = medicalMemberDefaults.map((column) => ({ ...column, ...(byTarget.get(column.target) ?? {}), target: column.target, locked: true }));
  const lockedTargets = new Set(locked.map((column) => column.target));
  const custom = columns.filter((column) => !lockedTargets.has(column.target));
  return [...locked, ...custom];
}

function newField(index: number): IntakeFormField {
  return { id: `field${index}`, label: "New field", type: "text", required: false, target: "contact.fullName" };
}

function newMemberColumn(index: number): MemberColumnDefinition {
  return { id: `customMember${index}`, label: "Custom member field", target: `custom${index}`, type: "text", required: false, locked: false };
}
