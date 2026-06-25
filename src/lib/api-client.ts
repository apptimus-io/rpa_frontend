import { dashboardData } from "@/lib/demo-data";
import type { AuthResponse, CensusTemplate, CreatePortalInput, CreateSubmissionInput, CreateSubmissionResponse, CreateUserInput, CustomerDataRow, CustomerMember, Escalation, EscalationResolutionInput, ExcelMapping, ExtractedDomField, GeminiVisionAnalysis, IntakeFormTemplate, ManagedUser, MemberExcelPreview, NormalizedSubmissionData, NormalizedSubmissionDataInput, Notification, Portal, PortalCredentialsInput, PortalDialogRule, PortalFieldMappingPayload, PortalJob, PortalTemplate, UpdatePortalInput, UserStatus } from "@/types/domain";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api";
const DEMO_FALLBACK_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DEMO_FALLBACK === "true";

function authHeaders(includeJson = true) {
  const token = window.localStorage.getItem("brokerflow_access_token");
  return {
    accept: "application/json",
    ...(includeJson ? { "content-type": "application/json" } : {}),
    ...(token ? { authorization: `Bearer ${token}` } : {})
  };
}

function clearSessionStorage() {
  window.localStorage.removeItem("brokerflow_access_token");
  window.localStorage.removeItem("brokerflow_refresh_token");
  document.cookie = "brokerflow_access_token=; Path=/; Max-Age=0; SameSite=Lax";
  document.cookie = "brokerflow_refresh_token=; Path=/; Max-Age=0; SameSite=Lax";
}

function redirectToLogin() {
  clearSessionStorage();
  window.location.href = "/login";
}

function fallbackOrThrow<T>(path: string, fallback: T, cause?: unknown): T {
  if (DEMO_FALLBACK_ENABLED) {
    return fallback;
  }

  const detail = cause instanceof Error ? ` ${cause.message}` : "";
  throw new Error(`Backend API request failed for ${path}.${detail}`);
}

export async function loginUser(email: string, password: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      cache: "no-store",
      headers: {
        accept: "application/json",
        "content-type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      if (response.status === 503) {
        const body = await response.json().catch(() => null) as { error?: string; message?: string } | null;
        if (body?.error === "AUTH_DATABASE_UNAVAILABLE") {
          return { ok: false as const, error: body.message ?? "Authentication database is unavailable. Check MySQL and migrations." };
        }
      }
      return { ok: false as const, error: "Invalid email or password." };
    }

    return { ok: true as const, data: await response.json() as AuthResponse };
  } catch {
    return { ok: false as const, error: "Backend is unavailable. Check that the API server is running." };
  }
}

