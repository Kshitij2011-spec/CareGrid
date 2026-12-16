import { ConvexReactClient } from "convex/react";
import { ConvexHttpClient } from "convex/browser";

const configuredUrl = import.meta.env.VITE_CONVEX_URL?.trim();
const localFallback =
  typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? "http://127.0.0.1:3210"
    : "";

export const CONVEX_URL = configuredUrl || localFallback || "https://rosy-mandrill-524.convex.cloud";

export const convexClient = new ConvexReactClient(CONVEX_URL);
export const convexHttp = new ConvexHttpClient(CONVEX_URL);
