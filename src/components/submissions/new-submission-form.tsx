"use client";

import { CheckCircle2, Database, Loader2, Send, UserPlus } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { StatusBadge } from "@/components/ui/status-badge";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { createSubmission, getCustomerMembers } from "@/lib/api-client";
import type { CensusMember, CoverageType, CreateSubmissionResponse, CustomerDataRow, CustomerMember, Portal } from "@/types/domain";

type QueueResult = {
  customerId: string;
  customer: string;
  response: CreateSubmissionResponse;
};

type DisplayMember = Pick<CustomerMember, "id" | "employeeName" | "employeeNo" | "relationship" | "dateOfBirth" | "gender" | "category" | "salaryBand" | "emiratesLocation" | "nationality" | "validationErrors"> & {
  visaIssuanceEmirate?: string | null;
};

type QuoteGroupBy = "location" | "category" | "salaryBand" | "nationality";

type QuoteGroupPreview = {
  key: string;
  customerName: string;
  groupBy: QuoteGroupBy;
  groupValue: string;
  label: string;
  memberCount: number;
  categories: string[];
  salaryBands: string[];
  nationalities: string[];
};

export function NewSubmissionForm({
  portals,
  customers,
  coverageTypes
}: {
  portals: Portal[];
  customers: CustomerDataRow[];
  coverageTypes: CoverageType[];
}) {
  const selectablePortals = useMemo(() => portals.filter((portal) => portal.credentialsConfigured && portal.health !== "offline"), [portals]);
  const verifiedCustomers = useMemo(() => customers.filter(isApprovedCustomer), [customers]);
  const initialCoverageType = useMemo(() => {
    const firstApproved = verifiedCustomers[0];
    const matchingCoverage = firstApproved ? coverageTypes.find((coverage) => matchesCoverage(firstApproved, coverage.name, coverageTypes)) : null;
    return matchingCoverage?.name ?? firstApproved?.coverageType ?? coverageTypes[0]?.name ?? customers[0]?.coverageType ?? "";
  }, [coverageTypes, customers, verifiedCustomers]);
  const [coverageType, setCoverageType] = useState(initialCoverageType);
  const [selectedPortalIds, setSelectedPortalIds] = useState<string[]>(selectablePortals.map((portal) => portal.id));
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
  const [membersByCustomer, setMembersByCustomer] = useState<Record<string, CustomerMember[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<QueueResult[]>([]);
  const coverageOptions = coverageTypes.map((item) => ({ value: item.name, label: item.name }));

  const matchingCustomers = useMemo(
    () => customers.filter((item) => matchesCoverage(item, coverageType, coverageTypes) && isApprovedCustomer(item)),
    [coverageType, coverageTypes, customers]
  );
  const unverifiedMatchingCount = useMemo(
    () => customers.filter((item) => matchesCoverage(item, coverageType, coverageTypes) && !isApprovedCustomer(item)).length,
    [coverageType, coverageTypes, customers]
  );

  const selectedCustomers = useMemo(
    () => matchingCustomers.filter((item) => selectedCustomerIds.includes(item.id)),
    [matchingCustomers, selectedCustomerIds]
  );

  const selectedPortalCount = selectedPortalIds.length;
  const membersForCustomer = (customer: CustomerDataRow): DisplayMember[] => {
    const loadedMembers = membersByCustomer[customer.id] ?? [];
    if (loadedMembers.length) return loadedMembers;
    return customer.censusMembers.map((member, index) => displayMemberFromCensus(member, customer.id, index));
  };
  const includedMemberCount = selectedCustomers.reduce((total, customer) => total + membersForCustomer(customer).length, 0);
  const quoteGroupBy = useMemo(() => chooseQuoteGroupBy(selectedCustomers.flatMap((customer) => membersForCustomer(customer))), [membersByCustomer, selectedCustomers]);
  const quoteGroups = useMemo(() => selectedCustomers.flatMap((customer) => buildQuoteGroupPreview(customer, membersForCustomer(customer), quoteGroupBy)), [membersByCustomer, quoteGroupBy, selectedCustomers]);
  const locationBatchCount = quoteGroups.length;
  const totalJobCount = locationBatchCount * selectedPortalCount;

  useEffect(() => {
    for (const customer of selectedCustomers) {
      if (customer.censusMembers.length > 0 && !membersByCustomer[customer.id]) {
        void loadMembers(customer.id);
      }
    }
  }, [membersByCustomer, selectedCustomers]);

  async function handleSubmit() {
    setError("");
    setResults([]);

    if (!coverageTypes.some((item) => item.name === coverageType)) {
      setError("Select a coverage type from master data.");
      return;
    }

    if (selectedCustomers.length === 0) {
      setError("Select at least one company / customer record for this coverage type.");
      return;
    }

    if (selectedPortalIds.length === 0) {
      setError("Select at least one portal with configured credentials.");
      return;
    }

    setIsSubmitting(true);
    try {
      const queued: QueueResult[] = [];
      for (const customer of selectedCustomers) {
        const response = await createSubmission({
          customer: customer.customer,
          coverageType,
          portalIds: selectedPortalIds,
          documentCount: 0,
          customerDataId: customer.id,
          quoteGroupBy
        });
        queued.push({ customerId: customer.id, customer: customer.customer, response });
        setResults([...queued]);
      }
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "Unable to queue submissions.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function togglePortal(portalId: string) {
    setSelectedPortalIds((current) => (
      current.includes(portalId)
        ? current.filter((id) => id !== portalId)
        : [...current, portalId]
    ));
  }

  function toggleCustomer(customerId: string) {
    setSelectedCustomerIds((current) => (
      current.includes(customerId)
        ? current.filter((id) => id !== customerId)
        : [...current, customerId]
    ));
  }

  async function loadMembers(customerId: string) {
    setIsLoadingMembers(true);
    try {
      const response = await getCustomerMembers(customerId);
      setMembersByCustomer((current) => ({ ...current, [customerId]: response.data }));
    } catch {
      setMembersByCustomer((current) => ({ ...current, [customerId]: [] }));
    } finally {
      setIsLoadingMembers(false);
    }
  }

  function changeCoverageType(nextCoverageType: string) {
    setCoverageType(nextCoverageType);
    setSelectedCustomerIds([]);
    setResults([]);
    setError("");
  }

  function toggleAllCustomers() {
    setSelectedCustomerIds((current) => {
      const selectingAll = current.length !== matchingCustomers.length;
      return selectingAll ? matchingCustomers.map((item) => item.id) : [];
    });
  }

  return (
    <div className="submission-builder-layout">
      <div className="grid submission-builder-main">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Company / customer batch</h2>
            <StatusBadge status={selectedCustomers.length ? "healthy" : "pending"} />
          </div>
          <div className="card-body grid">
            <div className="submission-builder-controls">
              <div className="field">
                <label htmlFor="coverage">Coverage type</label>
                <SearchableSelect id="coverage" value={coverageType} onChange={changeCoverageType} options={coverageOptions} placeholder="Select coverage" />
              </div>
              <div className="field">
                <label>Queue summary</label>
                <div className="queue-summary submission-queue-summary" aria-live="polite">
                  <span><strong>{selectedCustomers.length}</strong><small>records</small></span>
                  <span><strong>{includedMemberCount}</strong><small>census members</small></span>
                  <span><strong>{locationBatchCount}</strong><small>quote groups</small></span>
                  <span><strong>{selectedPortalCount}</strong><small>portals</small></span>
                  <span><strong>{totalJobCount}</strong><small>jobs</small></span>
                </div>
              </div>
            </div>

            {matchingCustomers.length ? (
              <>
                <div className="table-toolbar submission-table-toolbar">
                  <div>
                    <strong>{matchingCustomers.length} saved company / customer records</strong>
                    <div className="muted">Select companies or individual customers to queue. Excel imports and intake forms both appear here by coverage type.</div>
                  </div>
                  <button className="button compact-button" type="button" onClick={toggleAllCustomers}>
                    {selectedCustomerIds.length === matchingCustomers.length ? "Clear all" : "Select all"}
                  </button>
                </div>
                <div className="table-wrap submission-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th></th>
                        <th>Company / customer</th>
                        <th>Contact</th>
                        <th>Source</th>
                        <th>Members</th>
                        <th>Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {matchingCustomers.map((customer) => (
                        <tr key={customer.id}>
                          <td>
                            <input
                              aria-label={`Select ${customer.customer}`}
                              type="checkbox"
                              checked={selectedCustomerIds.includes(customer.id)}
                              onChange={() => toggleCustomer(customer.id)}
                            />
                          </td>
                          <td>
                            <strong>{customer.customer}</strong>
                            <span className="muted" style={{ display: "block" }}>{customer.sourceFilename ?? "Company / customer record"}</span>
                          </td>
                          <td>{customer.email || customer.phone || "-"}</td>
                          <td>{customer.source.replaceAll("_", " ")}</td>
                          <td>{customer.censusMembers.length}</td>
                          <td>{customer.updatedAt ? new Date(customer.updatedAt).toLocaleString() : "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {selectedCustomers.length ? (
                  <div className="card" style={{ padding: 14 }}>
                    <div className="table-toolbar">
                      <div>
                        <strong>Quotation groups</strong>
                        <div className="muted">The system automatically groups selected data by {quoteGroupLabel(quoteGroupBy).toLowerCase()} and creates one quotation per group for each selected insurance provider.</div>
                      </div>
                      {isLoadingMembers ? <span className="badge neutral"><Loader2 size={14} className="spin-icon" /> Loading</span> : null}
                    </div>
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead><tr><th>Quote group</th><th>Company / customer</th><th>Members</th><th>Categories</th><th>Salary bands</th><th>Nationalities</th><th>Portals</th><th>Jobs</th></tr></thead>
                        <tbody>
                          {quoteGroups.map((group) => (
                            <tr key={group.key}>
                              <td><strong>{group.label}</strong><span className="muted" style={{ display: "block" }}>Grouped by {quoteGroupLabel(group.groupBy).toLowerCase()}</span></td>
                              <td>{group.customerName}</td>
                              <td>{group.memberCount}</td>
                              <td>{formatGroupValues(group.categories)}</td>
                              <td>{formatGroupValues(group.salaryBands)}</td>
                              <td>{formatGroupValues(group.nationalities)}</td>
                              <td>{selectedPortalCount}</td>
                              <td>{selectedPortalCount}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {!quoteGroups.length ? (
                      <div className="empty-state compact">
                        <strong>{isLoadingMembers ? "Loading saved members..." : "No saved members found"}</strong>
                        <span className="muted">{isLoadingMembers ? "Please wait while member rows are loaded from the database." : "This selection will queue one provider quotation without member census rows."}</span>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </>
            ) : (
              <div className="empty-state submission-empty-state">
                <div className="empty-state-icon"><Database size={24} /></div>
                <strong>No approved company / customer records for {coverageType || "this coverage type"}</strong>
                <span className="muted">
                  {unverifiedMatchingCount
                    ? `${unverifiedMatchingCount} record(s) for this coverage type still need verification before submission.`
                    : "Create or import reusable company / customer records first. They will appear here automatically after verification."}
                </span>
                <div className="empty-state-actions">
                  <Link className="button primary" href={unverifiedMatchingCount ? "/customers/verification" : "/customers"}><UserPlus size={16} /> {unverifiedMatchingCount ? "Verify records" : "Go to companies / customers"}</Link>
                </div>
              </div>
            )}

            {error ? <div className="alert alert-error">{error}</div> : null}
            <button className="button primary" type="button" onClick={handleSubmit} disabled={isSubmitting || !selectedCustomers.length || !selectedPortalIds.length}>
              {isSubmitting ? <Loader2 size={16} className="spin-icon" /> : <Send size={16} />}
              {isSubmitting ? "Queueing selected records..." : selectedCustomers.length ? `Queue ${selectedCustomers.length} submissions` : "Queue submissions"}
            </button>
          </div>
        </div>

        {results.length ? (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Queued submissions</h2>
              <StatusBadge status="queued" />
            </div>
            <div className="card-body grid">
              {results.map((item) => (
                <div className="document-row submission-result-row" key={item.response.data.submission.id}>
                  <CheckCircle2 size={18} />
                  <div>
                    <strong>{item.response.data.submission.id}</strong>
                    <span className="muted" style={{ display: "block" }}>
                      {item.customer} - {item.response.data.jobs.length} portal jobs created from grouped quotation records.
                    </span>
                  </div>
                  <StatusBadge status={item.response.data.submission.status} />
                </div>
              ))}
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Submission</th>
                      <th>Company / customer</th>
                      <th>Job</th>
                      <th>Portal</th>
                      <th>Quote group</th>
                      <th>Queue reference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.flatMap((item) => item.response.data.jobs.map((job) => (
                      <tr key={job.id}>
                        <td>{item.response.data.submission.id}</td>
                        <td>{item.customer}</td>
                        <td>{job.id}</td>
                        <td>{job.portalName}</td>
                        <td>{job.payload?.quoteBatch?.label ?? "-"}</td>
                        <td><code className="queue-reference">{job.queueJobId}</code></td>
                      </tr>
                    )))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div className="card submission-portal-panel">
        <div className="card-header">
          <h2 className="card-title">Target portals</h2>
          <StatusBadge status={selectedPortalIds.length ? "healthy" : "pending"} />
        </div>
        <div className="card-body">
          <div className="grid portal-option-list">
            {portals.map((portal) => {
              const disabled = !portal.credentialsConfigured || portal.health === "offline";
              return (
                <label className="card portal-option" key={portal.id}>
                  <input
                    type="checkbox"
                    checked={selectedPortalIds.includes(portal.id)}
                    disabled={disabled}
                    onChange={() => togglePortal(portal.id)}
                  />
                  <span>
                    <strong>{portal.name}</strong>
                    <span className="muted" style={{ display: "block" }}>
                      {portal.portalType} - credentials {portal.credentialsConfigured ? "configured" : "missing"}
                    </span>
                  </span>
                  <StatusBadge status={portal.health} />
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function displayMemberFromCensus(member: CensusMember, customerId: string, index: number): DisplayMember {
  return {
    id: `${customerId}-census-${member.employeeNo ?? index}`,
    employeeName: member.employeeName || `Member ${index + 1}`,
    employeeNo: member.employeeNo ?? null,
    relationship: member.relationship ?? null,
    dateOfBirth: member.dateOfBirth ?? null,
    gender: member.gender ?? null,
    nationality: member.nationality ?? null,
    emiratesLocation: member.emiratesLocation ?? member.visaIssuanceEmirate ?? null,
    visaIssuanceEmirate: member.visaIssuanceEmirate ?? null,
    category: member.category ?? null,
    salaryBand: member.salaryBand ? String(member.salaryBand) : null,
    validationErrors: member.employeeName ? [] : ["Member name is missing"]
  };
}

function normalizeCoverageValue(value: unknown) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isApprovedCustomer(customer: CustomerDataRow) {
  return customer.verificationStatus === "verified";
}

function matchesCoverage(customer: CustomerDataRow, selectedCoverage: string, coverageTypes: CoverageType[]) {
  const selected = normalizeCoverageValue(selectedCoverage);
  const customerCoverage = normalizeCoverageValue(customer.coverageType);
  if (!selected || customerCoverage === selected) return true;
  const coverage = coverageTypes.find((item) => normalizeCoverageValue(item.name) === selected || normalizeCoverageValue(item.code) === selected);
  if (!coverage) return false;
  return customerCoverage === normalizeCoverageValue(coverage.name) || customerCoverage === normalizeCoverageValue(coverage.code);
}

function memberLocation(member: DisplayMember) {
  return String(member.emiratesLocation ?? member.visaIssuanceEmirate ?? "").trim() || "Unspecified location";
}

function memberGroupValue(member: DisplayMember, groupBy: QuoteGroupBy) {
  if (groupBy === "category") return String(member.category ?? "").trim() || "Unspecified category";
  if (groupBy === "salaryBand") return String(member.salaryBand ?? "").trim() || "Unspecified salary band";
  if (groupBy === "nationality") {
    return String(member.nationality ?? "").trim() || "Unspecified nationality";
  }
  return memberLocation(member);
}

function chooseQuoteGroupBy(members: DisplayMember[]): QuoteGroupBy {
  if (!members.length) return "location";

  const candidates: QuoteGroupBy[] = ["location", "category", "salaryBand", "nationality"];
  const scored = candidates.map((candidate) => ({
    candidate,
    distinctCount: new Set(
      members
        .map((member) => memberGroupValue(member, candidate))
        .filter((value) => !value.startsWith("Unspecified"))
    ).size
  }));

  const location = scored.find((item) => item.candidate === "location");
  if ((location?.distinctCount ?? 0) > 1) return "location";

  return scored
    .filter((item) => item.distinctCount > 1)
    .sort((left, right) => right.distinctCount - left.distinctCount)[0]?.candidate ?? "location";
}

function buildQuoteGroupPreview(customer: CustomerDataRow, members: DisplayMember[], groupBy: QuoteGroupBy): QuoteGroupPreview[] {
  if (!members.length) {
    return [{
      key: `${customer.id}-record`,
      customerName: customer.customer,
      groupBy,
      groupValue: "record",
      label: "Record-level quotation",
      memberCount: 0,
      categories: [],
      salaryBands: [],
      nationalities: []
    }];
  }

  const grouped = new Map<string, DisplayMember[]>();
  for (const member of members) {
    const groupValue = memberGroupValue(member, groupBy);
    grouped.set(groupValue, [...(grouped.get(groupValue) ?? []), member]);
  }

  return [...grouped.entries()].map(([groupValue, groupMembers]) => ({
    key: `${customer.id}-${groupBy}-${groupValue}`,
    customerName: customer.customer,
    groupBy,
    groupValue,
    label: `${quoteGroupLabel(groupBy)}: ${groupValue}`,
    memberCount: groupMembers.length,
    categories: uniqueValues(groupMembers.map((member) => member.category)),
    salaryBands: uniqueValues(groupMembers.map((member) => member.salaryBand)),
    nationalities: uniqueValues(groupMembers.map((member) => member.nationality))
  }));
}

function quoteGroupLabel(groupBy: QuoteGroupBy) {
  if (groupBy === "category") return "Category";
  if (groupBy === "salaryBand") return "Salary band";
  if (groupBy === "nationality") return "Nationality";
  return "Location";
}

function uniqueValues(values: Array<string | null | undefined>) {
  return [...new Set(values.map((value) => String(value ?? "").trim()).filter(Boolean))];
}

function formatGroupValues(values: string[]) {
  if (!values.length) return "-";
  if (values.length <= 2) return values.join(", ");
  return `${values.slice(0, 2).join(", ")} +${values.length - 2}`;
}
