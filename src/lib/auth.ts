import type { RoleName } from "../types/caregrid";

const SESSION_KEY = "caregrid.active.secret";
const VALID_HEX_64 = /^[a-f0-9]{64}$/;

export function isValidSecret(value: string | null | undefined): boolean {
  return typeof value === "string" && VALID_HEX_64.test(value);
}

export function generateSecret(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(secret: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function createCommandId(): string {
  return generateSecret();
}

export function extractSecretFromInput(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  if (isValidSecret(text)) return text;
  try {
    const parsed = new URL(text);
    const fromHash = new URLSearchParams(parsed.hash.slice(1)).get("join");
    if (isValidSecret(fromHash)) return fromHash;
    const fromQuery = parsed.searchParams.get("join");
    if (isValidSecret(fromQuery)) return fromQuery;
  } catch {
    const match = text.match(/join=([a-f0-9]{64})/i);
    if (match && isValidSecret(match[1].toLowerCase())) return match[1].toLowerCase();
  }
  return null;
}

export function consumeJoinFragment(): string | null {
  if (typeof window === "undefined") return null;
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const candidate = fragment.get("join");
  if (candidate !== null) {
    fragment.delete("join");
    const nextHash = fragment.size ? `#${fragment.toString()}` : "";
    window.history.replaceState(null, "", window.location.pathname + window.location.search + nextHash);
    if (isValidSecret(candidate)) {
      sessionStorage.setItem(SESSION_KEY, candidate);
      return candidate;
    }
  }
  return null;
}

export function getStoredSecret(): string | null {
  if (typeof window === "undefined") return null;
  const value = sessionStorage.getItem(SESSION_KEY);
  return isValidSecret(value) ? value : null;
}

export function storeSecret(secret: string): void {
  if (isValidSecret(secret)) {
    sessionStorage.setItem(SESSION_KEY, secret);
  }
}

export function clearStoredSecret(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

export function routeForRole(role: RoleName): string {
  switch (role) {
    case "Crew":
      return "/design-system/field-home.html";
    case "Hospital":
      return "/receive";
    case "Family":
      return "/status";
    case "Presenter":
    case "Dispatch":
    default:
      return "/run";
  }
}

export function buildInviteUrl(role: RoleName, secret: string): string {
  const base = typeof window !== "undefined" ? window.location.origin : "";
  const path = routeForRole(role);
  return `${base}${path}#join=${secret}`;
}
