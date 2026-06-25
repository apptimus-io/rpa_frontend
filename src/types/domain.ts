export type Permission =
  | "dashboard:view"
  | "submissions:view"
  | "submissions:create"
  | "submissions:edit"
  | "submissions:cancel"
  | "escalations:view"
  | "escalations:approve"
  | "portals:view"
  | "portals:manage"
  | "users:manage"
  | "audit:view"
  | "audit:export"
  | "reports:view"
  | "notifications:view"
  | "settings:manage";

export type UserRole = "super_admin" | "admin" | "manager" | "staff" | "custom";
export type UserStatus = "active" | "inactive" | "invited" | "password_reset_required";

export type Status = "queued" | "processing" | "completed" | "escalated" | "failed" | "cancelled" | "pending" | "approved" | "overridden";

export type DashboardData = {
  kpis: {
    submissionsToday: number;
    successRate: number;
    averageMinutes: number;
    escalationsPending: number;
  };
  jobs: PortalJob[];
  portals: Portal[];
};

export type DashboardTrends = {
  range?: 7 | 30;
  days: Array<{
    date: string;
    submissions: number;
    completed: number;
    escalated: number;
  }>;
  operatorStats: Array<{
    operatorId: string;
    submissions: number;
    completed: number;
  }>;
  deadLetterCount: number;
  escalationSlaBreachCount?: number;
};

export type DashboardPortalHealth = Array<{
  id: string;
  name: string;
  health: Portal["health"];
  successRate: number;
  lastHealthCheck: string;
  activeJobs: number;
  failedJobs: number;
}>;

export type PortalJob = {
  id: string;
  submissionId: string;
  portalId?: string;
  portalTemplateId?: string | null;
  censusTemplateId?: string | null;
  portalName: string;
  status: Status;
  step: string;
  confidence: number;
  startedAt: string;
  queueJobId?: string;
  attempts?: number;
  errorMessage?: string | null;
  payload?: {
    payloadVersion: "v1";
    portalJobId: string;
    submissionId: string;
    portalId: string;
    portalName?: string;
    portalLoginUrl?: string;
    portalQuotationUrl?: string;
    coverageType?: string;
    coverageTypeCode?: string;
    portalTemplateId?: string;
    censusTemplateId?: string;
    customerId: string;
    submissionDataId?: string;
    customerDataId?: string;
    memberId?: string;
    workflowMode?: "individual_entry" | "bulk_upload";
    mappingVersion?: number;
    quoteBatch?: {
      groupBy: "location" | "category" | "salaryBand" | "nationality";
      groupValue?: string;
      locationValue: string;
      label: string;
      memberCount: number;
    };
    documentUrls: string[];
  };
};

export type Portal = {
  id: string;
  name: string;
  loginUrl: string;
  quotationUrl?: string | null;
  portalType: string;
  loginType?: "credentials" | "public" | "sso" | "otp" | string;
  workflowType?: "census_upload" | "benefits_builder" | "hybrid" | string;
  censusDownloadRequired?: boolean;
  calculateRequired?: boolean;
  quotePdfStrategy?: "direct_download" | "modal_row" | "email_later" | "screen_capture" | string;
  portalConfig?: Record<string, unknown> | null;
  health: "healthy" | "degraded" | "offline";
  lastHealthCheck: string;
  successRate: number;
  credentialsConfigured: boolean;
  credentialRotatedAt?: string | null;
  credentialAgeDays?: number | null;
  credentialRotationDue?: boolean;
  isActive?: boolean;
};

export type CreatePortalInput = {
  name: string;
  loginUrl: string;
  quotationUrl?: string;
  portalType: string;
  loginType?: string;
  workflowType?: string;
  censusDownloadRequired?: boolean;
  calculateRequired?: boolean;
  quotePdfStrategy?: string;
  portalConfig?: Record<string, unknown> | null;
};

export type PortalCredentialsInput = {
  username: string;
  password: string;
  totpSeed?: string;
};

export type UpdatePortalInput = {
  name?: string;
  loginUrl?: string;
  quotationUrl?: string;
  portalType?: string;
  loginType?: string;
  workflowType?: string;
  censusDownloadRequired?: boolean;
  calculateRequired?: boolean;
  quotePdfStrategy?: string;
  portalConfig?: Record<string, unknown> | null;
  isActive?: boolean;
};

