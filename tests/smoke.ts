import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

async function importFrontendModules() {
  await Promise.all([
    import("../src/app/page.js"),
    import("../src/app/login/page.js"),
    import("../src/app/(app)/layout.js"),
    import("../src/app/(app)/dashboard/page.js"),
    import("../src/app/(app)/jobs/page.js"),
    import("../src/app/(app)/jobs/[id]/page.js"),
    import("../src/app/(app)/submissions/page.js"),
    import("../src/app/(app)/submissions/new/page.js"),
    import("../src/app/(app)/submissions/[id]/page.js"),
    import("../src/app/(app)/escalations/page.js"),
    import("../src/app/(app)/escalations/[id]/page.js"),
    import("../src/app/(app)/portals/page.js"),
    import("../src/app/(app)/portals/new/page.js"),
    import("../src/app/(app)/portals/[id]/page.js"),
    import("../src/app/(app)/audit/page.js"),
    import("../src/app/(app)/notifications/page.js"),
    import("../src/app/(app)/users/page.js"),
    import("../src/app/(app)/settings/page.js"),
    import("../src/app/(app)/agent/page.js"),
    import("../src/components/auth/login-form.js"),
    import("../src/components/dashboard/submission-trend-chart.js"),
    import("../src/components/layout/app-shell.js"),
    import("../src/components/layout/escalation-realtime-badge.js"),
    import("../src/components/submissions/new-submission-form.js"),
    import("../src/components/submissions/submissions-list-panel.js"),
    import("../src/components/submissions/submission-feedback-buttons.js"),
    import("../src/components/escalations/escalation-resolution-panel.js"),
    import("../src/components/escalations/escalation-evidence-viewer.js"),
    import("../src/components/portals/portal-create-form.js"),
    import("../src/components/portals/portal-credentials-form.js"),
    import("../src/components/notifications/notification-center-panel.js"),
    import("../src/components/users/user-management-panel.js"),
    import("../src/components/audit/audit-log-panel.js"),
    import("../src/lib/api-client.js"),
    import("../src/lib/api.js"),
    import("../src/lib/demo-data.js"),
    import("../src/lib/format.js")
  ]);
}

function assertFrontendEnvIsPublicOnly() {
  const envExample = readFileSync(".env.example", "utf8");
  const keys = envExample
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split("=")[0]);

  assert.equal(keys.length > 0, true);
  assert.equal(keys.every((key) => key.startsWith("NEXT_PUBLIC_")), true);
  assert.equal(envExample.includes("GEMINI_API_KEY"), false);
  assert.equal(envExample.includes("CLOUDINARY_API_SECRET"), false);
  assert.equal(envExample.includes("MAIL_PASSWORD"), false);
}

function assertGlobalCssHasDesignSystemTokens() {
  const globals = readFileSync("src/app/globals.css", "utf8");
  assert.equal(globals.includes("--color-primary"), true);
  assert.equal(globals.includes("--color-accent"), true);
  assert.equal(globals.includes("--surface"), true);
  assert.equal(globals.includes("--primary"), true);
  assert.equal(globals.includes(".app-shell"), true);
  assert.equal(globals.includes(".auth-page"), true);
}

function assertRouteInventoriesMentionCoreSurfaces() {
  const hasFrontendInventory = existsSync("../docs/frontend-route-inventory.md");
  const hasApiInventory = existsSync("../docs/api-route-inventory.md");
  const frontendInventory = hasFrontendInventory
    ? readFileSync("../docs/frontend-route-inventory.md", "utf8")
    : readFileSync("src/components/layout/app-navigation.tsx", "utf8");
  const apiInventory = hasApiInventory
    ? readFileSync("../docs/api-route-inventory.md", "utf8")
    : readFileSync("src/lib/api.ts", "utf8");

  for (const route of ["/dashboard", "/submissions/new", "/portals", "/audit", "/agent"]) {
    assert.equal(frontendInventory.includes(route), true);
  }

  if (hasApiInventory) {
    assert.equal(
      apiInventory.includes("/api/auth/login") || apiInventory.includes("/auth/login"),
      true
    );
    assert.equal(
      apiInventory.includes("/api/submissions") || apiInventory.includes("/submissions"),
      true
    );
    assert.equal(
      apiInventory.includes("/api/internal/agent/dom-match") || apiInventory.includes("/internal/agent/dom-match"),
      true
    );
  }
}

