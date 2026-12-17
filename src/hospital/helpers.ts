import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  HelpCircle,
  XCircle,
} from "lucide-react";
import { RESOURCE_LABELS, formatClockIST } from "../lib/routes";
import type {
  ActiveRequest,
  HospitalSnapshotData,
  ReasonValue,
  ResourceKey,
} from "../types/caregrid";

export const HOSPITAL_REASONS: ReasonValue[] = ["Staffing", "Equipment", "Capacity"];

export interface RequestBadgeInfo {
  tone: "green" | "amber" | "red" | "blue" | "neutral";
  label: string;
  Icon: typeof Clock;
}

/** Map the active pre-alert state into a paired icon + text badge. */
export function getRequestBadge(req: ActiveRequest): RequestBadgeInfo {
  if (req.answer === "Ready" && req.reply) {
    return {
      tone: "green",
      label: `Ready · ${formatClockIST(req.reply.start)}–${formatClockIST(req.reply.end)}`,
      Icon: CheckCircle2,
    };
  }
  if (req.answer === "Review required") {
    return { tone: "amber", label: "Review required", Icon: AlertTriangle };
  }
  if (req.answer === "Limited" || req.answer === "Unable") {
    return {
      tone: "red",
      label: req.reason ? `${req.answer} · ${req.reason}` : req.answer,
      Icon: XCircle,
    };
  }
  if (req.answer === "Cannot confirm yet") {
    return { tone: "amber", label: "Cannot confirm yet", Icon: HelpCircle };
  }
  if (req.seen !== null) {
    return { tone: "blue", label: "Seen · reply pending", Icon: Eye };
  }
  return { tone: "neutral", label: "New pre-alert", Icon: Clock };
}

export interface ReadinessEvaluation {
  beforeArrival: boolean;
  readyWindow: string | null;
  canConfirmReady: boolean;
  blockedReason: string;
}

/** Mirror convex/domain.js reply validation so Ready is only enabled when valid. */
export function evaluateReadiness(data: HospitalSnapshotData): ReadinessEvaluation {
  const req = data.request ?? null;
  const needs = data.needs ?? [];
  const stage = data.stage ?? "";
  const beforeArrival = ["Assigned", "Destination selected", "En route"].includes(stage);
  const reqEta = req?.eta ?? null;

  const readyWindow =
    reqEta !== null ? `${formatClockIST(reqEta - 5)}–${formatClockIST(reqEta + 5)} IST` : null;

  const conflictingNeeds = needs.filter((k: ResourceKey) => {
    const rep = data.reports[k];
    return rep ? !rep.value && data.now - rep.at < 15 : false;
  });

  const canConfirmReady =
    !!req &&
    beforeArrival &&
    needs.length > 0 &&
    reqEta !== null &&
    data.now <= reqEta + 5 &&
    conflictingNeeds.length === 0;

  let blockedReason = "";
  if (req && beforeArrival && !canConfirmReady) {
    if (needs.length === 0) {
      blockedReason = "Patient requirements are still pending; Ready requires confirmed needs.";
    } else if (reqEta === null) {
      blockedReason = "Route ETA is currently unknown; cannot confirm an arrival window.";
    } else if (data.now > reqEta + 5) {
      blockedReason = "Scenario clock has passed the proposed arrival window.";
    } else if (conflictingNeeds.length > 0) {
      blockedReason = `${conflictingNeeds.map((k) => RESOURCE_LABELS[k]).join(" & ")} is currently reported unavailable.`;
    }
  }

  return { beforeArrival, readyWindow, canConfirmReady, blockedReason };
}