export type Submission = {
  id: string;
  customer: string;
  coverageType: string;
  status: Status;
  portalCount: number;
  documentCount: number;
  createdAt: string;
  confidence: number;
};

export type SubmissionQuote = {
  id: string;
  portalJobId: string;
  portalId: string;
  submissionId: string;
  premium: number;
  currency: string;
  quoteReference: string | null;
  quotePdfUrl?: string | null;
  quotePdfPublicId?: string | null;
  extractedAt: string;
};

export type SubmissionActionSummary = {
  id: string;
  portalJobId: string;
  action: string;
  confidence: number;
  status: string;
  beforeScreenshotUrl: string | null;
  afterScreenshotUrl: string | null;
  executedBy: string;
  createdAt: string;
};

export type JobDetail = PortalJob & {
  audit?: AuditRecord[];
  actions?: Array<{
    id: string;
    action: string;
    confidence: number;
    status: string;
    beforeScreenshotUrl: string | null;
    afterScreenshotUrl: string | null;
    executedBy: string;
    createdAt: string;
  }>;
  quotes?: SubmissionQuote[];
  escalations?: Array<{
    id: string;
    submissionId: string;
    reason: string;
    suggestedAction: string;
    status: string;
    confidence: number;
    screenshotUrl: string | null;
  }>;
};

export type SubmissionDetail = Submission & {
  customerSummary: {
    id?: string;
    fullName: string;
    email?: string | null;
    phone?: string | null;
  };
  documents: SubmissionDocument[];
  portalJobs: PortalJob[];
  quotes: SubmissionQuote[];
  escalations: Escalation[];
  actionSummary: SubmissionActionSummary[];
};

export type CreateSubmissionInput = {
  customer: string;
  coverageType: string;
  portalIds: string[];
  documentCount: number;
  customerDataId?: string;
  memberIds?: string[];
  quoteGroupBy?: "location" | "category" | "salaryBand" | "nationality";
  submissionData?: NormalizedSubmissionDataInput;
};

export type CreateSubmissionResponse = {
  data: {
    submission: Submission;
    jobs: PortalJob[];
  };
};

export type SubmissionDocument = {
  id: string;
  submissionId: string;
  filename: string;
  documentType: "pdf" | "docx" | "spreadsheet" | "csv" | "image" | "other";
  cloudinaryPublicId: string;
  cloudinaryUrl: string;
  uploadedBy: string;
  createdAt: string;
};

export type CensusMember = {
  serialNo?: string;
  employeeNo?: string;
  employeeName: string;
  relationship?: string;
  dateOfBirth?: string;
  age?: number | string;
  gender?: string;
  maritalStatus?: string;
  nationality?: string;
  visaIssuanceEmirate?: string;
  emiratesLocation?: string;
  salary?: number | string;
  salaryBand?: string;
  visaStatus?: string;
  passportNumber?: string;
  mobileNumber?: string;
  email?: string;
  category?: string;
  memberType?: string;
};

export type CustomerMember = {
  id: string;
  customerId: string;
  customerDataId?: string | null;
  employeeNo?: string | null;
  employeeName: string;
  relationship?: string | null;
  dateOfBirth?: string | null;
  age?: number | null;
  gender?: string | null;
  maritalStatus?: string | null;
  nationality?: string | null;
  emiratesLocation?: string | null;
  salary?: number | null;
  salaryBand?: string | null;
  visaStatus?: string | null;
  passportNumber?: string | null;
  mobileNumber?: string | null;
  email?: string | null;
  category?: string | null;
  memberType?: string | null;
  normalizedPayload: Record<string, unknown>;
  validationErrors: string[];
  importBatchId?: string | null;
  status: string;
  customFields?: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
};

export type ExcelMapping = Record<string, string>;

export type MemberExcelPreview = {
  filename: string;
  sheetNames: string[];
  selectedSheet: string | null;
  headers: string[];
  rowCount: number;
  sampleRows: Array<Record<string, unknown>>;
  suggestedMapping: ExcelMapping;
  unknownColumns: string[];
  previewRows: Array<{ index: number; raw: Record<string, unknown>; normalized: Record<string, unknown>; validationErrors: string[] }>;
  validationErrors: string[];
};

export type NormalizedSubmissionDataInput = {
  source: "broker_entry" | "excel_upload" | "public_form";
  sourceFilename?: string | null;
  companyDetails: Record<string, unknown>;
  contactDetails: Record<string, unknown>;
  policyDetails: Record<string, unknown>;
  censusMembers: CensusMember[];
};

