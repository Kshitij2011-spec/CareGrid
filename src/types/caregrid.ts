export type FacilityId = "A" | "B" | "C";
export type ResourceKey = "team" | "CT" | "ICU" | "ventilator" | "blood";
export type RoleName = "Presenter" | "Dispatch" | "Crew" | "Hospital" | "Family";
export type CandidateStatus = "supported" | "verify" | "review" | "mismatch" | "pending";
export type ReasonValue = "Operator direction" | "Staffing" | "Equipment" | "Capacity";

export interface ResourceReport {
  value: boolean;
  at: number;
  source: string;
}

export interface HospitalReply {
  state: string;
  requestId: string;
  revision: number;
  start: number;
  end: number;
  actor: string;
  at: number;
  invalidated?: boolean;
}

export interface ActiveRequest {
  id: FacilityId;
  uid: string;
  seen: number | null;
  at: number;
  answer: string;
  reply: HospitalReply | null;
  reason: string;
  conflict: boolean;
  eta?: number | null;
  notified?: number | null;
  responded?: number;
  change?: string;
}

export interface CandidateRow {
  id: FacilityId;
  status: CandidateStatus;
  reasons: string[];
  trip: { path: string[]; minutes: number } | null;
  eta: number | null;
}

export interface HistoryEntry {
  at: number;
  message: string;
  actor: string;
}

export interface OperationState {
  step:
    | "waiting"
    | "reported"
    | "assigned"
    | "accepted"
    | "toPickup"
    | "pickup"
    | "assessed"
    | "closed";
  pickup: string;
  details: string;
  provisional?: FacilityId;
  hospitalStart?: number;
  assessmentNote?: string;
  extraNeeds?: string[];
  driverPing?: {
    at: number;
    hospitalId: FacilityId | null;
    note: string;
  } | null;
  operatorNotice?: {
    at: number;
    fromId: FacilityId | null;
    toId: FacilityId | null;
    message: string;
  } | null;
  handoverRecorded?: {
    at: number;
    recipient: string;
    note?: string;
  } | null;
}

export interface CompletedCaseSummary {
  ref: string;
  pickup: string;
  unit: string;
  hospitalId?: FacilityId;
  recipient?: string;
  outcome?: string;
  closedAt: number;
}

export interface TransferDraft {
  ref: string;
  id: string;
  origin: FacilityId;
  needs: ResourceKey[];
  destination: FacilityId | null;
}

export interface CommandStateData {
  unit: string;
  ref: string;
  needs: ResourceKey[];
  revision: number;
  reports: Record<FacilityId, Record<ResourceKey, ResourceReport>>;
  now: number;
  peak: boolean;
  flood: boolean;
  blocked: boolean;
  stage: string;
  request: ActiveRequest | null;
  history: HistoryEntry[];
  cancelled: Partial<Record<FacilityId, number>>;
  transfer: TransferDraft | null;
  operation?: OperationState;
  completedCases?: CompletedCaseSummary[];
  rows: CandidateRow[];
}

export interface SnapshotGrantLink {
  id: string;
  role: RoleName;
  facility: FacilityId | "";
}

export interface HospitalSnapshotData {
  id: FacilityId;
  operational?: boolean;
  reports: Record<ResourceKey, ResourceReport>;
  cancelled: number | null;
  now: number;
  request?: ActiveRequest;
  needs?: ResourceKey[];
  revision?: number;
  stage?: string;
  unit?: string;
  ref?: string;
  incidentDetails?: string;
  assessmentNote?: string;
  extraNeeds?: string[];
  handoverRecorded?: {
    at: number;
    recipient: string;
    note?: string;
  };
}

export interface FamilySnapshotData {
  stage: string;
  destination: FacilityId | null;
  eta: number | null;
  now: number;
}

export interface CareGridSnapshot<T = any> {
  role: RoleName;
  facility: string;
  expires: number;
  links: SnapshotGrantLink[];
  version: number;
  issued: number;
  publicUpdatedAt?: number;
  data: T;
}
