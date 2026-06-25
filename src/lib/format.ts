import type { Status } from "@/types/domain";

export function statusTone(status: Status | "success" | "healthy" | "degraded" | "offline") {
  if (["completed", "approved", "overridden", "success", "healthy"].includes(status)) return "success";
  if (["processing", "queued"].includes(status)) return "info";
  if (["escalated", "pending", "degraded"].includes(status)) return "warning";
  if (["failed", "cancelled", "offline"].includes(status)) return "error";
  return "neutral";
}

export function shortDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}
