"use client";

import { Check, Loader2, Save, Sparkles, UploadCloud } from "lucide-react";
import { useState } from "react";
import { StatusBadge } from "@/components/ui/status-badge";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { analyzeDomSnapshotVision, approveDomSnapshot, getDomSnapshotFields, publishPortalFieldMapping, savePortalFieldMappingDraft, suggestPortalFieldMapping, testPortalFieldMapping } from "@/lib/api-client";
import type { DomSnapshot, ExtractedDomField, GeminiVisionAnalysis, PortalFieldMappingPayload, SelectorCandidate } from "@/types/domain";

type MappingFieldType = PortalFieldMappingPayload["mappings"]["fields"][number]["type"];
type MappingEditorField = {
  fieldLabel: string;
  portalType: string;
  target: string;
  type: MappingFieldType;
  required: boolean;
  valueMap: string;
  selectorIndex: number;
  selectorCandidates: SelectorCandidate[];
  aiSuggestion?: {
    confidence: "high" | "medium" | "low";
    reason: string;
    requiresHumanReview: boolean;
  };
};
type MappingEditorState = {
  coverageType: string;
  fields: ExtractedDomField[];
  mappedFields: MappingEditorField[];
  submitCandidates: SelectorCandidate[];
  submitSelectorIndex: number;
  validation?: string;
};

const targetOptions = [
  { value: "ignore", label: "Do not map" },
  { value: "company.companyName", label: "Company name" },
  { value: "contact.fullName", label: "Contact / member name" },
  { value: "contact.email", label: "Email" },
  { value: "contact.phone", label: "Phone" },
  { value: "policy.coverageType", label: "Coverage type" },
  { value: "policy.policyStartDate", label: "Policy start date" },
  { value: "policy.policyEndDate", label: "Policy end date" },
  { value: "census.memberCount", label: "Member count" },
  { value: "census.location", label: "Location / emirate" },
  { value: "census.category", label: "Category" },
  { value: "census.salaryBand", label: "Salary band" }
];

const typeOptions: MappingFieldType[] = ["text", "select", "date", "checkbox", "file", "table"];
const typeSelectOptions = typeOptions.map((option) => ({ value: option, label: labelCase(option) }));

function statusFor(snapshot: DomSnapshot) {
  if (snapshot.status === "changed_pending_review") return "pending";
  if (snapshot.status === "approved") return "approved";
  if (snapshot.status === "superseded") return "cancelled";
  return "healthy";
}

