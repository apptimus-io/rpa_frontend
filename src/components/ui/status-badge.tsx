import { statusTone } from "@/lib/format";
import type { Status } from "@/types/domain";

export function StatusBadge({ status }: { status: Status | "success" | "healthy" | "degraded" | "offline" | string }) {
  return <span className={`badge status-badge ${statusTone(status as Status)}`}>{status.replaceAll("_", " ")}</span>;
}
