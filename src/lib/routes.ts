import type { FacilityId, ResourceKey } from "../types/caregrid";

// Exact OSRM pickup route observed from design-system/field-home.html (demoRoute)
export const DEMO_PICKUP_ROUTE: [number, number][] = [
  [72.879181, 19.072455], [72.878594, 19.072663], [72.878615, 19.07272], [72.878732, 19.073028],
  [72.878861, 19.073368], [72.879015, 19.07381], [72.879122, 19.074121], [72.879367, 19.074725],
  [72.878741, 19.075024], [72.878437, 19.075188], [72.878144, 19.075369], [72.878057, 19.075426],
  [72.878011, 19.075456], [72.877953, 19.075493], [72.877359, 19.075879], [72.877275, 19.075934],
  [72.8773, 19.075959], [72.877447, 19.076106], [72.877531, 19.076188], [72.877589, 19.076265],
  [72.877918, 19.076703], [72.87824, 19.077141], [72.878405, 19.077363], [72.878723, 19.077793],
  [72.878409, 19.077898], [72.878091, 19.078012], [72.877883, 19.078102], [72.877478, 19.078269],
  [72.877173, 19.078399], [72.877084, 19.078405], [72.876719, 19.078567], [72.876619, 19.078615],
  [72.875806, 19.079003], [72.875709, 19.079047], [72.875623, 19.079136], [72.874889, 19.079478],
  [72.874729, 19.079553], [72.874435, 19.079717], [72.870489, 19.081587], [72.870377, 19.081647],
  [72.870048, 19.081816], [72.869129, 19.082247],
];

export const AMBULANCE_ORIGIN: [number, number] = DEMO_PICKUP_ROUTE[0];
export const PICKUP_POINT: [number, number] = DEMO_PICKUP_ROUTE[DEMO_PICKUP_ROUTE.length - 1];

export interface AreaAmbulance {
  unit: string;
  area: string;
  etaMinutes: number;
  distanceKm: number;
  coords: [number, number];
  assignable: boolean;
}

export const AREA_AMBULANCES: AreaAmbulance[] = [
  {
    unit: "AMB-04",
    area: "Kurla South",
    etaMinutes: 7,
    distanceKm: 1.5,
    coords: AMBULANCE_ORIGIN,
    assignable: true,
  },
  {
    unit: "AMB-07",
    area: "Kalina · BKC",
    etaMinutes: 9,
    distanceKm: 1.9,
    coords: [72.8648, 19.0764],
    assignable: false,
  },
  {
    unit: "AMB-11",
    area: "Kurla East",
    etaMinutes: 11,
    distanceKm: 2.3,
    coords: [72.8826, 19.0862],
    assignable: false,
  },
];

// Exact OSRM hospital routes and detours observed from design-system/hospital-routes.js
const B_DETOUR_COORDS: [number, number][] = [
  [72.877173, 19.078399], [72.877478, 19.078269], [72.877883, 19.078102], [72.878091, 19.078012],
  [72.878409, 19.077898], [72.878723, 19.077793], [72.879137, 19.078334], [72.880208, 19.079721],
  [72.880305, 19.079848], [72.880377, 19.07994], [72.880461, 19.080047], [72.881422, 19.081256],
  [72.881995, 19.082311], [72.882226, 19.082735], [72.882276, 19.082829], [72.882523, 19.083283],
  [72.882577, 19.083402], [72.882585, 19.083412], [72.882648, 19.083497], [72.882778, 19.083632],
  [72.882862, 19.083725], [72.882914, 19.083755], [72.88338, 19.084028], [72.883492, 19.084563],
  [72.883259, 19.084593], [72.883269, 19.085024], [72.88327, 19.085099], [72.883259, 19.085134],
  [72.883212, 19.085164], [72.883145, 19.085183], [72.883109, 19.085212], [72.883089, 19.085285],
  [72.883062, 19.085435], [72.883665, 19.085378], [72.883674, 19.085465], [72.883656, 19.085556],
  [72.883681, 19.085694], [72.883715, 19.085881], [72.883811, 19.086309], [72.883876, 19.086616],
  [72.884013, 19.087197], [72.884093, 19.087593], [72.884158, 19.087913], [72.884243, 19.088333],
  [72.883557, 19.088395], [72.883107, 19.088443], [72.882886, 19.088486], [72.882678, 19.088528],
  [72.882534, 19.088564], [72.882341, 19.088611], [72.882162, 19.088644], [72.88203, 19.088657],
  [72.881855, 19.08867], [72.881379, 19.088688], [72.881555, 19.089079], [72.881796, 19.089548],
  [72.88187, 19.089711], [72.882028, 19.090096], [72.882085, 19.090235], [72.882255, 19.090633],
  [72.882378, 19.091021], [72.882636, 19.092129], [72.882662, 19.092275], [72.882727, 19.092636],
  [72.882808, 19.092878], [72.882641, 19.093037], [72.882607, 19.093082], [72.88257, 19.093151],
  [72.882535, 19.093225], [72.88246, 19.093363], [72.882374, 19.093528], [72.882355, 19.093592],
  [72.882346, 19.093647], [72.882362, 19.093719], [72.882234, 19.093735], [72.882083, 19.093771],
  [72.881909, 19.093793], [72.88186, 19.093777], [72.881796, 19.093732], [72.881654, 19.09353],
  [72.881512, 19.093373], [72.881398, 19.093288], [72.881205, 19.093184], [72.88104, 19.093103],
  [72.880907, 19.093009], [72.880769, 19.092921], [72.88067, 19.09288], [72.880519, 19.092858],
  [72.880493, 19.092849], [72.880476, 19.092836], [72.880464, 19.092809], [72.880473, 19.092745],
  [72.880303, 19.092724], [72.880221, 19.092724], [72.880183, 19.092729], [72.880079, 19.092783],
  [72.880027, 19.092793], [72.879951, 19.092771],
];

