import type { AuditRecord, DashboardData, DomSnapshot, Escalation, Notification, Permission, Portal, Submission, SubmissionDocument } from "@/types/domain";

export const currentUser = {
  id: "usr_001",
  name: "Kumar Admin",
  email: "admin@brokerflow.local",
  role: "Super Admin",
  permissions: [
    "dashboard:view",
    "submissions:view",
    "submissions:create",
    "submissions:edit",
    "escalations:view",
    "escalations:approve",
    "portals:view",
    "portals:manage",
    "users:manage",
    "audit:view",
    "audit:export",
    "notifications:view",
    "settings:manage"
  ] as Permission[]
};

export const dashboardData: DashboardData = {
  kpis: {
    submissionsToday: 38,
    successRate: 91,
    averageMinutes: 3.8,
    escalationsPending: 4
  },
  jobs: [
    {
      id: "JOB-9091",
      submissionId: "SUB-2026-1001",
      portalName: "AXA Broker Portal",
      status: "processing",
      step: "Document upload",
      confidence: 92,
      startedAt: "2026-06-01T08:17:00.000Z"
    },
    {
      id: "JOB-9092",
      submissionId: "SUB-2026-1002",
      portalName: "Allianz Commercial",
      status: "escalated",
      step: "Risk class mapping",
      confidence: 61,
      startedAt: "2026-06-01T07:46:00.000Z"
    },
    {
      id: "JOB-9093",
      submissionId: "SUB-2026-1003",
      portalName: "AXA Broker Portal",
      status: "completed",
      step: "Quote extraction",
      confidence: 97,
      startedAt: "2026-06-01T07:00:00.000Z"
    }
  ],
  portals: [
    {
      id: "por_axa",
      name: "AXA Broker Portal",
      loginUrl: "https://portal.example/axa",
      portalType: "Motor",
      health: "healthy",
      lastHealthCheck: "2026-06-01T08:50:00.000Z",
      successRate: 96,
      credentialsConfigured: true
    },
    {
      id: "por_allianz",
      name: "Allianz Commercial",
      loginUrl: "https://portal.example/allianz",
      portalType: "Commercial",
      health: "degraded",
      lastHealthCheck: "2026-06-01T08:20:00.000Z",
      successRate: 82,
      credentialsConfigured: true
    },
    {
      id: "por_zurich",
      name: "Zurich SME",
      loginUrl: "https://portal.example/zurich",
      portalType: "SME",
      health: "offline",
      lastHealthCheck: "2026-06-01T07:55:00.000Z",
      successRate: 41,
      credentialsConfigured: false
    }
  ]
};

export const submissions: Submission[] = [
  {
    id: "SUB-2026-1001",
    customer: "Avery Collins",
    coverageType: "Motor Fleet",
    status: "processing",
    portalCount: 3,
    documentCount: 4,
    createdAt: "2026-06-01T08:15:00.000Z",
    confidence: 92
  },
  {
    id: "SUB-2026-1002",
    customer: "Northline Foods",
    coverageType: "Commercial Property",
    status: "escalated",
    portalCount: 2,
    documentCount: 7,
    createdAt: "2026-06-01T07:42:00.000Z",
    confidence: 61
  },
  {
    id: "SUB-2026-1003",
    customer: "Iris Fernando",
    coverageType: "Personal Auto",
    status: "completed",
    portalCount: 3,
    documentCount: 2,
    createdAt: "2026-06-01T06:58:00.000Z",
    confidence: 97
  }
];

