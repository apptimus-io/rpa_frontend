"use client";

import { Copy, Eye, Loader2, Pencil, Plus, Save, Settings2, Trash2, UploadCloud, X } from "lucide-react";
import { useMemo, useState } from "react";
import { confirmCustomerMembersSpreadsheet, createCustomerIntakeLink, deleteCustomerData, getCustomerMembers, importCustomerSpreadsheet, previewCustomerMembersSpreadsheet, previewSpreadsheetSubmissionData, saveCustomerData, saveExcelMappingTemplate, saveIntakeFormTemplate } from "@/lib/api-client";
import type { CensusMember, CoverageType, CustomerDataRow, CustomerMember, ExcelMapping, IntakeFormField, IntakeFormTemplate, MemberExcelPreview, NormalizedSubmissionDataInput } from "@/types/domain";
import { PageHeader } from "@/components/ui/page-header";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { StatusBadge } from "@/components/ui/status-badge";
import { SearchableSelect } from "@/components/ui/searchable-select";

type EditorState = {
  id?: string;
  formType: "company" | "individual_customer";
  companyName: string;
  fullName: string;
  email: string;
  phone: string;
  coverageType: string;
  policyStartDate: string;
  policyEndDate: string;
  source: CustomerDataRow["source"];
  sourceFilename?: string | null;
  censusMembers: CensusMember[];
  showMembers: boolean;
  customValues: Record<string, string>;
};

const emptyMember: CensusMember = { employeeName: "", relationship: "Employee", dateOfBirth: "", gender: "", nationality: "", category: "" };

type TemplateEditorState = Omit<IntakeFormTemplate, "createdAt" | "updatedAt">;
type PendingImport = {
  filename: string;
  contentBase64: string;
  coverageType: string;
  importMode: "company_with_members" | "individual_customers";
  companyName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  memberCount: number;
  validationErrors: string[];
};

type MemberImportState = {
  customerDataId: string;
  customer: string;
  coverageType: string;
  filename: string;
  contentBase64: string;
  preview: MemberExcelPreview;
  mapping: ExcelMapping;
};

type MemberViewState = {
  customerDataId: string;
  company: string;
  members: Array<CustomerMember | CensusMember>;
};

const defaultField: IntakeFormField = { id: "companyName", label: "Company name", type: "text", required: true, target: "company.companyName" };
const fieldTargets = ["company.companyName", "contact.fullName", "contact.email", "contact.phone", "policy.coverageType", "policy.policyStartDate", "policy.policyEndDate", "censusMembers", "documents"];

