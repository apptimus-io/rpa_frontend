"use client";

import { Check, Copy, FileSpreadsheet, GitBranch, Loader2, MessageSquareWarning, Plus, Save, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { StatusBadge } from "@/components/ui/status-badge";
import { clonePortalTemplate, publishPortalTemplate, savePortalTemplate, testPortalTemplate } from "@/lib/api-client";
import type { CoverageType, DomSnapshot, Portal, PortalTemplate } from "@/types/domain";

type DraftState = {
  portalId: string;
  coverageType: string;
  coverageTypeCode: string;
  name: string;
  workflowType: "census_upload" | "benefits_builder" | "hybrid";
};

const workflowOptions = [
  { value: "hybrid", label: "Hybrid portal" },
  { value: "census_upload", label: "Census upload" },
  { value: "benefits_builder", label: "Benefits builder" }
];

function emptyDraft(portals: Portal[], coverageTypes: CoverageType[]): DraftState {
  const portal = portals[0];
  const coverage = coverageTypes.find((item) => item.code === "medical") ?? coverageTypes[0];
  return {
    portalId: portal?.id ?? "",
    coverageType: coverage?.name ?? "Medical",
    coverageTypeCode: coverage?.code ?? "medical",
    name: `${portal?.name ?? "Portal"} ${coverage?.name ?? "Medical"} template`,
    workflowType: (portal?.workflowType as DraftState["workflowType"]) ?? "hybrid"
  };
}

export function PortalTemplateBuilderPanel({
  initialTemplates,
  portals,
  coverageTypes,
  snapshots
}: {
  initialTemplates: PortalTemplate[];
  portals: Portal[];
  coverageTypes: CoverageType[];
  snapshots: DomSnapshot[];
}) {
  const [templates, setTemplates] = useState(initialTemplates);
  const [draft, setDraft] = useState<DraftState>(() => emptyDraft(portals, coverageTypes));
  const [portalFilter, setPortalFilter] = useState("");
  const [coverageFilter, setCoverageFilter] = useState("");
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");

  const portalOptions = portals.map((portal) => ({ value: portal.id, label: portal.name }));
  const coverageOptions = coverageTypes.map((coverage) => ({ value: coverage.code, label: coverage.name }));
  const filteredTemplates = useMemo(() => templates.filter((template) => {
    if (portalFilter && template.portalId !== portalFilter) return false;
    if (coverageFilter && template.coverageTypeCode !== coverageFilter && template.coverageType !== coverageTypes.find((item) => item.code === coverageFilter)?.name) return false;
    return true;
  }), [coverageFilter, coverageTypes, portalFilter, templates]);

  const approvedSnapshotOptions = snapshots
    .filter((snapshot) => snapshot.status === "approved")
    .map((snapshot) => ({ value: snapshot.id, label: `${snapshot.portalId} / ${snapshot.step} / v${snapshot.domVersion ?? 1}` }));

  function updateCoverage(code: string) {
    const coverage = coverageTypes.find((item) => item.code === code);
    setDraft((current) => ({
      ...current,
      coverageTypeCode: code,
      coverageType: coverage?.name ?? current.coverageType
    }));
  }

  async function createDraft() {
    setBusyId("create");
    setMessage("");
    try {
      const firstSnapshot = snapshots.find((snapshot) => snapshot.portalId === draft.portalId && snapshot.status === "approved");
      const response = await savePortalTemplate({
        ...draft,
        domSnapshotIds: firstSnapshot ? [firstSnapshot.id] : [],
        fieldMappings: { fields: [], submit: { type: "button", selectors: [] } },
        censusMapping: draft.workflowType === "benefits_builder" ? null : { columns: {}, valueMaps: {}, transforms: {} },
        dialogRules: [],
        submitRules: { action: "mapped_button_required" },
        quoteCaptureRules: { strategy: portals.find((portal) => portal.id === draft.portalId)?.quotePdfStrategy ?? "direct_download" },
        requiredSections: ["dom_snapshot", "field_mappings", "submit_rules", "quote_capture"]
      });
      setTemplates((current) => [response.data, ...current]);
      setMessage("Draft template created. Add approved mappings, census columns, and dialog rules before publishing.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to create template.");
    } finally {
      setBusyId("");
    }
  }

  async function runTest(template: PortalTemplate) {
    setBusyId(`test:${template.id}`);
    setMessage("");
    try {
      const response = await testPortalTemplate(template);
      setTemplates((current) => current.map((item) => item.id === template.id ? response.data.template ?? { ...item, testStatus: response.data.valid ? "passed" : "failed", testReport: { errors: response.data.errors } } : item));
      setMessage(response.data.valid ? "Template test passed. Publish is now available." : `Template test failed: ${response.data.errors.join(", ")}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to test template.");
    } finally {
      setBusyId("");
    }
  }

  async function publish(template: PortalTemplate) {
    setBusyId(`publish:${template.id}`);
    setMessage("");
    try {
      const response = await publishPortalTemplate(template.id);
      setTemplates((current) => current.map((item) => item.id === template.id ? response.data : item));
      setMessage("Template published. Live jobs can use it when the DOM and census versions match.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to publish template.");
    } finally {
      setBusyId("");
    }
  }

  async function clone(template: PortalTemplate) {
    setBusyId(`clone:${template.id}`);
    setMessage("");
    try {
      const response = await clonePortalTemplate(template.id);
      setTemplates((current) => [response.data, ...current]);
      setMessage("Template cloned as a draft for the next portal version.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to clone template.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="stack">
      {message ? <div className="alert info">{message}</div> : null}
      <Card title="Create portal template" action={<span className="badge info"><ShieldCheck size={14} /> Human approved</span>}>
        <div className="grid two">
          <label className="field">
            <span>Portal</span>
            <SearchableSelect value={draft.portalId} onChange={(portalId) => setDraft((current) => ({ ...current, portalId }))} options={portalOptions} placeholder="Select portal" />
          </label>
          <label className="field">
            <span>Coverage type</span>
            <SearchableSelect value={draft.coverageTypeCode} onChange={updateCoverage} options={coverageOptions} placeholder="Select coverage" />
          </label>
          <label className="field">
            <span>Template name</span>
            <input className="input" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} />
          </label>
          <label className="field">
            <span>Workflow pattern</span>
            <SearchableSelect value={draft.workflowType} onChange={(value) => setDraft((current) => ({ ...current, workflowType: value as DraftState["workflowType"] }))} options={workflowOptions} />
          </label>
        </div>
        <div className="alert warning" style={{ marginTop: 16 }}>
          Live automation will not use this draft until it has approved DOM snapshots, tested field mappings, approved census/dialog rules where needed, and published status.
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
          <button className="button primary" type="button" onClick={createDraft} disabled={!draft.portalId || busyId === "create"}>
            {busyId === "create" ? <Loader2 className="spin" size={16} /> : <Plus size={16} />} Create draft
          </button>
        </div>
      </Card>

      <Card title="Template library">
        <div className="filter-row" style={{ marginBottom: 16 }}>
          <SearchableSelect value={portalFilter} onChange={setPortalFilter} options={[{ value: "", label: "All portals" }, ...portalOptions]} />
          <SearchableSelect value={coverageFilter} onChange={setCoverageFilter} options={[{ value: "", label: "All coverage" }, ...coverageOptions]} />
        </div>
        <div className="grid">
          {filteredTemplates.map((template) => (
            <section className="card" key={template.id} style={{ padding: 0 }}>
              <div className="card-header">
                <div>
                  <h3 className="card-title">{template.name}</h3>
                  <div className="muted">{portalName(template.portalId, portals)} - {template.coverageType} - v{template.templateVersion}</div>
                </div>
                <StatusBadge status={template.status === "published" ? "healthy" : template.status === "testing" ? "processing" : "pending"} />
              </div>
              <div className="card-body">
                <div className="metric-grid four">
                  <TemplateMetric icon={<GitBranch size={16} />} label="Workflow" value={labelCase(template.workflowType)} />
                  <TemplateMetric icon={<ShieldCheck size={16} />} label="DOM versions" value={`${template.domSnapshotIds.length}`} />
                  <TemplateMetric icon={<FileSpreadsheet size={16} />} label="Census" value={template.censusMapping ? "Mapped" : "Not required"} />
                  <TemplateMetric icon={<MessageSquareWarning size={16} />} label="Dialogs" value={`${template.dialogRules?.length ?? 0}`} />
                </div>
                <div className="table-wrap" style={{ marginTop: 16 }}>
                  <table className="data-table">
                    <tbody>
                      <tr>
                        <th>Field mappings</th>
                        <td>{Array.isArray((template.fieldMappings as { fields?: unknown[] })?.fields) ? (template.fieldMappings as { fields: unknown[] }).fields.length : 0} approved fields</td>
                      </tr>
                      <tr>
                        <th>Submit rule</th>
                        <td>{Object.keys(template.submitRules ?? {}).length ? "Configured" : "Missing"}</td>
                      </tr>
                      <tr>
                        <th>PDF capture</th>
                        <td>{String((template.quoteCaptureRules as { strategy?: unknown })?.strategy ?? "direct_download")}</td>
                      </tr>
                      <tr>
                        <th>Test status</th>
                        <td><StatusBadge status={template.testStatus === "passed" ? "healthy" : template.testStatus === "failed" ? "failed" : "pending"} /></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap", marginTop: 16 }}>
                  <button className="button secondary" type="button" onClick={() => clone(template)} disabled={busyId === `clone:${template.id}`}>
                    <Copy size={16} /> Clone
                  </button>
                  <button className="button secondary" type="button" onClick={() => runTest(template)} disabled={busyId === `test:${template.id}`}>
                    {busyId === `test:${template.id}` ? <Loader2 className="spin" size={16} /> : <Check size={16} />} Test
                  </button>
                  <button className="button primary" type="button" onClick={() => publish(template)} disabled={template.testStatus !== "passed" || busyId === `publish:${template.id}`}>
                    <Save size={16} /> Publish
                  </button>
                </div>
              </div>
            </section>
          ))}
          {!filteredTemplates.length ? (
            <div className="empty-state">
              <strong>No portal templates yet</strong>
              <span className="muted">Run observation, approve DOM snapshots, then create a template for deterministic execution.</span>
            </div>
          ) : null}
        </div>
      </Card>

      <Card title="Approved DOM snapshots available">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Snapshot</th>
                <th>Portal</th>
                <th>Step</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {approvedSnapshotOptions.map((snapshot) => {
                const raw = snapshots.find((item) => item.id === snapshot.value);
                return (
                  <tr key={snapshot.value}>
                    <td>{snapshot.label}</td>
                    <td>{portalName(raw?.portalId ?? "", portals)}</td>
                    <td>{raw?.step ?? "-"}</td>
                    <td><StatusBadge status="healthy" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!approvedSnapshotOptions.length ? <div className="empty-state"><strong>No approved DOM snapshots</strong><span className="muted">Approve DOM versions from escalation review before publishing templates.</span></div> : null}
        </div>
      </Card>
    </div>
  );
}

function TemplateMetric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="metric-card">
      <div>{icon}</div>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function portalName(portalId: string, portals: Portal[]) {
  return portals.find((portal) => portal.id === portalId)?.name ?? portalId;
}

function labelCase(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