function assertImplementedFrontendContracts() {
  const loginForm = readFileSync("src/components/auth/login-form.tsx", "utf8");
  assert.equal(loginForm.includes("mfaChallengeToken"), true);
  assert.equal(loginForm.includes("verifyMfaLogin"), true);
  assert.equal(loginForm.includes('window.location.href = "/dashboard"'), true);
  assert.equal(loginForm.includes("brokerflow_access_token"), true);

  const appShell = readFileSync("src/components/layout/app-shell.tsx", "utf8");
  assert.equal(appShell.includes("getRequiredCurrentUser"), true);
  assert.equal(appShell.includes("notifications:view"), true);
  assert.equal(appShell.includes("user.permissions.includes"), true);
  assert.equal(
    appShell.includes("visibleNav = nav.filter") || appShell.includes("visibleModules"),
    true
  );
  assert.equal(appShell.includes("settings:manage"), true);
  assert.equal(appShell.includes("users:manage"), true);
  assert.equal(appShell.includes("EscalationRealtimeBadge"), true);
  const permissionGate = readFileSync("src/components/auth/permission-gate.tsx", "utf8");
  assert.equal(permissionGate.includes("permissions.includes(require)"), true);
  assert.equal(permissionGate.includes("fallback"), true);
  const escalationBadge = readFileSync("src/components/layout/escalation-realtime-badge.tsx", "utf8");
  assert.equal(escalationBadge.includes("new WebSocket"), true);
  assert.equal(escalationBadge.includes("/jobs/status-stream"), true);
  assert.equal(escalationBadge.includes("brokerflow_access_token"), true);

  const dashboard = readFileSync("src/app/(app)/dashboard/page.tsx", "utf8");
  const trendChart = readFileSync("src/components/dashboard/submission-trend-chart.tsx", "utf8");
  assert.equal(dashboard.includes("Submissions today"), true);
  assert.equal(dashboard.includes("Live job queue"), true);
  assert.equal(dashboard.includes("Portal health"), true);
  assert.equal(dashboard.includes("Operator stats"), true);
  assert.equal(dashboard.includes("SubmissionTrendChart"), true);
  assert.equal(trendChart.includes('role="img"'), true);
  assert.equal(trendChart.includes("trend-bar completed"), true);
  assert.equal(dashboard.includes("var(--accent)"), false);

  const submissionsList = readFileSync("src/components/submissions/submissions-list-panel.tsx", "utf8");
  assert.equal(submissionsList.includes("submission-search"), true);
  assert.equal(submissionsList.includes("submission-status"), true);
  assert.equal(submissionsList.includes("Last 30 days"), true);
  assert.equal(submissionsList.includes("Page {page} of {pageCount}"), true);

  const submissionDetail = readFileSync("src/app/(app)/submissions/[id]/page.tsx", "utf8");
  assert.equal(submissionDetail.includes("Status timeline"), true);
  assert.equal(submissionDetail.includes("Portal jobs"), true);
  assert.equal(submissionDetail.includes("Quotes"), true);
  assert.equal(submissionDetail.includes("Submission documents"), true);
  assert.equal(submissionDetail.includes("SubmissionFeedbackButtons"), true);
  const feedbackButtons = readFileSync("src/components/submissions/submission-feedback-buttons.tsx", "utf8");
  assert.equal(feedbackButtons.includes("ThumbsUp"), true);
  assert.equal(feedbackButtons.includes("ThumbsDown"), true);
  assert.equal(feedbackButtons.includes("submitSubmissionFeedback"), true);

  const escalationDetail = readFileSync("src/app/(app)/escalations/[id]/page.tsx", "utf8");
  const escalationEvidence = readFileSync("src/components/escalations/escalation-evidence-viewer.tsx", "utf8");
  const escalationResolution = readFileSync("src/components/escalations/escalation-resolution-panel.tsx", "utf8");
  assert.equal(escalationDetail.includes("Resolution timeline"), true);
  assert.equal(escalationEvidence.includes("split-view"), true);
  assert.equal(escalationEvidence.includes("Zoom in"), true);
  assert.equal(escalationResolution.includes("Confirm override"), true);
  assert.equal(escalationResolution.includes("Abort"), true);

  const auditPanel = readFileSync("src/components/audit/audit-log-panel.tsx", "utf8");
  const auditEvidence = readFileSync("src/components/audit/audit-evidence-button.tsx", "utf8");
  const auditExport = readFileSync("src/components/audit/audit-export-button.tsx", "utf8");
  assert.equal(auditPanel.includes("audit-date-from"), true);
  assert.equal(auditPanel.includes("audit-date-to"), true);
  assert.equal(auditPanel.includes("AuditExportButton"), true);
  assert.equal(auditEvidence.includes('role="dialog"'), true);
  assert.equal(auditEvidence.includes("Before screenshot pending"), true);
  assert.equal(auditExport.includes("audit-export-"), true);

  const portalsPage = readFileSync("src/app/(app)/portals/page.tsx", "utf8");
  const newPortalPage = readFileSync("src/app/(app)/portals/new/page.tsx", "utf8");
  const portalDetailPage = readFileSync("src/app/(app)/portals/[id]/page.tsx", "utf8");
  const portalHealthCheckButton = readFileSync("src/components/portals/portal-health-check-button.tsx", "utf8");
  assert.equal(portalsPage.includes('href="/portals/new"'), true);
  assert.equal(portalsPage.includes("PortalHealthCheckButton"), true);
  assert.equal(portalsPage.includes("credentialRotationDue"), true);
  assert.equal(portalsPage.includes("rotation due"), true);
  assert.equal(portalsPage.includes("credentialAgeDays"), true);
  assert.equal(newPortalPage.includes("PortalCreateForm"), true);
  assert.equal(portalDetailPage.includes("PortalCredentialsForm"), true);
  assert.equal(portalDetailPage.includes("PortalMetadataForm"), true);
  assert.equal(portalDetailPage.includes("PortalHealthCheckButton"), true);
  assert.equal(portalHealthCheckButton.includes('role="dialog"'), true);
  assert.equal(portalHealthCheckButton.includes("health-screenshot"), true);
  assert.equal(portalHealthCheckButton.includes("Health screenshot unavailable"), true);

  const usersPanel = readFileSync("src/components/users/user-management-panel.tsx", "utf8");
  assert.equal(usersPanel.includes("new-user-email"), true);
  assert.equal(usersPanel.includes("new-user-role"), true);
  assert.equal(usersPanel.includes("Generate temporary password"), true);
  assert.equal(usersPanel.includes("updateUserStatus"), true);
  assert.equal(usersPanel.includes("resetUserTemporaryPassword"), true);
  assert.equal(usersPanel.includes('className="badge neutral"'), true);
  assert.equal(usersPanel.includes("isCreateOpen"), true);
  assert.equal(usersPanel.includes('role="dialog"'), true);
  assert.equal(usersPanel.includes("create-user-button"), true);

  const documentUploadPanel = readFileSync("src/components/documents/document-upload-panel.tsx", "utf8");
  assert.equal(documentUploadPanel.includes("onDocumentCountChange"), true);
  assert.equal(documentUploadPanel.includes("onDrop"), true);
  assert.equal(documentUploadPanel.includes("progress-track"), true);
  assert.equal(documentUploadPanel.includes("Retry upload"), true);
  const newSubmissionForm = readFileSync("src/components/submissions/new-submission-form.tsx", "utf8");
  assert.equal(newSubmissionForm.includes("Company / customer batch"), true);
  assert.equal(newSubmissionForm.includes("selectedCustomerIds"), true);
  assert.equal(newSubmissionForm.includes("customerDataId: customer.id"), true);
  const serverApi = readFileSync("src/lib/api.ts", "utf8");
  assert.equal(serverApi.includes('"DailyStat"'), true);
  assert.equal(serverApi.includes("/documents/prepare-upload"), true);
  assert.equal(serverApi.includes("getDraftUploadSignature"), true);
}

async function run() {
  await importFrontendModules();
  assertFrontendEnvIsPublicOnly();
  assertGlobalCssHasDesignSystemTokens();
  assertRouteInventoriesMentionCoreSurfaces();
  assertImplementedFrontendContracts();
  console.log("frontend-smoke-ok");
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
