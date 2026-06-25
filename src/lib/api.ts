import {
  auditRecords,
  currentUser,
  dashboardData,
  domSnapshots,
  escalations,
  notifications,
  submissionDocuments,
  submissions,
  users
} from "@/lib/demo-data";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AuditRecord, CensusTemplate, CoverageType, CustomerDataRow, DashboardData, DashboardPortalHealth, DashboardTrends, DocumentUploadSignature, DomSnapshot, Escalation, IntakeFormTemplate, JobDetail, ManagedUser, NormalizedSubmissionData, Notification, ObservationSession, Portal, PortalDialogRule, PortalTemplate, RuntimeConfig, Submission, SubmissionDetail, SubmissionDocument } from "@/types/domain";
import type { PortalJob } from "@/types/domain";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api";
const DEMO_FALLBACK_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DEMO_FALLBACK === "true";

async function apiHeaders(includeJson = false) {
  const cookieStore = await cookies();
  const token = cookieStore.get("brokerflow_access_token")?.value;
  return {
    accept: "application/json",
    ...(includeJson ? { "content-type": "application/json" } : {}),
    ...(token ? { authorization: `Bearer ${token}` } : {})
  };
}

function fallbackOrThrow<T>(path: string, fallback: T, cause?: unknown): T {
  if (DEMO_FALLBACK_ENABLED) {
    return fallback;
  }

  const detail = cause instanceof Error ? ` ${cause.message}` : "";
  throw new Error(`Backend API request failed for ${path}.${detail}`);
}

async function apiGet<T>(path: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      cache: "no-store",
      headers: await apiHeaders()
    });

    if (!response.ok) {
      return fallbackOrThrow(path, fallback, new Error(`HTTP ${response.status}`));
    }

    const payload = (await response.json()) as T;
    return payload;
  } catch (error) {
    return fallbackOrThrow(path, fallback, error);
  }
}

async function apiPost<T>(path: string, body: unknown, fallback: T): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      cache: "no-store",
      headers: await apiHeaders(true),
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      return fallbackOrThrow(path, fallback, new Error(`HTTP ${response.status}`));
    }

    return (await response.json()) as T;
  } catch (error) {
    return fallbackOrThrow(path, fallback, error);
  }
}

export async function getCurrentUser() {
  return apiGet("/auth/me", { user: currentUser });
}

export async function getRequiredCurrentUser() {
  return getCurrentUser().catch(() => redirect("/login"));
}

export async function getDashboard() {
  return apiGet<DashboardData>("/dashboard", dashboardData);
}

export async function getDashboardTrends() {
  return apiGet<{ data: DashboardTrends }>("/dashboard/trends", {
    data: {
      range: 7,
      days: [],
      operatorStats: [],
      deadLetterCount: dashboardData.jobs.filter((job) => job.status === "failed").length,
      escalationSlaBreachCount: escalations.filter((item) => item.status === "pending" && item.ageMinutes >= 30).length
    }
  });
}

export async function getDashboardPortalHealth() {
  return apiGet<{ data: DashboardPortalHealth }>("/dashboard/portal-health", {
    data: dashboardData.portals.map((portal) => ({
      id: portal.id,
      name: portal.name,
      health: portal.health,
      successRate: portal.successRate,
      lastHealthCheck: portal.lastHealthCheck,
      activeJobs: dashboardData.jobs.filter((job) => job.portalId === portal.id && ["queued", "processing"].includes(job.status)).length,
      failedJobs: dashboardData.jobs.filter((job) => job.portalId === portal.id && job.status === "failed").length
    }))
  });
}

export async function getJobs() {
  return apiGet<{ data: PortalJob[] }>("/jobs", { data: dashboardData.jobs });
}

export async function getJob(id: string) {
  const fallback = dashboardData.jobs.find((job) => job.id === id) ?? dashboardData.jobs[0];
  return apiGet<{ data: JobDetail }>(`/jobs/${id}`, {
    data: {
      ...fallback,
      audit: auditRecords.filter((record) => record.target === id),
      actions: [],
      quotes: [],
      escalations: []
    }
  });
}

export async function getSubmissions() {
  return apiGet<{ data: Submission[] }>("/submissions", { data: submissions });
}

export async function getSubmissionDetail(id: string) {
  const fallbackSubmission = submissions.find((submission) => submission.id === id) ?? submissions[0];
  return apiGet<{ data: SubmissionDetail }>(`/submissions/${id}`, {
    data: {
      ...fallbackSubmission,
      customerSummary: { fullName: fallbackSubmission.customer },
      documents: submissionDocuments.filter((document) => document.submissionId === id),
      portalJobs: dashboardData.jobs.filter((job) => job.submissionId === id),
      quotes: [],
      escalations: escalations.filter((escalation) => escalation.submissionId === id),
      actionSummary: []
    }
  });
}

export async function getSubmissionDocuments(submissionId: string) {
  return apiGet<{ data: SubmissionDocument[] }>(`/submissions/${submissionId}/documents`, {
    data: submissionDocuments.filter((document) => document.submissionId === submissionId)
  });
}

export async function getSubmissionData(submissionId: string) {
  return apiGet<{ data: NormalizedSubmissionData | null }>(`/submissions/${submissionId}/data`, { data: null });
}

export async function getCustomerDataRows() {
  return apiGet<{ data: CustomerDataRow[] }>("/customers", { data: [] });
}

export async function getCustomerDataRecord(customerDataId: string) {
  return apiGet<{ data: CustomerDataRow & { members?: unknown[] } | null }>(`/customers/${customerDataId}`, { data: null });
}

