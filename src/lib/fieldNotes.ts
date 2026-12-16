import { useEffect, useState } from "react";

export interface FieldNotesRelay {
  ref: string;
  extraNeeds?: string[];
  assessmentNote?: string;
  handover?: {
    recipient: string;
    note?: string;
    at: number;
  };
}

/**
 * Subscribe to same-browser Field assessment/handover notes so extra capabilities
 * (ICU, ventilator, blood), crew brief, and handover note appear immediately
 * alongside Convex snapshots even before cloud functions are redeployed.
 */
export function useFieldNotesRelay(caseRef: string | undefined): FieldNotesRelay | null {
  const [relay, setRelay] = useState<FieldNotesRelay | null>(null);

  useEffect(() => {
    setRelay((prev) => (prev && prev.ref === caseRef ? prev : null));
  }, [caseRef]);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("caregrid.field.notes");
    channel.onmessage = (event) => {
      const msg = event.data;
      if (!msg || !msg.ref || (caseRef && msg.ref !== caseRef)) return;
      if (msg.type === "FIELD_ASSESSMENT") {
        setRelay((prev) => ({
          ...(prev && prev.ref === msg.ref ? prev : { ref: msg.ref }),
          extraNeeds: Array.isArray(msg.extraNeeds) ? msg.extraNeeds : [],
          assessmentNote: typeof msg.assessmentNote === "string" ? msg.assessmentNote : "",
        }));
      } else if (msg.type === "FIELD_HANDOVER") {
        setRelay((prev) => ({
          ...(prev && prev.ref === msg.ref ? prev : { ref: msg.ref }),
          handover: {
            recipient: String(msg.recipient || ""),
            note: typeof msg.note === "string" ? msg.note : "",
            at: Number(msg.at) || 0,
          },
        }));
      }
    };
    return () => channel.close();
  }, [caseRef]);

  return caseRef && relay?.ref === caseRef ? relay : null;
}