export const FACILITY_META: Record<
  FacilityId,
  {
    name: string;
    shortName: string;
    area: string;
    distanceKm: number;
    detourKm?: number;
    coords: [number, number];
    primaryRoute: [number, number][];
    detourRoute?: [number, number][];
  }
> = {
  A: {
    name: "Hospital A",
    shortName: "A",
    area: "Kurla West · Simulated",
    distanceKm: 1.2,
    coords: [72.864112, 19.084215],
    primaryRoute: [
      [72.869129, 19.082247],
      [72.868715, 19.082441],
      [72.868492, 19.082498],
      [72.867224, 19.082393],
      [72.866807, 19.082389],
      [72.866461, 19.082464],
      [72.866022, 19.082779],
      [72.864932, 19.08382],
      [72.864112, 19.084215],
    ],
  },
  B: {
    name: "Hospital B",
    shortName: "B",
    area: "Kurla North · Simulated",
    distanceKm: 2.4,
    detourKm: 2.8,
    coords: [72.879951, 19.092771],
    primaryRoute: [
      [72.869129, 19.082247],
      [72.877173, 19.078399],
      [72.878723, 19.077793],
      [72.880377, 19.07994],
      [72.880755, 19.084985],
      [72.881196, 19.087053],
      [72.881284, 19.088382],
      [72.882255, 19.090633],
      [72.882808, 19.092878],
      [72.882362, 19.093719],
      [72.881909, 19.093793],
      [72.881398, 19.093288],
      [72.880473, 19.092745],
      [72.879951, 19.092771],
    ],
    // Matches field-home.html useRoute splicing from PICKUP -> route[1] -> detour
    detourRoute: [[72.869129, 19.082247], ...B_DETOUR_COORDS],
  },
  C: {
    name: "Hospital C",
    shortName: "C",
    area: "Kurla East · Simulated",
    distanceKm: 1.8,
    coords: [72.877062, 19.074261],
    primaryRoute: [
      [72.869129, 19.082247],
      [72.877173, 19.078399],
      [72.87887, 19.077737],
      [72.875982, 19.074031],
      [72.876546, 19.073938],
      [72.876761, 19.074261],
      [72.877062, 19.074261],
    ],
  },
};

export const RESOURCE_KEYS: ResourceKey[] = [
  "team",
  "CT",
  "ICU",
  "ventilator",
  "blood",
];

export const RESOURCE_LABELS: Record<ResourceKey, string> = {
  team: "Trauma receiving team",
  CT: "CT imaging",
  ICU: "ICU bed",
  ventilator: "Ventilator",
  blood: "Blood availability",
};

export const EXTRA_RESOURCE_LABELS: Record<string, string> = {
  ICU: "ICU bed",
  ventilator: "Ventilator",
  blood: "Blood availability",
};

export function formatAllNeeds(needs: ResourceKey[], extraNeeds?: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of needs) {
    if (!seen.has(k)) {
      seen.add(k);
      out.push(RESOURCE_LABELS[k] ?? k);
    }
  }
  for (const k of extraNeeds ?? []) {
    if (!seen.has(k)) {
      seen.add(k);
      out.push(EXTRA_RESOURCE_LABELS[k] ?? k);
    }
  }
  return out;
}

export function formatClockIST(minutesFrom1400: number | null | undefined): string {
  if (minutesFrom1400 == null || !Number.isFinite(minutesFrom1400)) return "Unknown";
  const hours = 14 + Math.floor(minutesFrom1400 / 60);
  const mins = ((minutesFrom1400 % 60) + 60) % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function formatEvidenceAge(now: number, at: number): string {
  const age = now - at;
  if (age < 0) return "Invalid time";
  if (age === 0) return "Updated now";
  return `${age} min ago`;
}