export async function getCustomerVerificationRows() {
  return apiGet<{ data: CustomerDataRow[] }>("/customers/verification", { data: [] });
}

export async function getIntakeFormTemplates(coverageTypeCode?: string) {
  const query = coverageTypeCode ? `?coverageTypeCode=${encodeURIComponent(coverageTypeCode)}` : "";
  return apiGet<{ data: IntakeFormTemplate[] }>(`/customers/intake-forms${query}`, { data: [] });
}

export async function getCoverageTypes() {
  return apiGet<{ data: CoverageType[] }>("/master-data/coverage-types", {
    data: [
      { id: "cov_motor_fleet", name: "Motor Fleet", code: "motor_fleet", description: null, config: null, isActive: true, sortOrder: 10 },
      { id: "cov_commercial_property", name: "Commercial Property", code: "commercial_property", description: null, config: null, isActive: true, sortOrder: 20 },
      { id: "cov_medical", name: "Medical", code: "medical", description: null, config: { templateEnabled: true }, isActive: true, sortOrder: 30 },
      { id: "cov_personal_auto", name: "Personal Auto", code: "personal_auto", description: null, config: null, isActive: true, sortOrder: 40 }
    ]
  });
}

export async function getUploadSignature(submissionId: string) {
  return apiPost<{ data: DocumentUploadSignature }>(
    `/submissions/${submissionId}/documents/prepare-upload`,
    { filename: "example-upload.pdf", documentType: "pdf" },
    {
      data: {
        configured: false,
        folder: `submissions/${submissionId}/documents`,
        publicId: `${submissionId}/pdf/example-upload`,
        timestamp: 0,
        signature: "upload-signature-unavailable-without-backend",
        resourceType: "auto",
        maxUploadBytes: 26_214_400
      }
    }
  );
}

export function getDraftUploadSignature(): { data: DocumentUploadSignature } {
  return {
    data: {
      configured: false,
      folder: "submissions/draft/documents",
      publicId: "draft/pdf/example-upload",
      timestamp: 0,
      signature: "upload-signature-unavailable-until-submission-is-created",
      resourceType: "auto",
      maxUploadBytes: 26_214_400
    }
  };
}

export async function getPortals() {
  return apiGet<{ data: Portal[] }>("/portals", { data: dashboardData.portals });
}

export async function getPortal(id: string) {
  return apiGet<{ data: Portal }>(`/portals/${id}`, {
    data: dashboardData.portals.find((portal) => portal.id === id) ?? dashboardData.portals[0]
  });
}

export async function getEscalations() {
  return apiGet<{ data: Escalation[]; meta?: { page: number; limit: number; total: number; totalPages: number } }>("/escalations", { data: escalations });
}

export async function getEscalation(id: string) {
  return apiGet<{ data: Escalation }>(`/escalations/${id}`, {
    data: escalations.find((item) => item.id === id) ?? escalations[0]
  });
}

export async function getAuditRecords() {
  return apiGet<{ data: AuditRecord[] }>("/audit", { data: auditRecords });
}

export async function getUsers() {
  return apiGet<{ data: ManagedUser[] }>("/users", { data: users as ManagedUser[] });
}

export async function getNotifications() {
  return apiGet<{ data: Notification[]; unreadCount: number }>("/notifications", {
    data: notifications,
    unreadCount: notifications.filter((item) => !item.read).length
  });
}

export async function getRuntimeConfig() {
  return apiGet<{ data: RuntimeConfig }>("/config/runtime", {
    data: {
      environment: "development",
      apiPublicUrl: `${API_BASE_URL.replace(/\/api$/, "")} (demo fallback)`,
      frontendOrigin: "http://localhost:3000",
      features: {
        redisConfigured: false,
        databaseConfigured: false,
        cloudinaryConfigured: false,
        geminiConfigured: false,
        smtpConfigured: false
      },
      database: {
        connectOnStart: false,
        syncOnStart: false,
        allowDemoFallback: true,
        dataSource: "demo",
        models: [
          "AgentAction",
          "AuthSession",
          "Customer",
          "DailyStat",
          "DomSnapshot",
          "Escalation",
          "Portal",
          "PortalCredential",
          "PortalJob",
          "Quote",
          "Submission",
          "SubmissionDocument",
          "User"
        ]
      }
    }
  });
}

export async function getDomSnapshots() {
  return apiGet<{ data: DomSnapshot[] }>("/agent/dom-snapshots", { data: domSnapshots });
}

export async function getObservationSessions() {
  return apiGet<{ data: ObservationSession[] }>("/agent/observation-sessions", { data: [] });
}

export async function getPortalTemplates(filters: { portalId?: string; coverageType?: string; status?: string } = {}) {
  const params = new URLSearchParams();
  if (filters.portalId) params.set("portalId", filters.portalId);
  if (filters.coverageType) params.set("coverageType", filters.coverageType);
  if (filters.status) params.set("status", filters.status);
  const query = params.toString() ? `?${params.toString()}` : "";
  return apiGet<{ data: PortalTemplate[] }>(`/portal-templates${query}`, { data: [] });
}

export async function getCensusTemplate(id: string) {
  return apiGet<{ data: CensusTemplate | null }>(`/census-templates/${id}`, { data: null });
}

export async function getPortalDialogs(portalId?: string) {
  const query = portalId ? `?portalId=${encodeURIComponent(portalId)}` : "";
  return apiGet<{ data: PortalDialogRule[] }>(`/portal-dialogs${query}`, { data: [] });
}