export function DomSnapshotReviewPanel({ snapshots }: { snapshots: DomSnapshot[] }) {
  const [items, setItems] = useState(snapshots);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [mappingEditors, setMappingEditors] = useState<Record<string, MappingEditorState>>({});
  const [visionAnalyses, setVisionAnalyses] = useState<Record<string, GeminiVisionAnalysis>>({});

  async function approve(snapshotId: string) {
    setBusyId(snapshotId);
    setMessage("");
    try {
      await approveDomSnapshot(snapshotId);
      setItems((current) => current.map((item) => item.id === snapshotId ? { ...item, status: "approved" } : item));
      setMessage("DOM version approved. Future jobs can use this version after mappings are reviewed.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to approve DOM snapshot.");
    } finally {
      setBusyId("");
    }
  }

  async function loadFields(snapshot: DomSnapshot) {
    setBusyId(`fields:${snapshot.id}`);
    setMessage("");
    try {
      const response = await getDomSnapshotFields(snapshot.id);
      setMappingEditors((current) => ({
        ...current,
        [snapshot.id]: defaultEditorFromFields(response.data.fields)
      }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load DOM fields.");
    } finally {
      setBusyId("");
    }
  }

  async function suggestMapping(snapshot: DomSnapshot) {
    setBusyId(`suggest:${snapshot.id}`);
    setMessage("");
    try {
      const response = await suggestPortalFieldMapping(snapshot.id);
      setMappingEditors((current) => ({
        ...current,
        [snapshot.id]: editorFromMapping(response.data.mapping)
      }));
      setMessage(`Advisory draft ${response.data.draftMappingId} loaded. Review every row before publishing.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to generate advisory mapping draft.");
    } finally {
      setBusyId("");
    }
  }

  async function analyzeVision(snapshot: DomSnapshot) {
    setBusyId(`vision:${snapshot.id}`);
    setMessage("");
    try {
      const response = await analyzeDomSnapshotVision(snapshot.id);
      setVisionAnalyses((current) => ({ ...current, [snapshot.id]: response.data }));
      setMessage(response.data.configured ? "Vision analysis completed. Review the advisory notes before publishing mappings." : "Vision analysis is not configured. Manual screenshot review is required.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to run Vision analysis.");
    } finally {
      setBusyId("");
    }
  }

  async function saveMapping(snapshot: DomSnapshot, publish = false) {
    const editor = mappingEditors[snapshot.id];
    if (!editor?.coverageType.trim()) {
      setMessage("Coverage type is required before saving a portal mapping.");
      return;
    }
    if (!editor.mappedFields.some((field) => field.target !== "ignore")) {
      setMessage("Map at least one portal field before saving.");
      return;
    }
    if (!editor.submitCandidates.length) {
      setMessage("Select a submit or generate quote button before saving.");
      return;
    }

    setBusyId(`${publish ? "publish" : "draft"}:${snapshot.id}`);
    setMessage("");
    try {
      const payload = mappingPayload(snapshot, editor);
      const validation = await testPortalFieldMapping(payload);
      if (!validation.data.valid) {
        setMappingEditors((current) => ({ ...current, [snapshot.id]: { ...editor, validation: validation.data.errors.join("\n") } }));
        setMessage("Mapping needs review before it can be published.");
        return;
      }
      if (publish) {
        await publishPortalFieldMapping(payload);
        setMessage("Published mapping saved. Agent jobs can now use this approved DOM version.");
      } else {
        await savePortalFieldMappingDraft(payload);
        setMessage("Draft mapping saved.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save portal mapping.");
    } finally {
      setBusyId("");
    }
  }

  function updateEditor(snapshotId: string, patch: Partial<MappingEditorState>) {
    setMappingEditors((current) => ({ ...current, [snapshotId]: { ...current[snapshotId], ...patch } }));
  }

  function updateField(snapshotId: string, index: number, patch: Partial<MappingEditorField>) {
    setMappingEditors((current) => {
      const editor = current[snapshotId];
      if (!editor) return current;
      return {
        ...current,
        [snapshotId]: {
          ...editor,
          mappedFields: editor.mappedFields.map((field, fieldIndex) => fieldIndex === index ? { ...field, ...patch } : field)
        }
      };
    });
  }

  return (
    <div className="grid">
      {message ? <div className="alert alert-info">{message}</div> : null}
      <div className="alert alert-info">
        <strong>Purpose of Approve DOM</strong>
        <span>It approves this exact portal form version for automation. Jobs still need a published field mapping before the agent can fill and submit the form.</span>
      </div>
      {items.map((snapshot) => {
        const editor = mappingEditors[snapshot.id];
        const vision = visionAnalyses[snapshot.id];
        return (
          <div className="card" style={{ padding: 0, overflow: "hidden" }} key={snapshot.id}>
            <div className="card-header" style={{ alignItems: "flex-start", gap: 16 }}>
              <div style={{ minWidth: 0 }}>
                <div className="muted" style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase" }}>DOM version review</div>
                <strong>{snapshot.portalId} / {snapshot.step} / v{snapshot.domVersion ?? 1}</strong>
                <div className="muted" style={{ overflowWrap: "anywhere" }}>{snapshot.jobId} - {snapshot.fingerprint} - {snapshot.routeFingerprint ?? "route pending"}</div>
              </div>
              <div className="form-actions" style={{ marginLeft: "auto", padding: 0, flexShrink: 0 }}>
                <StatusBadge status={statusFor(snapshot)} />
                {snapshot.status === "changed_pending_review" ? (
                  <button className="button primary" type="button" onClick={() => void approve(snapshot.id)} disabled={busyId === snapshot.id} style={{ whiteSpace: "nowrap" }}>
                    {busyId === snapshot.id ? <Loader2 size={16} className="spin-icon" /> : <Check size={16} />}
                    Approve DOM
                  </button>
                ) : null}
              </div>
            </div>
            <div className="card-body">
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 14 }}>
              <div className="grid">
                {snapshot.changeReport ? (
                  <div className="alert alert-warning">
                    <strong>{snapshot.changeReport.summary}</strong>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 8, marginTop: 8 }}>
                      <span>Added: {snapshot.changeReport.addedFields.join(", ") || "none"}</span>
                      <span>Removed: {snapshot.changeReport.removedFields.join(", ") || "none"}</span>
                      <span>Affected mappings: {snapshot.changeReport.possibleAffectedMappings.join(", ") || "none"}</span>
                    </div>
                  </div>
                ) : null}
                <div className="card" style={{ padding: 12 }}>
                  <div className="table-toolbar">
                    <div>
                      <strong>Approved mapping workbench</strong>
                      <div className="muted">Publish only reviewed fields. Agent jobs use these selectors exactly, with no live guessing.</div>
                    </div>
                    <button className="button" type="button" onClick={() => void loadFields(snapshot)} disabled={busyId === `fields:${snapshot.id}`} style={{ whiteSpace: "nowrap" }}>
                      {busyId === `fields:${snapshot.id}` ? <Loader2 size={16} className="spin-icon" /> : <UploadCloud size={16} />}
                      Load fields
                    </button>
                    <button className="button" type="button" onClick={() => void suggestMapping(snapshot)} disabled={busyId === `suggest:${snapshot.id}`} style={{ whiteSpace: "nowrap" }}>
                      {busyId === `suggest:${snapshot.id}` ? <Loader2 size={16} className="spin-icon" /> : <Sparkles size={16} />}
                      Generate draft
                    </button>
                    <button className="button" type="button" onClick={() => void analyzeVision(snapshot)} disabled={busyId === `vision:${snapshot.id}`} style={{ whiteSpace: "nowrap" }}>
                      {busyId === `vision:${snapshot.id}` ? <Loader2 size={16} className="spin-icon" /> : <Sparkles size={16} />}
                      Vision analysis
                    </button>
                  </div>
                  {vision ? <VisionAnalysisPanel analysis={vision} /> : null}
                  {editor ? (
                    <div className="grid">
                      <div className="field">
                        <label>Coverage type</label>
                        <input className="input" value={editor.coverageType} onChange={(event) => updateEditor(snapshot.id, { coverageType: event.target.value })} placeholder="Medical, Motor Fleet..." />
                      </div>
                      {!editor.fields.length ? (
                        <div className="alert alert-warning">
                          <strong>No form controls detected</strong>
                          <span>This DOM snapshot does not contain usable inputs or buttons. Rerun discovery after the agent reaches the actual quotation form.</span>
                        </div>
                      ) : (
                        <div className="table-wrap">
                          <table className="data-table">
                            <thead>
                              <tr>
                                <th>Portal field</th>
                                <th>Map to</th>
                                <th>Type</th>
                                <th>Required</th>
                                <th>Approved selector</th>
                                <th>Value map</th>
                                <th>Review</th>
                              </tr>
                            </thead>
                            <tbody>
                              {editor.mappedFields.map((field, index) => (
                                <tr key={`${field.fieldLabel}-${index}`}>
                                  <td>
                                    <strong>{field.fieldLabel}</strong>
                                    <div className="muted">{field.portalType}</div>
                                  </td>
                                  <td>
                                    <SearchableSelect value={field.target} onChange={(value) => updateField(snapshot.id, index, { target: value })} options={targetOptions} />
                                  </td>
                                  <td>
                                    <SearchableSelect value={field.type} onChange={(value) => updateField(snapshot.id, index, { type: value as MappingFieldType })} options={typeSelectOptions} />
                                  </td>
                                  <td>
                                    <input type="checkbox" checked={field.required} disabled={field.target === "ignore"} onChange={(event) => updateField(snapshot.id, index, { required: event.target.checked })} />
                                  </td>
                                  <td>
                                    <SearchableSelect
                                      value={String(field.selectorIndex)}
                                      onChange={(value) => updateField(snapshot.id, index, { selectorIndex: Number(value) })}
                                      options={field.selectorCandidates.map((selector, selectorIndex) => ({ value: String(selectorIndex), label: `${selector.strategy}: ${selector.value}` }))}
                                    />
                                  </td>
                                  <td>
                                    {field.type === "select" ? (
                                      <textarea
                                        className="input"
                                        rows={3}
                                        value={field.valueMap}
                                        onChange={(event) => updateField(snapshot.id, index, { valueMap: event.target.value })}
                                        placeholder={"Normalized=Portal option\nCategory B=Plan B"}
                                      />
                                    ) : <span className="muted">-</span>}
                                  </td>
                                  <td>
                                    {field.aiSuggestion ? (
                                      <div className={`badge ${field.aiSuggestion.requiresHumanReview ? "warning" : "success"}`} title={field.aiSuggestion.reason}>
                                        {field.aiSuggestion.confidence}
                                      </div>
                                    ) : <span className="muted">Manual</span>}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      <div className="field">
                        <label>Submit / generate quote button</label>
                        <SearchableSelect
                          value={String(editor.submitSelectorIndex)}
                          onChange={(value) => updateEditor(snapshot.id, { submitSelectorIndex: Number(value) })}
                          options={editor.submitCandidates.map((selector, index) => ({ value: String(index), label: `${selector.strategy}: ${selector.value}` }))}
                        />
                      </div>
                      {editor.validation ? <div className="alert alert-warning"><strong>Validation</strong><span style={{ whiteSpace: "pre-wrap" }}>{editor.validation}</span></div> : null}
                      <div className="form-actions">
                        <button className="button" type="button" onClick={() => void saveMapping(snapshot, false)} disabled={busyId === `draft:${snapshot.id}` || !editor.fields.length}>
                          {busyId === `draft:${snapshot.id}` ? <Loader2 size={16} className="spin-icon" /> : <Save size={16} />}
                          Save draft
                        </button>
                        <button className="button primary" type="button" onClick={() => void saveMapping(snapshot, true)} disabled={busyId === `publish:${snapshot.id}` || !editor.fields.length}>
                          {busyId === `publish:${snapshot.id}` ? <Loader2 size={16} className="spin-icon" /> : <Check size={16} />}
                          Publish mapping
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
                <details className="card" style={{ padding: 12 }}>
                  <summary style={{ cursor: "pointer", fontWeight: 700 }}>Advanced DOM evidence</summary>
                  <div className="muted" style={{ margin: "8px 0 10px" }}>Raw sanitized DOM is shown for audit/debug only. Staff do not need to edit it.</div>
                  <pre style={{ whiteSpace: "pre-wrap", fontSize: 12, color: "var(--text-muted)", maxHeight: 260, overflow: "auto", overflowWrap: "anywhere", margin: 0 }}>{snapshot.sanitizedDom}</pre>
                </details>
              </div>
            </div>
            </div>
          </div>
        );
      })}
      {!items.length ? <div className="empty-state"><strong>No DOM snapshots yet</strong><span className="muted">Agent observations will appear after portal jobs run.</span></div> : null}
    </div>
  );
}

function VisionAnalysisPanel({ analysis }: { analysis: GeminiVisionAnalysis }) {
  return (
    <div className={analysis.configured ? "alert alert-info" : "alert alert-warning"}>
      <strong>Vision Intelligence advisory</strong>
      <span>{analysis.summary}</span>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10, marginTop: 10 }}>
        <VisionList title="Visible groups" items={analysis.visibleFieldGroups} />
        <VisionList title="Missing DOM signals" items={analysis.missingDomSignals} />
        <VisionList title="Selector risks" items={analysis.selectorRisks} />
        <VisionList title="Human review" items={analysis.recommendedHumanReview} />
      </div>
      {analysis.detectedFields.length ? (
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Visible field</th>
                <th>Type</th>
                <th>Location</th>
                <th>Confidence</th>
              </tr>
            </thead>
            <tbody>
              {analysis.detectedFields.slice(0, 12).map((field, index) => (
                <tr key={`${field.label}-${index}`}>
                  <td><strong>{field.label}</strong><div className="muted">{field.reason}</div></td>
                  <td>{field.fieldType}</td>
                  <td>{field.visualLocation ?? "-"}</td>
                  <td><span className={`badge ${field.confidence === "high" ? "success" : "warning"}`}>{field.confidence}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <div className="muted" style={{ marginTop: 10 }}>
        Advisory only: Vision output cannot publish mappings or submit forms. Staff must approve selectors manually.
      </div>
    </div>
  );
}

function VisionList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <strong>{title}</strong>
      {items.length ? (
        <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
          {items.slice(0, 6).map((item) => <li key={item}>{item}</li>)}
        </ul>
      ) : <div className="muted">None reported</div>}
    </div>
  );
}

function defaultEditorFromFields(fields: ExtractedDomField[]): MappingEditorState {
  const usableFields = fields.filter((field) => field.selectorCandidates.length);
  const submitFields = usableFields.filter((field) => field.type === "button" || /quote|submit|generate|proceed|download/i.test(field.label));
  const submitCandidates = submitFields.flatMap((field) => field.selectorCandidates);
  return {
    coverageType: "",
    fields: usableFields,
    mappedFields: usableFields
      .filter((field) => field.type !== "button")
      .map((field) => ({
        fieldLabel: field.label,
        portalType: field.type,
        target: suggestTarget(field.label),
        type: normalizeMappingType(field.type),
        required: suggestTarget(field.label) !== "ignore",
        valueMap: "",
        selectorIndex: 0,
        selectorCandidates: field.selectorCandidates
      })),
    submitCandidates: submitCandidates.length ? submitCandidates : [{ strategy: "role", value: "button:Generate Quotation PDF", priority: 1 }],
    submitSelectorIndex: 0
  };
}

function editorFromMapping(mapping: PortalFieldMappingPayload): MappingEditorState {
  const mappedFields = mapping.mappings.fields.map((field) => ({
    fieldLabel: field.target,
    portalType: field.type,
    target: field.target,
    type: field.type === "button" ? "text" : field.type,
    required: field.required,
    valueMap: stringifyValueMap(field.valueMap),
    selectorIndex: 0,
    selectorCandidates: field.selectors,
    aiSuggestion: field.aiSuggestion
  }));
  return {
    coverageType: mapping.coverageType,
    fields: [],
    mappedFields,
    submitCandidates: mapping.mappings.submit.selectors,
    submitSelectorIndex: 0
  };
}

function suggestTarget(label: string) {
  const normalized = label.toLowerCase();
  if (/company|business|trade name/.test(normalized)) return "company.companyName";
  if (/full name|applicant|employee name|member name|insured name/.test(normalized)) return "contact.fullName";
  if (/e-?mail/.test(normalized)) return "contact.email";
  if (/phone|mobile|tel/.test(normalized)) return "contact.phone";
  if (/coverage type|plan type|insurance type/.test(normalized)) return "policy.coverageType";
  if (/start/.test(normalized) && /date|policy/.test(normalized)) return "policy.policyStartDate";
  if (/end|expiry|expiration/.test(normalized)) return "policy.policyEndDate";
  if (/members covered|member count|census|number of members/.test(normalized)) return "census.memberCount";
  if (/location|emirate|residence/.test(normalized)) return "census.location";
  if (/category/.test(normalized)) return "census.category";
  if (/salary/.test(normalized)) return "census.salaryBand";
  return "ignore";
}

function normalizeMappingType(type: string): MappingFieldType {
  if (type === "select") return "select";
  if (type === "date") return "date";
  if (type === "checkbox") return "checkbox";
  if (type === "file") return "file";
  return "text";
}

function mappingPayload(snapshot: DomSnapshot, editor: MappingEditorState): PortalFieldMappingPayload {
  const fields = editor.mappedFields
    .filter((field) => field.target !== "ignore")
    .map((field) => {
      const selector = field.selectorCandidates[field.selectorIndex] ?? field.selectorCandidates[0];
      return {
        target: field.target,
        type: field.type,
        required: field.required,
        selectors: [{ ...selector, priority: 1 }],
        ...(field.type === "select" ? { valueMap: parseValueMap(field.valueMap) } : {}),
        verification: { rule: field.type === "select" ? "selected_label_equals" : field.type === "checkbox" ? "checked_equals" : "value_equals" }
      };
    });
  const submitSelector = editor.submitCandidates[editor.submitSelectorIndex] ?? editor.submitCandidates[0];
  return {
    portalId: snapshot.portalId,
    coverageType: editor.coverageType.trim(),
    domSnapshotId: snapshot.id,
    mappings: {
      fields,
      submit: {
        type: "button",
        selectors: [{ ...submitSelector, priority: 1 }],
        verification: { rule: "exists" }
      }
    },
    requiredFields: fields.filter((field) => field.required).map((field) => field.target)
  };
}

function parseValueMap(value: string) {
  return Object.fromEntries(value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [key, ...rest] = line.split("=");
      return [key.trim(), (rest.join("=") || key).trim()];
    })
    .filter(([key]) => key));
}

function stringifyValueMap(value?: Record<string, string>) {
  return value ? Object.entries(value).map(([key, mapped]) => `${key}=${mapped}`).join("\n") : "";
}

function labelCase(value: string) {
  return value.replace(/_/g, " ").replace(/^./, (char) => char.toUpperCase());
}