export type NormalizedSubmissionData = NormalizedSubmissionDataInput & {
  id: string;
  submissionId: string;
  validationErrors: string[];
  lockedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CustomerDataRow = {
  id: string;
  customerId: string;
  customer: string;
  email?: string | null;
  phone?: string | null;
  coverageType: string;
  source: "broker_entry" | "excel_upload" | "public_form";
  sourceFilename?: string | null;
  companyDetails: Record<string, unknown>;
  contactDetails: Record<string, unknown>;
  policyDetails: Record<string, unknown>;
  censusMembers: CensusMember[];
  validationErrors: string[];
  verificationStatus?: "pending_review" | "needs_review" | "verified" | "rejected";
  verificationNotes?: string | null;
  assignedTo?: string | null;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  lockedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type IntakeFormField = {
  id: string;
  label: string;
  type: "text" | "email" | "phone" | "date" | "number" | "textarea" | "select" | "file" | "member_table";
  required?: boolean;
  target?: string;
  options?: string[];
};

export type MemberColumnDefinition = {
  id: string;
  label: string;
  target: string;
  type: "text" | "date" | "number" | "select";
  required?: boolean;
  locked?: boolean;
};

export type IntakeFormTemplate = {
  id: string;
  name: string;
  description?: string | null;
  coverageType?: string | null;
  coverageTypeCode?: string | null;
  formType?: "company" | "individual_customer";
  templateType?: "company" | "individual_customer";
  fields: IntakeFormField[];
  memberColumns?: MemberColumnDefinition[];
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type CoverageType = {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  config?: Record<string, unknown> | null;
  isActive: boolean;
  sortOrder: number;
};

export type DocumentUploadSignature = {
  configured: boolean;
  cloudName?: string;
  apiKey?: string;
  uploadPreset?: string;
  folder: string;
  publicId: string;
  timestamp: number;
  signature: string;
  resourceType: "image" | "raw" | "auto";
  maxUploadBytes?: number;
};

export type Escalation = {
  id: string;
  jobId: string;
  submissionId: string;
  type?: string | null;
  portalId?: string | null;
  newSnapshotId?: string | null;
  draftMappingId?: string | null;
  metadata?: Record<string, unknown> | null;
  reason: string;
  suggestedAction: string;
  status: Status;
  confidence: number;
  ageMinutes: number;
  screenshotUrl?: string | null;
};

export type AuditRecord = {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  submissionId?: string;
  portalId?: string;
  status: Status | "success";
  hash: string;
  beforeScreenshotUrl?: string | null;
  afterScreenshotUrl?: string | null;
};

export type Notification = {
  id: string;
  userId: string;
  channel: "email" | "in_app" | "system";
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus | string;
  permissions: Permission[];
  lastLoginAt?: string | null;
  lastLogin: string;
};

export type CreateUserInput = {
  name: string;
  email: string;
  role: UserRole;
};

export type EscalationResolutionInput = {
  action: "approve" | "override" | "abort";
  overrideValue?: string;
};

export type RuntimeConfig = {
  environment: string;
  apiPublicUrl: string;
  frontendOrigin: string;
  features: {
    redisConfigured: boolean;
    databaseConfigured: boolean;
    cloudinaryConfigured: boolean;
    geminiConfigured: boolean;
    smtpConfigured: boolean;
  };
  database: {
    connectOnStart: boolean;
    syncOnStart: boolean;
    allowDemoFallback: boolean;
    dataSource: "database" | "demo";
    models: string[];
  };
};

export type AuthSessionResponse = {
  token: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    permissions: Permission[];
    mustChangePassword: boolean;
  };
};

export type MfaChallengeResponse = {
  mfaRequired: true;
  challengeToken: string;
  user: {
    id: string;
    email: string;
    role: string;
  };
};

export type AuthResponse = AuthSessionResponse | MfaChallengeResponse;

export type DomSnapshot = {
  id: string;
  portalId: string;
  jobId: string;
  url: string;
  step: string;
  sanitizedDom: string;
  visibleLabels: string[];
  fingerprint: string;
  domVersion?: number;
  parentSnapshotId?: string | null;
  routeFingerprint?: string | null;
  status?: "observed" | "unchanged" | "changed_pending_review" | "approved" | "superseded";
  frameCount?: number;
  frameMetadata?: Array<{ frameIndex?: number; name?: string; url?: string }>;
  changeReport?: {
    addedFields: string[];
    removedFields: string[];
    renamedLabels: Array<{ from: string; to: string }>;
    movedFields: string[];
    changedInputTypes: Array<{ label: string; from?: string; to?: string }>;
    possibleAffectedMappings: string[];
    summary: string;
  } | null;
  createdAt: string;
};

export type ObservationSession = {
  id: string;
  portalId: string;
  coverageType?: string | null;
  status: "recording" | "draft_ready" | "closed" | string;
  startedBy?: string | null;
  startedAt?: string;
  completedAt?: string | null;
  notes?: string | null;
  draftMappingId?: string | null;
};

export type SelectorCandidate = {
  strategy: "role" | "label" | "css";
  value: string;
  priority?: number;
};

export type ExtractedDomField = {
  label: string;
  type: string;
  selectorCandidates: SelectorCandidate[];
};

export type PortalFieldMappingPayload = {
  id?: string;
  portalId: string;
  coverageType: string;
  domSnapshotId: string;
  requiredFields: string[];
  mappings: {
    fields: Array<{
      target: string;
      type: "text" | "select" | "date" | "checkbox" | "file" | "button" | "table";
      required: boolean;
      selectors: SelectorCandidate[];
      valueMap?: Record<string, string>;
      transform?: Record<string, unknown>;
      verification?: Record<string, unknown>;
      aiSuggestion?: {
        confidence: "high" | "medium" | "low";
        reason: string;
        requiresHumanReview: boolean;
      };
    }>;
    submit: {
      type: "button";
      selectors: SelectorCandidate[];
      verification?: Record<string, unknown>;
    };
  };
};

export type PortalTemplate = {
  id: string;
  portalId: string;
  name: string;
  coverageType: string;
  coverageTypeCode?: string | null;
  templateVersion: number;
  status: "draft" | "testing" | "published" | "invalidated" | "superseded" | string;
  workflowType: "census_upload" | "benefits_builder" | "hybrid";
  domSnapshotIds: string[];
  fieldMappings: PortalFieldMappingPayload["mappings"] | Record<string, unknown>;
  censusMapping?: Record<string, unknown> | null;
  dialogRules: Array<Record<string, unknown>>;
  submitRules: Record<string, unknown>;
  quoteCaptureRules: Record<string, unknown>;
  requiredSections: string[];
  testStatus: "not_run" | "passed" | "failed" | string;
  testReport?: Record<string, unknown> | null;
  parentTemplateId?: string | null;
  approvedBy?: string | null;
  approvedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CensusTemplate = {
  id: string;
  portalId: string;
  portalTemplateId?: string | null;
  domSnapshotId?: string | null;
  version: number;
  status: "observed" | "approved" | "changed_pending_review" | "superseded" | string;
  filename?: string | null;
  fileHash: string;
  fileUrl?: string | null;
  sheetName?: string | null;
  headers: string[];
  columnMapping?: Record<string, unknown> | null;
  validationRules?: Array<Record<string, unknown>> | null;
};

export type PortalDialogRule = {
  id: string;
  portalId: string;
  portalTemplateId?: string | null;
  name: string;
  triggerStep?: string | null;
  detectionPattern: Record<string, unknown>;
  observedContent?: Record<string, unknown> | null;
  defaultAction: "ESCALATE" | "ACKNOWLEDGE" | "RE_LOGIN" | "CUSTOM" | "CONFIRM_YES" | string;
  approvedAction?: "ESCALATE" | "ACKNOWLEDGE" | "RE_LOGIN" | "CUSTOM" | "CONFIRM_YES" | string | null;
  irreversible: boolean;
  status: "observed" | "approved" | "superseded" | string;
};

export type GeminiVisionAnalysis = {
  provider: "gemini_vlm";
  model: string;
  configured: boolean;
  screenshotUrl?: string | null;
  summary: string;
  visibleFieldGroups: string[];
  detectedFields: Array<{
    label: string;
    fieldType: "text" | "select" | "date" | "checkbox" | "file" | "button" | "table" | "unknown";
    visualLocation?: string;
    confidence: "high" | "medium" | "low";
    reason: string;
  }>;
  missingDomSignals: string[];
  layoutChanges: string[];
  selectorRisks: string[];
  recommendedHumanReview: string[];
  safety: {
    advisoryOnly: true;
    canPublishMapping: false;
    canSubmitForm: false;
  };
};