export const submissionDocuments: SubmissionDocument[] = [
  {
    id: "doc_001",
    submissionId: "SUB-2026-1001",
    filename: "vehicle-schedule.pdf",
    documentType: "pdf",
    cloudinaryPublicId: "submissions/SUB-2026-1001/documents/SUB-2026-1001/pdf/vehicle-schedule",
    cloudinaryUrl: "https://res.cloudinary.com/demo/raw/upload/vehicle-schedule.pdf",
    uploadedBy: "usr_002",
    createdAt: "2026-06-01T08:16:00.000Z"
  },
  {
    id: "doc_002",
    submissionId: "SUB-2026-1001",
    filename: "driver-claims-history.docx",
    documentType: "docx",
    cloudinaryPublicId: "submissions/SUB-2026-1001/documents/SUB-2026-1001/docx/driver-claims-history",
    cloudinaryUrl: "https://res.cloudinary.com/demo/raw/upload/driver-claims-history.docx",
    uploadedBy: "usr_002",
    createdAt: "2026-06-01T08:17:12.000Z"
  }
];

export const escalations: Escalation[] = [
  {
    id: "ESC-401",
    jobId: "JOB-9092",
    submissionId: "SUB-2026-1002",
    reason: "Portal DOM changed: deterministic field match failed for Risk Class",
    suggestedAction: "Map visible label 'Business category' to internal risk_class",
    status: "pending",
    confidence: 61,
    ageMinutes: 34
  },
  {
    id: "ESC-402",
    jobId: "JOB-9101",
    submissionId: "SUB-2026-1007",
    reason: "Autocomplete options timed out after portal update",
    suggestedAction: "Select SME Trade Code manually",
    status: "pending",
    confidence: 58,
    ageMinutes: 18
  }
];

export const auditRecords: AuditRecord[] = [
  {
    id: "AUD-7001",
    timestamp: "2026-06-01T08:18:32.000Z",
    actor: "agent",
    action: "dom_snapshot_stored",
    target: "JOB-9091",
    status: "success",
    hash: "sha256:91ce0a7f"
  },
  {
    id: "AUD-7002",
    timestamp: "2026-06-01T07:47:12.000Z",
    actor: "agent",
    action: "gemini_fallback_requested",
    target: "JOB-9092",
    status: "escalated",
    hash: "sha256:18b40f9e"
  },
  {
    id: "AUD-7003",
    timestamp: "2026-06-01T06:59:40.000Z",
    actor: "usr_002",
    action: "submission_created",
    target: "SUB-2026-1003",
    status: "success",
    hash: "sha256:ab8c372d"
  }
];

export const users = [
  { id: "usr_001", name: "Kumar Admin", email: "admin@brokerflow.local", role: "Super Admin", status: "Active", lastLogin: "08:35" },
  { id: "usr_002", name: "Maya Manager", email: "maya@brokerflow.local", role: "Manager", status: "Active", lastLogin: "07:12" },
  { id: "usr_003", name: "Naveen Staff", email: "naveen@brokerflow.local", role: "Staff", status: "Password reset required", lastLogin: "Never" }
];

export const notifications: Notification[] = [
  {
    id: "ntf_001",
    userId: "usr_001",
    channel: "in_app",
    title: "Escalation SLA warning",
    body: "ESC-401 has been pending for more than 30 minutes.",
    read: false,
    createdAt: "2026-06-01T08:30:00.000Z"
  },
  {
    id: "ntf_002",
    userId: "usr_001",
    channel: "system",
    title: "Portal DOM snapshot refreshed",
    body: "AXA Broker Portal snapshot was updated after successful verification.",
    read: false,
    createdAt: "2026-06-01T08:19:00.000Z"
  }
];

export const domSnapshots: DomSnapshot[] = [
  {
    id: "dom_001",
    portalId: "por_axa",
    jobId: "JOB-9091",
    url: "https://portal.example/axa/quote",
    step: "risk_details",
    sanitizedDom: "<form><label>Business category</label><select></select><label>Vehicle count</label><input /></form>",
      visibleLabels: ["Business category", "Vehicle count"],
      fingerprint: "sha256:2d44ab21",
      domVersion: 1,
      parentSnapshotId: null,
      routeFingerprint: "sha256:seedroute",
      status: "approved",
      changeReport: null,
      createdAt: "2026-06-01T08:18:32.000Z"
    }
  ];