export function CustomerDataPanel({ initialRows, initialTemplates, coverageTypes }: { initialRows: CustomerDataRow[]; initialTemplates: IntakeFormTemplate[]; coverageTypes: CoverageType[] }) {
  const [rows, setRows] = useState(initialRows);
  const [templates, setTemplates] = useState(initialTemplates);
  const [selectedLinkCoverageType, setSelectedLinkCoverageType] = useState(coverageTypes.find((item) => item.code === "medical")?.name ?? coverageTypes[0]?.name ?? "");
  const [selectedLinkFormType, setSelectedLinkFormType] = useState<"company" | "individual_customer">("company");
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [templateEditor, setTemplateEditor] = useState<TemplateEditorState | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [importCoverageType, setImportCoverageType] = useState(coverageTypes[0]?.name ?? "");
  const [importMode, setImportMode] = useState<"company_with_members" | "individual_customers">("company_with_members");
  const [importCompanyName, setImportCompanyName] = useState("");
  const [importContactName, setImportContactName] = useState("");
  const [importContactEmail, setImportContactEmail] = useState("");
  const [importContactPhone, setImportContactPhone] = useState("");
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const [memberImport, setMemberImport] = useState<MemberImportState | null>(null);
  const [memberView, setMemberView] = useState<MemberViewState | null>(null);
  const [customerSearch, setCustomerSearch] = useState("");
  const [coverageFilter, setCoverageFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [recordTypeFilter, setRecordTypeFilter] = useState("");
  const [deleteCandidate, setDeleteCandidate] = useState<CustomerDataRow | null>(null);
  const coverageOptions = coverageTypes.map((item) => ({ value: item.name, label: item.name }));

  const sortedRows = useMemo(() => rows.slice().sort((left, right) => new Date(right.updatedAt ?? right.createdAt ?? 0).getTime() - new Date(left.updatedAt ?? left.createdAt ?? 0).getTime()), [rows]);
  const filteredRows = useMemo(() => {
    const query = customerSearch.trim().toLowerCase();
    return sortedRows.filter((row) => {
      const matchesSearch = !query || [row.customer, row.email, row.phone, row.contactDetails.fullName, row.sourceFilename].some((value) => String(value ?? "").toLowerCase().includes(query));
      const matchesCoverage = !coverageFilter || row.coverageType === coverageFilter;
      const matchesSource = !sourceFilter || row.source === sourceFilter;
      const matchesType = !recordTypeFilter || recordType(row) === recordTypeFilter;
      return matchesSearch && matchesCoverage && matchesSource && matchesType;
    });
  }, [coverageFilter, customerSearch, recordTypeFilter, sortedRows, sourceFilter]);
  const coverageTemplate = useMemo(
    () => {
      const coverage = coverageTypes.find((item) => item.name === selectedLinkCoverageType);
      return templates.find((template) => (template.formType ?? "company") === selectedLinkFormType && (template.coverageType === selectedLinkCoverageType || template.coverageTypeCode === coverage?.code));
    },
    [coverageTypes, selectedLinkCoverageType, selectedLinkFormType, templates]
  );
  const templateForLink = useMemo(() => (
    coverageTemplate
    ?? templates.find((template) => (template.formType ?? "company") === selectedLinkFormType && template.isDefault)
    ?? templates.find((template) => (template.formType ?? "company") === selectedLinkFormType)
    ?? templates[0]
  ), [coverageTemplate, selectedLinkFormType, templates]);
  const editorTemplate = useMemo(() => {
    if (!editor) return templateForLink;
    return templates.find((template) => (template.formType ?? "company") === editor.formType && template.coverageType === editor.coverageType)
      ?? templates.find((template) => (template.formType ?? "company") === editor.formType && template.isDefault)
      ?? templates.find((template) => (template.formType ?? "company") === editor.formType)
      ?? templateForLink;
  }, [editor, templateForLink, templates]);
  const editorFields = useMemo(() => (
    editor ? fieldsForTemplateType(editorTemplate?.fields ?? defaultEditorFields(coverageTypes), editor.formType) : []
  ), [coverageTypes, editor, editorTemplate]);
  const editorHasMemberField = editorFields.some((field) => field.type === "member_table" || field.target === "censusMembers");

  async function copyBlankIntakeLink() {
    setBusy("link");
    setMessage("");
    try {
      const response = await createCustomerIntakeLink(templateForLink?.id);
      await navigator.clipboard.writeText(response.data.url);
      setMessage(`${templateForLink?.name ?? "Company / customer"} intake link copied. Share it with the company or customer to collect details.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to create customer intake link.");
    } finally {
      setBusy("");
    }
  }

  function openTemplateEditor(template?: IntakeFormTemplate) {
    setTemplateEditor(template ? {
      id: template.id,
      name: template.name,
      description: template.description ?? "",
      coverageType: template.coverageType ?? "",
      formType: template.formType ?? "company",
      fields: fieldsForTemplateType(template.fields, template.formType ?? "company"),
      isDefault: template.isDefault
    } : {
      id: "",
      name: selectedLinkFormType === "company" ? "Company intake" : "Customer intake",
      description: "",
      coverageType: selectedLinkCoverageType,
      formType: selectedLinkFormType,
      fields: defaultTemplateFields(selectedLinkFormType, coverageTypes),
      isDefault: !templates.length
    });
  }

  async function saveTemplateEditor() {
    if (!templateEditor) return;
    if (!templateEditor.name.trim()) {
      setMessage("Form template name is required.");
      return;
    }
    setBusy("template");
    setMessage("");
    try {
      const response = await saveIntakeFormTemplate({
        ...templateEditor,
        id: templateEditor.id || `form_${Date.now()}`,
        fields: fieldsForTemplateType(templateEditor.fields, templateEditor.formType ?? "company").map((field) => ({
          ...field,
          id: field.id.trim() || field.label.toLowerCase().replace(/[^a-z0-9]+/g, ""),
          options: field.target === "policy.coverageType" ? coverageTypes.map((item) => item.name) : field.options
        }))
      });
      setTemplates((current) => [response.data, ...current.filter((item) => item.id !== response.data.id)].map((item) => response.data.isDefault && item.id !== response.data.id ? { ...item, isDefault: false } : item));
      if (response.data.coverageType) setSelectedLinkCoverageType(response.data.coverageType);
      setTemplateEditor(null);
      setMessage(`${response.data.name} form saved.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save form template.");
    } finally {
      setBusy("");
    }
  }

  function updateTemplateField(index: number, patch: Partial<IntakeFormField>) {
    setTemplateEditor((current) => current ? {
      ...current,
      fields: current.fields.map((field, fieldIndex) => fieldIndex === index ? { ...field, ...patch } : field)
    } : current);
  }

  async function importFile(file: File) {
    setBusy("import");
    setMessage("");
    try {
      const contentBase64 = await readFileBase64(file);
      const preview = await previewSpreadsheetSubmissionData(file.name, contentBase64);
      const shouldReview = preview.data.censusMembers.length === 0 || preview.data.validationErrors.length > 0;
      if (shouldReview) {
        setPendingImport({
          filename: file.name,
          contentBase64,
          coverageType: importCoverageType,
          importMode,
          companyName: importCompanyName,
          contactName: importContactName,
          contactEmail: importContactEmail,
          contactPhone: importContactPhone,
          memberCount: preview.data.censusMembers.length,
          validationErrors: preview.data.validationErrors
        });
        setMessage("Review the Excel import before saving this company / customer record.");
        return;
      }
      await saveSpreadsheetImport(file.name, contentBase64, importCoverageType, importMode, importCompanyName, importContactName, importContactEmail, importContactPhone);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to import company / customer spreadsheet.");
    } finally {
      setBusy("");
    }
  }

  async function saveSpreadsheetImport(filename: string, contentBase64: string, coverageType: string, mode: "company_with_members" | "individual_customers", companyName: string, contactName: string, contactEmail: string, contactPhone: string) {
    setBusy("import");
    setMessage("");
    try {
      if (mode === "company_with_members" && !companyName.trim()) {
        setMessage("Company name is required for company/member import.");
        return;
      }
      const response = await importCustomerSpreadsheet(filename, contentBase64, {
        coverageType,
        importMode: mode,
        companyName: mode === "company_with_members" ? companyName.trim() : undefined,
        customerName: mode === "individual_customers" ? undefined : companyName.trim(),
        contactName: contactName.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined
      });
      const importedRows = Array.isArray(response.data) ? response.data : [response.data];
      setRows((current) => [...importedRows, ...current.filter((item) => !importedRows.some((row) => row.id === item.id))]);
      setPendingImport(null);
      setMessage(mode === "company_with_members"
        ? `${importedRows[0]?.customer ?? companyName} imported with ${importedRows[0]?.censusMembers.length ?? 0} member rows.`
        : `${importedRows.length} individual customer records imported.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to import company / customer spreadsheet.");
    } finally {
      setBusy("");
    }
  }

  function openEditor(row?: CustomerDataRow) {
    setMessage("");
    setEditor(row ? {
      id: row.id,
      formType: recordType(row) === "company" ? "company" : "individual_customer",
      companyName: String(row.companyDetails.companyName ?? ""),
      fullName: String(row.contactDetails.fullName ?? (!row.companyDetails.companyName ? row.customer : "")),
      email: row.email ?? "",
      phone: row.phone ?? "",
      coverageType: row.coverageType,
      policyStartDate: String(row.policyDetails.policyStartDate ?? ""),
      policyEndDate: String(row.policyDetails.policyEndDate ?? ""),
      source: row.source,
      sourceFilename: row.sourceFilename,
      censusMembers: row.censusMembers,
      showMembers: row.censusMembers.length > 0,
      customValues: flattenEditorValues(row)
    } : {
      formType: "company",
      companyName: "",
      fullName: "",
      email: "",
      phone: "",
      coverageType: coverageTypes[0]?.name ?? "",
      policyStartDate: "",
      policyEndDate: "",
      source: "broker_entry",
      censusMembers: [],
      showMembers: false,
      customValues: {}
    });
  }

  async function saveEditor() {
    if (!editor) return;
    const missingRequired = editorFields
      .filter((field) => field.required && field.type !== "member_table")
      .find((field) => !String(getEditorFieldValue(field) ?? "").trim());
    if (missingRequired) {
      setMessage(`${missingRequired.label} is required.`);
      return;
    }
    if (editor.formType === "company" && !editor.companyName.trim()) {
      setMessage("Company name is required.");
      return;
    }
    if (editor.formType === "individual_customer" && !editor.fullName.trim()) {
      setMessage("Customer name is required.");
      return;
    }
    setBusy("save");
    setMessage("");
    try {
      const dynamicDetails = buildDynamicDetails(editor.customValues);
      const input: NormalizedSubmissionDataInput = {
        source: editor.source,
        sourceFilename: editor.sourceFilename ?? null,
        companyDetails: editor.formType === "company" ? { ...dynamicDetails.companyDetails, companyName: editor.companyName } : {},
        contactDetails: { ...dynamicDetails.contactDetails, fullName: editor.formType === "individual_customer" ? editor.fullName : "", email: editor.email, phone: editor.phone },
        policyDetails: { ...dynamicDetails.policyDetails, coverageType: editor.coverageType, policyStartDate: editor.policyStartDate, policyEndDate: editor.policyEndDate },
        censusMembers: editor.formType === "company" ? editor.censusMembers.filter((member) => member.employeeName.trim()) : []
      };
      const response = await saveCustomerData(input, editor.id);
      setRows((current) => [response.data, ...current.filter((item) => item.id !== response.data.id)]);
      setEditor(null);
      setMessage(`${response.data.customer} saved.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save company / customer record.");
    } finally {
      setBusy("");
    }
  }

  function getEditorFieldValue(field: IntakeFormField) {
    if (!editor) return "";
    switch (field.target) {
      case "company.companyName":
        return editor.companyName;
      case "contact.fullName":
        return editor.fullName;
      case "contact.email":
        return editor.email;
      case "contact.phone":
        return editor.phone;
      case "policy.coverageType":
        return editor.coverageType;
      case "policy.policyStartDate":
        return editor.policyStartDate;
      case "policy.policyEndDate":
        return editor.policyEndDate;
      default:
        return editor.customValues[field.target ?? field.id] ?? "";
    }
  }

  function updateEditorField(field: IntakeFormField, value: string) {
    setEditor((current) => {
      if (!current) return current;
      switch (field.target) {
        case "company.companyName":
          return { ...current, companyName: value };
        case "contact.fullName":
          return { ...current, fullName: value };
        case "contact.email":
          return { ...current, email: value };
        case "contact.phone":
          return { ...current, phone: value };
        case "policy.coverageType":
          return { ...current, coverageType: value };
        case "policy.policyStartDate":
          return { ...current, policyStartDate: value };
        case "policy.policyEndDate":
          return { ...current, policyEndDate: value };
        default:
          return { ...current, customValues: { ...current.customValues, [field.target ?? field.id]: value } };
      }
    });
  }

  function changeEditorFormType(formType: "company" | "individual_customer") {
    setEditor((current) => {
      if (!current) return current;
      return formType === "company"
        ? { ...current, formType, fullName: "", customValues: {}, showMembers: current.censusMembers.length > 0 }
        : { ...current, formType, companyName: "", censusMembers: [], showMembers: false, customValues: {} };
    });
  }

  function updateMember(index: number, key: keyof CensusMember, value: string) {
    setEditor((current) => current ? {
      ...current,
      censusMembers: current.censusMembers.map((member, memberIndex) => memberIndex === index ? { ...member, [key]: value } : member)
    } : current);
  }

  function removeMember(index: number) {
    setEditor((current) => current ? { ...current, censusMembers: current.censusMembers.filter((_, memberIndex) => memberIndex !== index) } : current);
  }

  async function previewMemberFile(row: CustomerDataRow, file: File) {
    setBusy(`member-import:${row.id}`);
    setMessage("");
    try {
      const contentBase64 = await readFileBase64(file);
      const response = await previewCustomerMembersSpreadsheet(row.id, file.name, contentBase64, row.coverageType);
      setMemberImport({
        customerDataId: row.id,
        customer: row.customer,
        coverageType: row.coverageType,
        filename: file.name,
        contentBase64,
        preview: response.data,
        mapping: response.data.suggestedMapping
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to preview member Excel.");
    } finally {
      setBusy("");
    }
  }

  async function openMemberView(row: CustomerDataRow) {
    setBusy(`member-view:${row.id}`);
    setMessage("");
    try {
      const response = await getCustomerMembers(row.id);
      setMemberView({ customerDataId: row.id, company: row.customer, members: response.data.length ? response.data : row.censusMembers });
    } catch (error) {
      if (row.censusMembers.length) {
        setMemberView({ customerDataId: row.id, company: row.customer, members: row.censusMembers });
      } else {
        setMessage(error instanceof Error ? error.message : "Unable to load company members.");
      }
    } finally {
      setBusy("");
    }
  }

  async function confirmMemberImport(saveTemplate: boolean) {
    if (!memberImport) return;
    setBusy("member-confirm");
    setMessage("");
    try {
      if (saveTemplate) {
        await saveExcelMappingTemplate({
          name: `${memberImport.coverageType} member import`,
          coverageType: memberImport.coverageType,
          mappings: memberImport.mapping
        });
      }
      const response = await confirmCustomerMembersSpreadsheet(memberImport.customerDataId, memberImport.filename, memberImport.contentBase64, memberImport.coverageType, memberImport.mapping);
      setRows((current) => current.map((row) => row.id === memberImport.customerDataId ? { ...row, censusMembers: response.data.members.map((member) => ({ employeeName: member.employeeName, employeeNo: member.employeeNo ?? undefined, relationship: member.relationship ?? undefined, dateOfBirth: member.dateOfBirth ?? undefined, gender: member.gender ?? undefined, maritalStatus: member.maritalStatus ?? undefined, nationality: member.nationality ?? undefined, visaIssuanceEmirate: member.emiratesLocation ?? undefined, category: member.category ?? undefined, memberType: member.memberType ?? undefined })) } : row));
      setMessage(`${response.data.savedCount} member records imported for ${memberImport.customer}.`);
      setMemberImport(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to import member records.");
    } finally {
      setBusy("");
    }
  }

  async function deleteCustomer(row: CustomerDataRow) {
    setBusy(`delete:${row.id}`);
    setMessage("");
    try {
      await deleteCustomerData(row.id);
      setRows((current) => current.filter((item) => item.id !== row.id));
      setDeleteCandidate(null);
      setMessage(`${row.customer} deleted.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to delete customer record.");
    } finally {
      setBusy("");
    }
  }

  function summarizeValidationErrors(errors: string[]) {
    const missingFields = new Map<string, number>();
    const rowIssues: string[] = [];
    const otherIssues: string[] = [];

    for (const issue of errors) {
      const rowMatch = /^Row\s+(\d+):\s+(.+)$/i.exec(issue);
      const message = rowMatch?.[2] ?? issue;
      const requiredMatch = /^(.+?)\s+is required\.?$/i.exec(message);
      if (requiredMatch) {
        const field = requiredMatch[1].trim();
        missingFields.set(field, (missingFields.get(field) ?? 0) + 1);
      }
      if (rowMatch) {
        rowIssues.push(`Row ${rowMatch[1]}: ${message}`);
      } else if (!requiredMatch) {
        otherIssues.push(issue);
      }
    }

    return {
      missingFields: [...missingFields.entries()],
      rowIssues,
      otherIssues
    };
  }

  return (
    <div className="grid">
      <PageHeader
        eyebrow="Company / customer intake"
        title="Companies / Customers"
        description="Import Excel, share secure intake links, and review submitted company or individual customer records."
        actions={
          <div className="row-actions">
            <a className="button" href="/customers/templates"><Settings2 size={16} /> Template settings</a>
          </div>
        }
      />
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Public intake link</h2>
            <span className="muted">Copy the right secure form link for a company or an individual customer.</span>
          </div>
          <button className="button primary" type="button" onClick={() => void copyBlankIntakeLink()} disabled={busy === "link"}>
            {busy === "link" ? <Loader2 size={16} /> : <Copy size={16} />}
            Copy link
          </button>
        </div>
        <div className="card-body">
          <div className="form-grid">
            <div className="field">
              <label htmlFor="link-coverage">Coverage type</label>
              <SearchableSelect id="link-coverage" value={selectedLinkCoverageType} onChange={setSelectedLinkCoverageType} options={coverageOptions} placeholder="Select coverage" />
            </div>
            <div className="field">
              <label htmlFor="link-form-type">Recipient type</label>
              <SearchableSelect
                id="link-form-type"
                value={selectedLinkFormType}
                onChange={(value) => setSelectedLinkFormType(value as "company" | "individual_customer")}
                options={[
                  { value: "company", label: "Company with members" },
                  { value: "individual_customer", label: "Individual customer" }
                ]}
              />
            </div>
          </div>
          <p className="muted" style={{ margin: "12px 0 0" }}>
            {selectedLinkFormType === "company"
              ? "Company links collect company/contact details and member census data when the template includes member columns."
              : "Customer links collect one individual customer's details without member upload."}
          </p>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Import company / customer Excel</h2>
        </div>
        <div className="card-body grid">
          <div className="form-grid">
            <div className="field">
              <label htmlFor="import-mode">Import as</label>
              <SearchableSelect
                id="import-mode"
                value={importMode}
                onChange={(value) => setImportMode(value as typeof importMode)}
                options={[
                  { value: "company_with_members", label: "Company with employee members" },
                  { value: "individual_customers", label: "Individual customer records" }
                ]}
              />
            </div>
            <div className="field">
              <label htmlFor="import-coverage">Coverage type</label>
              <SearchableSelect id="import-coverage" value={importCoverageType} onChange={setImportCoverageType} options={coverageOptions} placeholder="Select coverage" />
            </div>
            {importMode === "company_with_members" ? (
              <div className="field">
                <label htmlFor="import-company">Company name</label>
                <input className="input" id="import-company" value={importCompanyName} onChange={(event) => setImportCompanyName(event.target.value)} placeholder="Company name for employee rows" />
              </div>
            ) : null}
            <div className="field">
              <label htmlFor="import-contact-name">Contact person</label>
              <input className="input" id="import-contact-name" value={importContactName} onChange={(event) => setImportContactName(event.target.value)} placeholder="Primary contact name" />
            </div>
            <div className="field">
              <label htmlFor="import-contact-email">Contact email</label>
              <input className="input" id="import-contact-email" type="email" value={importContactEmail} onChange={(event) => setImportContactEmail(event.target.value)} placeholder="contact@example.com" />
            </div>
            <div className="field">
              <label htmlFor="import-contact-phone">Contact phone</label>
              <input className="input" id="import-contact-phone" value={importContactPhone} onChange={(event) => setImportContactPhone(event.target.value)} placeholder="+971 50 000 0000" />
            </div>
          </div>
          <label className="upload-zone" htmlFor="customer-excel" style={{ cursor: "pointer" }}>
            {busy === "import" ? <Loader2 size={24} className="spin-icon" /> : <UploadCloud size={24} />}
            <strong>{busy === "import" ? "Importing and validating Excel..." : "Choose Excel/CSV file"}</strong>
            <span className="muted">{busy === "import" ? "Parsing rows, normalizing data, and saving to the database." : "This creates reusable company / customer records, not a submission."}</span>
          </label>
          {busy === "import" ? <div className="indeterminate-track"><span /></div> : null}
          <input id="customer-excel" hidden type="file" accept=".xls,.xlsx,.csv" disabled={busy === "import"} onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void importFile(file);
            event.target.value = "";
          }} />
          {message ? <div className="alert alert-info">{message}</div> : null}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Company / customer records</h2>
        </div>
        <div className="card-body">
          <div className="table-toolbar">
            <div className="field table-search">
              <label htmlFor="customer-search">Search</label>
              <input className="input" id="customer-search" value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)} placeholder="Company, customer, email, phone, file..." />
            </div>
            <div className="row-actions">
              <SearchableSelect value={coverageFilter} onChange={setCoverageFilter} options={[{ value: "", label: "All coverage" }, ...coverageOptions]} />
              <SearchableSelect
                value={sourceFilter}
                onChange={setSourceFilter}
                options={[
                  { value: "", label: "All sources" },
                  { value: "public_form", label: "Public form" },
                  { value: "excel_upload", label: "Excel upload" },
                  { value: "broker_entry", label: "Broker entry" }
                ]}
              />
              <SearchableSelect
                value={recordTypeFilter}
                onChange={setRecordTypeFilter}
                options={[
                  { value: "", label: "All records" },
                  { value: "company", label: "Companies" },
                  { value: "individual", label: "Individual customers" }
                ]}
              />
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Company / customer</th>
                  <th>Contact</th>
                  <th>Coverage</th>
                  <th>Source</th>
                  <th>Members</th>
                  <th>Verification</th>
                  <th>Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.customer}</strong><span className="muted" style={{ display: "block" }}>{recordType(row) === "company" ? "Company record" : "Individual customer"}</span></td>
                    <td>
                      <strong>{String(row.contactDetails.fullName ?? "") || "-"}</strong>
                      <span className="muted" style={{ display: "block" }}>{[row.email, row.phone].filter(Boolean).join(" / ") || "No contact details"}</span>
                    </td>
                    <td>{row.coverageType}</td>
                    <td>{row.source.replaceAll("_", " ")}</td>
                    <td>{row.censusMembers.length}</td>
                    <td><StatusBadge status={verificationBadgeStatus(row.verificationStatus)} /></td>
                    <td>{row.updatedAt ? new Date(row.updatedAt).toLocaleString() : "-"}</td>
                    <td>
                      <div className="row-actions">
                        <a className="icon-button" href={`/customers/${row.id}`} title="View details"><Eye size={16} /></a>
                        <button className="icon-button" type="button" onClick={() => openEditor(row)} title="Edit customer"><Pencil size={16} /></button>
                        {recordType(row) === "company" ? (
                          <>
                            <button className="button table-action-button" type="button" onClick={() => void openMemberView(row)} title="View company members">
                              {busy === `member-view:${row.id}` ? <Loader2 size={16} className="spin-icon" /> : <Eye size={16} />}
                              View
                            </button>
                            <label className="button table-action-button" title="Import member census rows">
                              {busy === `member-import:${row.id}` ? <Loader2 size={16} className="spin-icon" /> : <UploadCloud size={16} />}
                              Members
                              <input hidden type="file" accept=".xls,.xlsx,.csv" onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) void previewMemberFile(row, file);
                                event.target.value = "";
                              }} />
                            </label>
                          </>
                        ) : null}
                        <button className="icon-button" type="button" onClick={() => {
                          setMessage("");
                          setDeleteCandidate(row);
                        }} title="Delete customer" disabled={busy === `delete:${row.id}`}>
                          {busy === `delete:${row.id}` ? <Loader2 size={16} className="spin-icon" /> : <Trash2 size={16} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!sortedRows.length ? <div className="empty-state"><strong>No company / customer records yet</strong><span className="muted">Copy an intake link or import Excel to create reusable records.</span></div> : null}
          {sortedRows.length && !filteredRows.length ? <div className="empty-state"><strong>No records match the filters</strong><span className="muted">Clear search, coverage, or source filters.</span></div> : null}
        </div>
      </div>

      {editor ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal-header">
              <div><p className="eyebrow">Company / customer record</p><h2 className="card-title">{editor.id ? "Edit record" : "Add record"}</h2></div>
              <button className="icon-button" type="button" onClick={() => setEditor(null)} title="Close"><X size={18} /></button>
            </div>
            <div className="grid">
              <div className="segmented-control" role="tablist" aria-label="Record form type">
                <button className={editor.formType === "company" ? "segment active" : "segment"} type="button" onClick={() => changeEditorFormType("company")}>
                  Company form
                  <span>For companies that may add employee/dependent members.</span>
                </button>
                <button className={editor.formType === "individual_customer" ? "segment active" : "segment"} type="button" onClick={() => changeEditorFormType("individual_customer")}>
                  Customer form
                  <span>For one individual customer with no member upload.</span>
                </button>
              </div>
              <div className="form-grid">
                {editorFields.filter((field) => field.type !== "member_table").map((field) => (
                  <EditorDynamicField
                    key={field.id}
                    field={field}
                    value={getEditorFieldValue(field)}
                    coverageTypes={coverageTypes}
                    onChange={(value) => updateEditorField(field, value)}
                  />
                ))}
              </div>
              {editor.formType === "company" && editorHasMemberField ? (
                <>
                  <div className="table-toolbar">
                    <div><strong>Member census</strong><div className="muted">Use this only when the company has employee or dependent census rows.</div></div>
                    <button className="button" type="button" onClick={() => setEditor({ ...editor, censusMembers: [...editor.censusMembers, { ...emptyMember }] })}><Plus size={16} /> Add row</button>
                  </div>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead><tr><th>Name</th><th>Relationship</th><th>DOB</th><th>Gender</th><th>Nationality</th><th>Category</th><th></th></tr></thead>
                      <tbody>
                        {editor.censusMembers.map((member, index) => (
                          <tr key={index}>
                            <td><input className="input table-input" value={member.employeeName} onChange={(event) => updateMember(index, "employeeName", event.target.value)} /></td>
                            <td><input className="input table-input" value={member.relationship ?? ""} onChange={(event) => updateMember(index, "relationship", event.target.value)} /></td>
                            <td><input className="input table-input" type="date" value={member.dateOfBirth ?? ""} onChange={(event) => updateMember(index, "dateOfBirth", event.target.value)} /></td>
                            <td><input className="input table-input" value={member.gender ?? ""} onChange={(event) => updateMember(index, "gender", event.target.value)} /></td>
                            <td><input className="input table-input" value={member.nationality ?? ""} onChange={(event) => updateMember(index, "nationality", event.target.value)} /></td>
                            <td><input className="input table-input" value={member.category ?? ""} onChange={(event) => updateMember(index, "category", event.target.value)} /></td>
                            <td><button className="icon-button" type="button" onClick={() => removeMember(index)}><Trash2 size={15} /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
              <div className="form-actions">
                <button className="button" type="button" onClick={() => setEditor(null)}>Cancel</button>
                <button className="button primary" type="button" onClick={() => void saveEditor()} disabled={busy === "save"}>
                  {busy === "save" ? <Loader2 size={16} /> : <Save size={16} />}
                  Save record
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {templateEditor ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal-header">
              <div><p className="eyebrow">Intake form</p><h2 className="card-title">Configure company / customer form</h2></div>
              <button className="icon-button" type="button" onClick={() => setTemplateEditor(null)} title="Close"><X size={18} /></button>
            </div>
            <div className="grid">
              <div className="form-grid">
                <div className="field"><label>Form name</label><input className="input" value={templateEditor.name} onChange={(event) => setTemplateEditor({ ...templateEditor, name: event.target.value })} /></div>
                <div className="field"><label>Description</label><input className="input" value={templateEditor.description ?? ""} onChange={(event) => setTemplateEditor({ ...templateEditor, description: event.target.value })} /></div>
                <div className="field">
                  <label>Form type</label>
                  <SearchableSelect
                    value={templateEditor.formType ?? "company"}
                    onChange={(value) => setTemplateEditor({ ...templateEditor, formType: value as "company" | "individual_customer", fields: defaultTemplateFields(value as "company" | "individual_customer", coverageTypes) })}
                    options={[
                      { value: "company", label: "Company form" },
                      { value: "individual_customer", label: "Customer form" }
                    ]}
                  />
                </div>
                <div className="field">
                  <label>Coverage type</label>
                  <SearchableSelect
                    value={templateEditor.coverageType ?? ""}
                    onChange={(value) => setTemplateEditor({ ...templateEditor, coverageType: value || null })}
                    options={[{ value: "", label: "Default form" }, ...coverageOptions]}
                  />
                </div>
                <label className="field" style={{ alignSelf: "center" }}>
                  <span>Default form</span>
                  <input type="checkbox" checked={templateEditor.isDefault} onChange={(event) => setTemplateEditor({ ...templateEditor, isDefault: event.target.checked })} />
                </label>
              </div>
              <div className="table-toolbar">
                <div><strong>Fields</strong><div className="muted">Map each field to normalized company / customer data used by submissions and portal automation.</div></div>
                <button className="button" type="button" onClick={() => setTemplateEditor({ ...templateEditor, fields: [...templateEditor.fields, { ...defaultField, id: `field${templateEditor.fields.length + 1}`, label: "New field" }] })}><Plus size={16} /> Add field</button>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Label</th><th>Type</th><th>Target</th><th>Options</th><th>Required</th><th></th></tr></thead>
                  <tbody>
                    {templateEditor.fields.map((field, index) => (
                      <tr key={index}>
                        <td><input className="input table-input" value={field.label} onChange={(event) => updateTemplateField(index, { label: event.target.value, id: event.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "") })} /></td>
                        <td>
                          <SearchableSelect
                            className="table-input"
                            value={field.type}
                            onChange={(value) => updateTemplateField(index, { type: value as IntakeFormField["type"] })}
                            options={["text", "email", "phone", "date", "number", "textarea", "select", "file", "member_table"].map((type) => ({ value: type, label: type }))}
                          />
                        </td>
                        <td>
                          <SearchableSelect
                            className="table-input"
                            value={field.target ?? ""}
                            onChange={(value) => updateTemplateField(index, {
                              target: value,
                              type: value === "policy.coverageType" ? "select" : field.type,
                              options: value === "policy.coverageType" ? coverageTypes.map((item) => item.name) : field.options
                            })}
                            options={targetsForFormType(templateEditor.formType ?? "company").map((target) => ({ value: target, label: target }))}
                          />
                        </td>
                        <td>
                          {field.target === "policy.coverageType" ? (
                            <span className="badge neutral">Master data</span>
                          ) : (
                            <input className="input table-input" value={(field.options ?? []).join(", ")} onChange={(event) => updateTemplateField(index, { options: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} placeholder="For select" />
                          )}
                        </td>
                        <td><input type="checkbox" checked={Boolean(field.required)} onChange={(event) => updateTemplateField(index, { required: event.target.checked })} /></td>
                        <td><button className="icon-button" type="button" onClick={() => setTemplateEditor({ ...templateEditor, fields: templateEditor.fields.filter((_, fieldIndex) => fieldIndex !== index) })}><Trash2 size={15} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="form-actions">
                <button className="button" type="button" onClick={() => setTemplateEditor(null)}>Cancel</button>
                <button className="button primary" type="button" onClick={() => void saveTemplateEditor()} disabled={busy === "template"}>
                  {busy === "template" ? <Loader2 size={16} /> : <Save size={16} />}
                  Save form
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {pendingImport ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal-header">
              <div><p className="eyebrow">Excel import review</p><h2 className="card-title">Confirm company / customer import</h2></div>
              <button className="icon-button" type="button" onClick={() => setPendingImport(null)} title="Close"><X size={18} /></button>
            </div>
            <div className="grid">
              {(() => {
                const validation = summarizeValidationErrors(pendingImport.validationErrors);
                const visibleRowIssues = validation.rowIssues.slice(0, 8);
                const remainingRows = Math.max(0, validation.rowIssues.length - visibleRowIssues.length);
                return (
                  <>
              <div className="alert alert-warning">
                <strong>{pendingImport.filename} parsed with {pendingImport.memberCount} member rows.</strong>
                <span>Review missing fields below. You can cancel and fix the Excel, or ignore these warnings and import the record.</span>
              </div>
              {pendingImport.validationErrors.length ? (
                <div className="alert alert-error">
                  <strong>Missing or invalid fields</strong>
                  {validation.missingFields.length ? (
                    <div className="validation-chip-list">
                      {validation.missingFields.map(([field, count]) => (
                        <span className="validation-chip" key={field}>
                          <strong>{field}</strong>
                          {count} {count === 1 ? "issue" : "issues"}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {visibleRowIssues.length ? (
                    <div className="validation-issue-list">
                      {visibleRowIssues.map((issue) => <span key={issue}>{issue}</span>)}
                      {remainingRows ? <span className="muted">+ {remainingRows} more row issues hidden.</span> : null}
                    </div>
                  ) : null}
                  {validation.otherIssues.map((issue) => <span key={issue}>{issue}</span>)}
                </div>
              ) : null}
                  </>
                );
              })()}
              <div className="form-actions">
                <button className="button" type="button" onClick={() => setPendingImport(null)}>Cancel import</button>
                <button className="button primary" type="button" disabled={busy === "import"} onClick={() => void saveSpreadsheetImport(pendingImport.filename, pendingImport.contentBase64, pendingImport.coverageType, pendingImport.importMode, pendingImport.companyName, pendingImport.contactName, pendingImport.contactEmail, pendingImport.contactPhone)}>
                  {busy === "import" ? <Loader2 size={16} /> : <Save size={16} />}
                  Ignore and import
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {memberImport ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal-header">
              <div><p className="eyebrow">Member Excel mapping</p><h2 className="card-title">{memberImport.customer}</h2></div>
              <button className="icon-button" type="button" onClick={() => setMemberImport(null)} title="Close"><X size={18} /></button>
            </div>
            <div className="grid">
              <div className="alert alert-info">
                <strong>{memberImport.preview.rowCount} rows found in {memberImport.filename}</strong>
                <span>Review column mapping before saving member records. Unknown columns become dynamic custom fields.</span>
              </div>
              {memberImport.preview.validationErrors.length ? (
                <div className="alert alert-warning">
                  <strong>Validation warnings</strong>
                  {memberImport.preview.validationErrors.slice(0, 6).map((issue) => <span key={issue}>{issue}</span>)}
                </div>
              ) : null}
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Excel column</th><th>System field</th><th>Sample</th></tr></thead>
                  <tbody>
                    {memberImport.preview.headers.map((header) => (
                      <tr key={header}>
                        <td><strong>{header}</strong></td>
                        <td>
                          <SearchableSelect
                            className="table-input"
                            value={memberImport.mapping[header] ?? "ignore"}
                            onChange={(value) => setMemberImport({ ...memberImport, mapping: { ...memberImport.mapping, [header]: value } })}
                            options={["employeeName", "firstName", "lastName", "dateOfBirth", "age", "gender", "maritalStatus", "nationality", "emiratesLocation", "salary", "salaryBand", "visaStatus", "passportNumber", "employeeNo", "mobileNumber", "email", "relationship", "category", "memberType", `custom:${header.toLowerCase().replace(/[^a-z0-9]+/g, "")}`, "ignore"].map((field) => ({ value: field, label: field }))}
                          />
                        </td>
                        <td>{String(memberImport.preview.sampleRows[0]?.[header] ?? "")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="form-actions">
                <button className="button" type="button" onClick={() => setMemberImport(null)}>Cancel</button>
                <button className="button" type="button" disabled={busy === "member-confirm"} onClick={() => void confirmMemberImport(true)}>Save mapping template</button>
                <button className="button primary" type="button" disabled={busy === "member-confirm"} onClick={() => void confirmMemberImport(false)}>
                  {busy === "member-confirm" ? <Loader2 size={16} className="spin-icon" /> : <Save size={16} />}
                  Import members
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {memberView ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal-header">
              <div>
                <p className="eyebrow">Company members</p>
                <h2 className="card-title">{memberView.company}</h2>
              </div>
              <button className="icon-button" type="button" onClick={() => setMemberView(null)} title="Close"><X size={18} /></button>
            </div>
            <div className="grid">
              <div className="alert alert-info">
                <strong>{memberView.members.length} member records</strong>
                <span>These are the employee/dependent rows available for portal submissions under this company.</span>
              </div>
              {memberView.members.length ? (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Employee no</th>
                        <th>Relationship</th>
                        <th>DOB</th>
                        <th>Age</th>
                        <th>Gender</th>
                        <th>Marital</th>
                        <th>Nationality</th>
                        <th>Location</th>
                        <th>Salary band</th>
                        <th>Category</th>
                        <th>Member type</th>
                        <th>Contact</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {memberView.members.map((member, index) => (
                        <tr key={"id" in member ? member.id : `${member.employeeName}-${index}`}>
                          <td><strong>{member.employeeName}</strong></td>
                          <td>{member.employeeNo ?? "-"}</td>
                          <td>{member.relationship ?? "-"}</td>
                          <td>{member.dateOfBirth ?? "-"}</td>
                          <td>{member.age ?? "-"}</td>
                          <td>{member.gender ?? "-"}</td>
                          <td>{member.maritalStatus ?? "-"}</td>
                          <td>{member.nationality ?? "-"}</td>
                          <td>{memberLocation(member)}</td>
                          <td>{member.salaryBand ?? "-"}</td>
                          <td>{member.category ?? "-"}</td>
                          <td>{member.memberType ?? "-"}</td>
                          <td>{memberContact(member)}</td>
                          <td><span className={"validationErrors" in member && member.validationErrors.length ? "badge warning" : "badge success"}>{"validationErrors" in member && member.validationErrors.length ? "review" : "ready"}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <strong>No members saved for this company</strong>
                  <span className="muted">Use the Members upload action to import employee/dependent rows.</span>
                </div>
              )}
              <div className="form-actions">
                <button className="button primary" type="button" onClick={() => setMemberView(null)}>Done</button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {deleteCandidate ? (
        <ConfirmModal
          eyebrow="Delete company / customer"
          title={deleteCandidate.customer}
          message="This company / customer record will be deleted only if no portal jobs or quotes already use its member records."
          confirmLabel="Delete record"
          tone="danger"
          isBusy={busy === `delete:${deleteCandidate.id}`}
          error={message && busy !== "import" ? message : undefined}
          onCancel={() => {
            if (busy !== `delete:${deleteCandidate.id}`) {
              setDeleteCandidate(null);
              setMessage("");
            }
          }}
          onConfirm={() => void deleteCustomer(deleteCandidate)}
        />
      ) : null}
    </div>
  );
}

function readFileBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result ?? "");
      resolve(value.includes(",") ? value.split(",").pop() ?? "" : value);
    };
    reader.onerror = () => reject(new Error("Unable to read selected file."));
    reader.readAsDataURL(file);
  });
}

function memberLocation(member: CustomerMember | CensusMember) {
  return ("emiratesLocation" in member ? member.emiratesLocation : undefined) ?? ("visaIssuanceEmirate" in member ? member.visaIssuanceEmirate : undefined) ?? "-";
}

function memberContact(member: CustomerMember | CensusMember) {
  const email = "email" in member ? member.email : undefined;
  const mobile = "mobileNumber" in member ? member.mobileNumber : undefined;
  return [email, mobile].filter(Boolean).join(" / ") || "-";
}

function targetsForFormType(formType: "company" | "individual_customer") {
  return formType === "company"
    ? fieldTargets.filter((target) => target !== "contact.fullName")
    : fieldTargets.filter((target) => target !== "company.companyName" && target !== "censusMembers");
}

function defaultTemplateFields(formType: "company" | "individual_customer", coverageTypes: CoverageType[]): IntakeFormField[] {
  return fieldsForTemplateType([
    { id: "companyName", label: "Company name", type: "text", required: true, target: "company.companyName" },
    { id: "fullName", label: "Customer name", type: "text", required: true, target: "contact.fullName" },
    { id: "email", label: "Email", type: "email", required: true, target: "contact.email" },
    { id: "phone", label: "Phone", type: "phone", required: false, target: "contact.phone" },
    { id: "coverageType", label: "Coverage type", type: "select", required: true, target: "policy.coverageType", options: coverageTypes.map((item) => item.name) },
    { id: "members", label: "Members", type: "member_table", required: false, target: "censusMembers" }
  ], formType);
}

function fieldsForTemplateType(fields: IntakeFormField[], formType: "company" | "individual_customer") {
  const allowedTargets = new Set(targetsForFormType(formType));
  return fields
    .filter((field) => !field.target || allowedTargets.has(field.target))
    .map((field) => field.target === "policy.coverageType" ? { ...field, type: "select" as const } : field);
}

function recordType(row: CustomerDataRow) {
  return String(row.companyDetails.companyName ?? "").trim() ? "company" : "individual";
}

function flattenEditorValues(row: CustomerDataRow) {
  const values: Record<string, string> = {};
  for (const [group, details] of [
    ["company", row.companyDetails],
    ["contact", row.contactDetails],
    ["policy", row.policyDetails]
  ] as const) {
    for (const [key, value] of Object.entries(details)) {
      values[`${group}.${key}`] = String(value ?? "");
    }
  }
  return values;
}

function buildDynamicDetails(values: Record<string, string>) {
  const output = {
    companyDetails: {} as Record<string, string>,
    contactDetails: {} as Record<string, string>,
    policyDetails: {} as Record<string, string>
  };
  for (const [target, value] of Object.entries(values)) {
    if (!value.trim()) continue;
    const [group, key] = target.split(".");
    if (!key) continue;
    if (group === "company") output.companyDetails[key] = value;
    if (group === "contact") output.contactDetails[key] = value;
    if (group === "policy") output.policyDetails[key] = value;
  }
  return output;
}

function defaultEditorFields(coverageTypes: CoverageType[]): IntakeFormField[] {
  return [
    { id: "companyName", label: "Company name", type: "text", required: false, target: "company.companyName" },
    { id: "fullName", label: "Individual customer name", type: "text", required: false, target: "contact.fullName" },
    { id: "email", label: "Email", type: "email", required: false, target: "contact.email" },
    { id: "phone", label: "Phone", type: "phone", required: false, target: "contact.phone" },
    { id: "coverageType", label: "Coverage type", type: "select", required: true, target: "policy.coverageType", options: coverageTypes.map((item) => item.name) },
    { id: "policyStartDate", label: "Policy start", type: "date", required: false, target: "policy.policyStartDate" },
    { id: "policyEndDate", label: "Policy end", type: "date", required: false, target: "policy.policyEndDate" }
  ];
}

function verificationBadgeStatus(status: CustomerDataRow["verificationStatus"]) {
  if (status === "verified") return "healthy";
  if (status === "rejected") return "failed";
  if (status === "needs_review") return "degraded";
  return "queued";
}

function EditorDynamicField({
  field,
  value,
  coverageTypes,
  onChange
}: {
  field: IntakeFormField;
  value: string;
  coverageTypes: CoverageType[];
  onChange: (value: string) => void;
}) {
  const label = `${field.label}${field.required ? " *" : ""}`;
  if (field.type === "member_table") return null;
  if (field.type === "select") {
    const options = field.target === "policy.coverageType" ? coverageTypes.map((item) => item.name) : field.target === "record.type" ? ["Company with members", "Individual customer"] : field.options ?? [];
    return (
      <div className="field">
        <label>{label}</label>
        <SearchableSelect
          value={value}
          onChange={onChange}
          options={[{ value: "", label: "Select" }, ...options.map((option) => ({ value: option, label: option }))]}
        />
      </div>
    );
  }
  if (field.type === "textarea") {
    return (
      <div className="field">
        <label>{label}</label>
        <textarea className="input" rows={4} value={value} onChange={(event) => onChange(event.target.value)} />
      </div>
    );
  }
  if (field.type === "file") {
    return (
      <div className="field">
        <label>{label}</label>
        <input className="input" type="file" onChange={(event) => onChange(event.target.files?.[0]?.name ?? "")} />
        {value ? <span className="muted">{value}</span> : null}
      </div>
    );
  }
  const inputType = field.type === "phone" ? "tel" : field.type;
  return (
    <div className="field">
      <label>{label}</label>
      <input className="input" type={inputType} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
