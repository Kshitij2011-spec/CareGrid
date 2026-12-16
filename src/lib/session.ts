import { useEffect, useState } from "react";

export function useGrantExpired(expires: number | undefined): boolean {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setNowMs(Date.now());
    if (!expires) return;
    const remaining = expires - Date.now();
    if (remaining <= 0) return;
    const timer = window.setTimeout(() => setNowMs(Date.now()), remaining + 50);
    return () => window.clearTimeout(timer);
  }, [expires]);

  return expires !== undefined && nowMs >= expires;
}

export function formatRealTime(epochMs: number | undefined): string {
  if (!epochMs || !Number.isFinite(epochMs)) return "Unknown";
  return new Date(epochMs).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatCommandError(err: unknown): { tone: "red" | "blue"; text: string } {
  const msg = err instanceof Error ? err.message : "Command failed";
  if (msg.includes("STALE")) {
    return {
      tone: "blue",
      text: "State updated elsewhere — refreshed with the latest server snapshot. Review the current case and retry.",
    };
  }
  if (msg.includes("EXPIRED") || msg.includes("DENIED")) {
    return {
      tone: "red",
      text: "Access denied or session expired. Join with a valid Studio invitation link.",
    };
  }
  return {
    tone: "red",
    text: `Action rejected (${msg}). Check current stage and case requirements.`,
  };
}