export async function verifyMfaLogin(challengeToken: string, code: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/mfa/verify`, {
      method: "POST",
      cache: "no-store",
      headers: {
        accept: "application/json",
        "content-type": "application/json"
      },
      body: JSON.stringify({ challengeToken, code })
    });

    if (!response.ok) {
      return { ok: false as const, error: "Invalid authentication code." };
    }

    return { ok: true as const, data: await response.json() as Extract<AuthResponse, { token: string }> };
  } catch {
    return { ok: false as const, error: "Backend is unavailable. Check that the API server is running." };
  }
}

export async function createSubmission(input: CreateSubmissionInput) {
  const submissionId = `SUB-DEMO-${Math.floor(Math.random() * 9000 + 1000)}`;
  const fallback: CreateSubmissionResponse = {
    data: {
      submission: {
        id: submissionId,
        customer: input.customer,
        coverageType: input.coverageType,
        status: "queued",
        portalCount: input.portalIds.length,
        documentCount: input.documentCount,
        createdAt: new Date().toISOString(),
        confidence: 0
      },
      jobs: input.portalIds.map((portalId, index) => ({
        id: `JOB-DEMO-${index + 1}`,
        submissionId,
        portalId,
        portalName: dashboardData.portals.find((portal) => portal.id === portalId)?.name ?? portalId,
        status: "queued",
        step: "Queued",
        confidence: 0,
        startedAt: new Date().toISOString(),
        queueJobId: `portal-jobs:demo:${index + 1}`,
        payload: {
          payloadVersion: "v1",
          portalJobId: `JOB-DEMO-${index + 1}`,
          submissionId,
          portalId,
          customerId: submissionId,
          documentUrls: []
        }
      }))
    }
  };

  try {
    const response = await fetch(`${API_BASE_URL}/submissions`, {
      method: "POST",
      cache: "no-store",
      headers: authHeaders(),
      body: JSON.stringify(input)
    });

    if (!response.ok) {
      if (response.status === 401) {
        redirectToLogin();
      }
      return fallbackOrThrow("/submissions", fallback, new Error(`HTTP ${response.status}`));
    }

    return (await response.json()) as CreateSubmissionResponse;
  } catch (error) {
    return fallbackOrThrow("/submissions", fallback, error);
  }
}

export async function previewSpreadsheetSubmissionData(filename: string, contentBase64: string) {
  return apiRequest<{ data: NormalizedSubmissionData }>("/submissions/data/preview-excel", {
    method: "POST",
    body: JSON.stringify({ filename, contentBase64 })
  });
}

export async function saveSubmissionData(submissionId: string, input: NormalizedSubmissionDataInput) {
  return apiRequest<{ data: NormalizedSubmissionData }>(`/submissions/${submissionId}/data`, {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function getCustomerDataRowsClient() {
  return apiRequest<{ data: CustomerDataRow[] }>("/customers", {
    method: "GET"
  });
}

export async function saveCustomerData(input: NormalizedSubmissionDataInput, customerDataId?: string) {
  return apiRequest<{ data: CustomerDataRow }>(customerDataId ? `/customers/${customerDataId}` : "/customers", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function deleteCustomerData(customerDataId: string) {
  return apiRequest<{ data: { id: string; customerId: string; deleted: boolean } }>(`/customers/${customerDataId}`, {
    method: "DELETE"
  });
}

export async function updateCustomerVerification(customerDataId: string, input: { status: "pending_review" | "needs_review" | "verified" | "rejected"; notes?: string | null }) {
  return apiRequest<{ data: CustomerDataRow }>(`/customers/${customerDataId}/verification`, {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function importCustomerSpreadsheet(filename: string, contentBase64: string, input: { customerName?: string; companyName?: string; contactName?: string; contactEmail?: string; contactPhone?: string; coverageType: string; importMode?: "company_with_members" | "individual_customers" }) {
  return apiRequest<{ data: CustomerDataRow | CustomerDataRow[] }>("/customers/import-excel", {
    method: "POST",
    body: JSON.stringify({ filename, contentBase64, ...input })
  });
}

export async function getCustomerMembers(customerDataId: string) {
  return apiRequest<{ data: CustomerMember[] }>(`/customers/${customerDataId}/members`, {
    method: "GET"
  });
}

export async function previewCustomerMembersSpreadsheet(customerDataId: string, filename: string, contentBase64: string, coverageType: string, mapping?: ExcelMapping) {
  return apiRequest<{ data: MemberExcelPreview }>(`/customers/${customerDataId}/members/import-preview`, {
    method: "POST",
    body: JSON.stringify({ filename, contentBase64, coverageType, mapping })
  });
}

export async function confirmCustomerMembersSpreadsheet(customerDataId: string, filename: string, contentBase64: string, coverageType: string, mapping: ExcelMapping, templateName?: string) {
  return apiRequest<{ data: { importBatchId: string; savedCount: number; failedCount: number; members: CustomerMember[] } }>(`/customers/${customerDataId}/members/import-confirm`, {
    method: "POST",
    body: JSON.stringify({ filename, contentBase64, coverageType, mapping, templateName })
  });
}

export async function saveExcelMappingTemplate(input: { name: string; coverageType: string; portalId?: string | null; mappings: ExcelMapping }) {
  return apiRequest<{ data: unknown }>("/mapping-templates", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function createCustomerIntakeLink(formTemplateId?: string) {
  return apiRequest<{ data: { id: string; token: string; url: string; expiresAt: string } }>("/customers/intake-link", {
    method: "POST",
    body: JSON.stringify({ formTemplateId: formTemplateId || undefined })
  });
}

export async function saveIntakeFormTemplate(input: Omit<IntakeFormTemplate, "createdAt" | "updatedAt">) {
  return apiRequest<{ data: IntakeFormTemplate }>("/customers/intake-forms", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function createIntakeLink(submissionId: string) {
  return apiRequest<{ data: { id: string; token: string; url: string; expiresAt: string } }>(`/submissions/${submissionId}/intake-link`, {
    method: "POST",
    body: JSON.stringify({})
  });
}

export async function getPublicIntake(token: string) {
  const response = await fetch(`${API_BASE_URL}/public/intake/${token}`, {
    cache: "no-store",
    headers: { accept: "application/json" }
  });
  if (!response.ok) {
    throw new Error(`Public intake link is unavailable or expired.`);
  }
  return (await response.json()) as { data: { submissionId?: string; customer: string; coverageType: string; template?: IntakeFormTemplate } };
}

export async function submitDynamicPublicIntake(token: string, values: Record<string, unknown>) {
  const response = await fetch(`${API_BASE_URL}/public/intake/${token}`, {
    method: "POST",
    cache: "no-store",
    headers: {
      accept: "application/json",
      "content-type": "application/json"
    },
    body: JSON.stringify({ values })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string; message?: string } | null;
    throw new Error(body?.message ?? body?.error ?? "Unable to submit intake form.");
  }
  return (await response.json()) as { data: CustomerDataRow };
}

export async function submitPublicIntake(token: string, input: Omit<NormalizedSubmissionDataInput, "source">) {
  const response = await fetch(`${API_BASE_URL}/public/intake/${token}`, {
    method: "POST",
    cache: "no-store",
    headers: {
      accept: "application/json",
      "content-type": "application/json"
    },
    body: JSON.stringify(input)
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string; message?: string } | null;
    throw new Error(body?.message ?? body?.error ?? "Unable to submit intake form.");
  }
  return (await response.json()) as { data: NormalizedSubmissionData };
}

export async function cancelSubmission(submissionId: string) {
  return apiRequest<{ data: unknown }>(`/submissions/${submissionId}`, {
    method: "PATCH",
    body: JSON.stringify({ action: "cancel" })
  });
}

export async function submitSubmissionFeedback(submissionId: string, sentiment: "positive" | "negative") {
  return apiRequest<{ data: { sentiment: "positive" | "negative"; auditId: string } }>(`/submissions/${submissionId}/feedback`, {
    method: "POST",
    body: JSON.stringify({ sentiment })
  });
}

export async function deleteSubmissionDocument(submissionId: string, documentId: string) {
  return apiRequest<{ data: unknown }>(`/submissions/${submissionId}/documents/${documentId}`, {
    method: "DELETE",
    body: undefined
  });
}

export async function logoutUser() {
  const token = window.localStorage.getItem("brokerflow_access_token");
  const refreshToken = window.localStorage.getItem("brokerflow_refresh_token");

  try {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: "POST",
      cache: "no-store",
      credentials: "include",
      headers: {
        accept: "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(refreshToken ? { "x-refresh-token": refreshToken } : {})
      }
    });
  } finally {
    clearSessionStorage();
  }
}

async function apiRequest<T>(path: string, init: RequestInit) {
  let response: Response;
  const hasBody = init.body !== undefined && init.body !== null;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      cache: "no-store",
      credentials: "include",
      ...init,
      headers: {
        ...authHeaders(hasBody),
        ...(init.headers ?? {})
      }
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "network request failed";
    throw new Error(`Backend is unavailable for ${path}. Check that the API server is running on ${API_BASE_URL}. ${detail}`);
  }

  if (response.status === 401) {
    redirectToLogin();
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string; message?: string } | null;
    if (response.status === 413) {
      throw new Error("The selected file is too large for import. Use a smaller Excel/CSV file or increase DOCUMENT_MAX_UPLOAD_BYTES.");
    }
    throw new Error(body?.message ?? body?.error ?? `Request failed with HTTP ${response.status}`);
  }

  return (await response.json()) as T;
}

export async function createUser(input: CreateUserInput) {
  return apiRequest<{ data: ManagedUser }>("/users", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function resetUserTemporaryPassword(userId: string) {
  return apiRequest<{ data: { userId: string; mustChangePassword: boolean; deliveredBy: "email" } }>(`/users/${userId}/temporary-password`, {
    method: "POST",
    body: JSON.stringify({})
  });
}

export async function updateUserStatus(userId: string, status: UserStatus) {
  return apiRequest<{ data: ManagedUser }>(`/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify({ status })
  });
}

