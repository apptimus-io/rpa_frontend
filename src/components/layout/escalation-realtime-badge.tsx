"use client";

import { useEffect, useState } from "react";

type RealtimeEvent =
  | { type: "connected"; pendingEscalations: number }
  | { type: "escalation_count_changed"; pendingEscalations: number }
  | { type: "job_status_changed" }
  | { type: "heartbeat" };

function websocketUrl() {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api";
  const url = new URL(apiBaseUrl);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.pathname = `${url.pathname.replace(/\/$/, "")}/jobs/status-stream`;
  return url;
}

export function EscalationRealtimeBadge({ initialCount }: { initialCount: number }) {
  const [pendingCount, setPendingCount] = useState(initialCount);

  useEffect(() => {
    const token = window.localStorage.getItem("brokerflow_access_token");
    const url = websocketUrl();
    if (token) {
      url.searchParams.set("token", token);
    }

    const socket = new WebSocket(url);
    socket.addEventListener("message", (event) => {
      try {
        const data = JSON.parse(event.data as string) as RealtimeEvent;
        if (data.type === "connected" || data.type === "escalation_count_changed") {
          setPendingCount(data.pendingEscalations);
        }
      } catch {
        // Ignore malformed real-time frames; normal API rendering remains authoritative.
      }
    });

    return () => socket.close();
  }, []);

  if (pendingCount <= 0) {
    return null;
  }

  return <span className="badge warning" style={{ marginLeft: "auto" }}>{pendingCount}</span>;
}