export async function retryPortalJob(jobId: string) {
  return apiRequest<{ data: PortalJob }>(`/jobs/${jobId}/retry`, {
    method: "POST",
    body: JSON.stringify({})
  });
}

export async function markNotificationRead(notificationId: string) {
  return apiRequest<{ data: Notification }>(`/notifications/${notificationId}`, {
    method: "PATCH",
    body: JSON.stringify({ read: true })
  });
}

export async function resolveEscalation(escalationId: string, input: EscalationResolutionInput) {
  return apiRequest<{ data: Escalation }>(`/escalations/${escalationId}/resolve`, {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function runPortalHealthCheck(portalId: string) {
  return apiRequest<{ data: { checkStatus?: string; message?: string; screenshotUrl?: string | null; screenshotMessage?: string; screenshotUpload?: { configured: boolean; folder: string; publicId: string; resourceType: "image" | "raw" | "auto" } } }>(`/portals/${portalId}/health-check`, {
    method: "POST",
    body: JSON.stringify({})
  });
}

export async function createPortal(input: CreatePortalInput) {
  return apiRequest<{ data: Portal }>("/portals", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function savePortalCredentials(portalId: string, input: PortalCredentialsInput) {
  return apiRequest<{ data: { portalId: string; rotatedAt: string; encryptionKeyVersion: string } }>(`/portals/${portalId}/credentials`, {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function updatePortal(portalId: string, input: UpdatePortalInput) {
  return apiRequest<{ data: Portal }>(`/portals/${portalId}`, {
    method: "PATCH",
    body: JSON.stringify(input)
  });
}

export async function deletePortal(portalId: string) {
  return apiRequest<{ data: { id: string; deleted: boolean } }>(`/portals/${portalId}`, {
    method: "DELETE"
  });
}

export async function approveDomSnapshot(snapshotId: string) {
  return apiRequest<{ data: unknown }>(`/agent/dom-snapshots/${snapshotId}/approve`, {
    method: "POST",
    body: JSON.stringify({})
  });
}

export async function getDomSnapshotFields(snapshotId: string) {
  return apiRequest<{ data: { fields: ExtractedDomField[] } }>(`/agent/dom-snapshots/${snapshotId}/fields`, {
    method: "GET"
  });
}

export async function suggestPortalFieldMapping(snapshotId: string) {
  return apiRequest<{ data: { draftMappingId: string; mapping: PortalFieldMappingPayload; reviewRequired: boolean; model: string } }>(`/agent/dom-snapshots/${snapshotId}/suggest-mapping`, {
    method: "POST",
    body: JSON.stringify({})
  });
}

export async function analyzeDomSnapshotVision(snapshotId: string) {
  return apiRequest<{ data: GeminiVisionAnalysis }>(`/agent/dom-snapshots/${snapshotId}/vision-analysis`, {
    method: "POST",
    body: JSON.stringify({})
  });
}

export async function savePortalFieldMappingDraft(input: PortalFieldMappingPayload) {
  return apiRequest<{ data: unknown }>("/portal-field-mappings/draft", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function testPortalFieldMapping(input: PortalFieldMappingPayload) {
  return apiRequest<{ data: { valid: boolean; errors: string[] } }>(`/portal-field-mappings/${input.id ?? "draft"}/test`, {
    method: "POST",
    body: JSON.stringify({ mappings: input.mappings, requiredFields: input.requiredFields })
  });
}

export async function publishPortalFieldMapping(input: PortalFieldMappingPayload) {
  return apiRequest<{ data: unknown }>(`/portal-field-mappings/${input.id ?? "draft"}/publish`, {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function savePortalTemplate(input: Partial<PortalTemplate> & Pick<PortalTemplate, "portalId" | "name" | "coverageType" | "workflowType">) {
  return apiRequest<{ data: PortalTemplate }>("/portal-templates", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function testPortalTemplate(input: PortalTemplate) {
  return apiRequest<{ data: { valid: boolean; errors: string[]; template?: PortalTemplate } }>(`/portal-templates/${input.id}/test`, {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function publishPortalTemplate(templateId: string) {
  return apiRequest<{ data: PortalTemplate }>(`/portal-templates/${templateId}/publish`, {
    method: "POST",
    body: JSON.stringify({})
  });
}

export async function clonePortalTemplate(templateId: string) {
  return apiRequest<{ data: PortalTemplate }>(`/portal-templates/${templateId}/clone`, {
    method: "POST",
    body: JSON.stringify({})
  });
}

export async function saveCensusTemplate(input: Partial<CensusTemplate> & Pick<CensusTemplate, "portalId" | "fileHash" | "headers">) {
  return apiRequest<{ data: CensusTemplate }>("/census-templates", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function savePortalDialogRule(input: Partial<PortalDialogRule> & Pick<PortalDialogRule, "portalId" | "name" | "detectionPattern" | "defaultAction">) {
  return apiRequest<{ data: PortalDialogRule }>("/portal-dialogs", {
    method: "POST",
    body: JSON.stringify(input)
  });
}
