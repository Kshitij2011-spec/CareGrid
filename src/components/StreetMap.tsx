import { useEffect, useRef, useState } from "react";
import { LngLatBounds, Map as MapLibreMap, Marker, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { AMBULANCE_ORIGIN, FACILITY_META, PICKUP_POINT, formatClockIST } from "../lib/routes";
import type { CandidateRow, FacilityId } from "../types/caregrid";

interface StreetMapProps {
  rows: CandidateRow[];
  selectedId: FacilityId | null;
  activeRequestId: FacilityId | null;
  flood: boolean;
  peak: boolean;
  blocked: boolean;
  unit: string;
  compact?: boolean;
  onSelectHospital?: (id: FacilityId) => void;
}

setWorkerUrl(
  import.meta.env.DEV
    ? "/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs"
    : "/assets/maplibre-gl-worker.mjs",
);

function projectToSvg(coords: [number, number]): [number, number] {
  const minLng = 72.859;
  const maxLng = 72.888;
  const minLat = 19.0685;
  const maxLat = 19.0975;
  const x = ((coords[0] - minLng) / (maxLng - minLng)) * 490 + 35;
  const y = (1 - (coords[1] - minLat) / (maxLat - minLat)) * 168 + 54;
  return [x, y];
}

function toSvgPoints(line: [number, number][]): string {
  return line.map((pt) => projectToSvg(pt).join(",")).join(" ");
}

export function StreetMap({
  rows,
  selectedId,
  activeRequestId,
  flood,
  peak,
  blocked,
  unit,
  compact = false,
  onSelectHospital,
}: StreetMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const [tilesUnavailable, setTilesUnavailable] = useState(false);

  const focusId: FacilityId = activeRequestId ?? selectedId ?? "B";
  const focusRow = rows.find((r) => r.id === focusId);
  const focusMeta = FACILITY_META[focusId];
  const activeRouteCoords =
    focusId === "B" && flood && focusMeta.detourRoute
      ? focusMeta.detourRoute
      : focusMeta.primaryRoute;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let map: MapLibreMap | null = null;
    try {
      map = new MapLibreMap({
        container: el,
        style: "https://tiles.openfreemap.org/styles/positron",
        center: [72.8745, 19.0835],
        zoom: compact ? 12.6 : 12.9,
        dragRotate: false,
        pitchWithRotate: false,
        attributionControl: false,
      });
      mapRef.current = map;

      const bounds = new LngLatBounds();
      bounds.extend(AMBULANCE_ORIGIN);
      bounds.extend(PICKUP_POINT);
      (["A", "B", "C"] as FacilityId[]).forEach((id) => bounds.extend(FACILITY_META[id].coords));
      map.fitBounds(bounds, {
        padding: { top: 58, bottom: 34, left: 52, right: 52 },
        animate: false,
      });

      let loaded = false;
      map.on("error", () => {
        if (!loaded) setTilesUnavailable(true);
      });
      map.once("load", () => {
        loaded = true;
        setTilesUnavailable(false);
        map?.addSource("caregrid-route", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: activeRouteCoords },
          },
        });
        map?.addLayer({
          id: "caregrid-route-line",
          type: "line",
          source: "caregrid-route",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": blocked ? "#D70015" : flood && focusId === "B" ? "#B86E00" : "#007AFF",
            "line-width": 5,
          },
        });
      });

      const ro = new ResizeObserver(() => map?.resize());
      ro.observe(el);

      return () => {
        ro.disconnect();
        markersRef.current.forEach((m) => m.remove());
        markersRef.current = [];
        map?.remove();
        mapRef.current = null;
      };
    } catch {
      setTilesUnavailable(true);
    }
  }, [compact]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const src = map.getSource("caregrid-route") as GeoJSONSource | undefined;
    if (src) {
      src.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: blocked ? [] : activeRouteCoords,
        },
      });
    }
    if (map.getLayer("caregrid-route-line")) {
      map.setPaintProperty(
        "caregrid-route-line",
        "line-color",
        flood && focusId === "B" ? "#B86E00" : "#007AFF",
      );
    }

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const unitEl = document.createElement("div");
    unitEl.className = "cg-map-pin cg-map-pin--unit";
    unitEl.textContent = unit;
    markersRef.current.push(
      new Marker({ element: unitEl, offset: [0, 12] }).setLngLat(AMBULANCE_ORIGIN).addTo(map),
    );

    const pickupEl = document.createElement("div");
    pickupEl.className = "cg-map-pin cg-map-pin--pickup";
    pickupEl.textContent = "Kurla pickup";
    markersRef.current.push(
      new Marker({ element: pickupEl, offset: [12, 12] }).setLngLat(PICKUP_POINT).addTo(map),
    );

    (["A", "B", "C"] as FacilityId[]).forEach((id) => {
      const meta = FACILITY_META[id];
      const row = rows.find((r) => r.id === id);
      const pinEl = document.createElement("button");
      pinEl.type = "button";
      pinEl.className = `cg-map-pin${id === focusId ? " cg-map-pin--selected" : ""}`;
      pinEl.style.cursor = onSelectHospital ? "pointer" : "default";
      pinEl.textContent =
        row?.trip?.minutes != null ? `${id} · ${row.trip.minutes}m` : `${id} · --`;
      if (onSelectHospital) {
        pinEl.onclick = () => onSelectHospital(id);
      }
      const offset: [number, number] =
        id === "A" ? [-12, -10] : id === "C" ? [-8, -12] : [0, 0];
      markersRef.current.push(
        new Marker({ element: pinEl, offset }).setLngLat(meta.coords).addTo(map),
      );
    });
  }, [activeRouteCoords, blocked, flood, focusId, onSelectHospital, rows, unit]);

  const pickupPt = projectToSvg(PICKUP_POINT);
  const unitPt = projectToSvg(AMBULANCE_ORIGIN);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <div className={`map-frame${compact ? " map-frame--compact" : ""}`}>
        <div className="map-overlay-top">
          <span className="map-badge tabular">
            {blocked
              ? "All simulated corridors closed"
              : flood && focusId === "B"
                ? `Detour to Hospital B · ${focusRow?.trip?.minutes ?? "--"} min`
                : `Kurla pickup → ${focusMeta.name} · ${focusRow?.trip?.minutes ?? "--"} min`}
          </span>
          <span className="map-badge">
            {peak ? "Peak traffic preset" : flood ? "Flood preset" : "Simulated route · OSRM Kurla"}
          </span>
        </div>

        <div
          ref={containerRef}
          className="map-canvas"
          style={{ display: tilesUnavailable ? "none" : "block" }}
          aria-label="Simulated Kurla Mumbai street map"
        />

        {tilesUnavailable && (
          <svg
            viewBox="0 0 560 250"
            className="map-canvas"
            role="img"
            aria-label="Schematic street map of Kurla pickup and Hospitals A, B, and C"
            style={{ background: "#eef2f5" }}
          >
            <g stroke="#dce3e8" strokeWidth="1.2" fill="none">
              <path d="M0 55 H560 M0 115 H560 M0 175 H560 M95 0 V250 M220 0 V250 M355 0 V250 M475 0 V250" />
              <path d="M40 230 L260 130 L510 30" strokeWidth="6" stroke="#ffffff" />
              <path d="M260 130 L420 220" strokeWidth="5" stroke="#ffffff" />
              <path d="M260 130 L430 25" strokeWidth="5" stroke="#ffffff" />
            </g>
            {!blocked && (
              <polyline
                points={toSvgPoints(activeRouteCoords)}
                fill="none"
                stroke={flood && focusId === "B" ? "#B86E00" : "#007AFF"}
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            <g transform={`translate(${unitPt[0]}, ${unitPt[1]})`}>
              <rect x="-32" y="-12" width="64" height="24" rx="12" fill="#1D1D1F" />
              <text x="0" y="4" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="600">
                {unit}
              </text>
            </g>
            <g transform={`translate(${pickupPt[0]}, ${pickupPt[1]})`}>
              <rect x="-40" y="-12" width="80" height="24" rx="12" fill="#248A3D" />
              <text x="0" y="4" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="600">
                Kurla pickup
              </text>
            </g>
            {(["A", "B", "C"] as FacilityId[]).map((id) => {
              const pt = projectToSvg(FACILITY_META[id].coords);
              const row = rows.find((r) => r.id === id);
              const active = id === focusId;
              return (
                <g key={id} transform={`translate(${pt[0]}, ${pt[1]})`}>
                  <rect
                    x="-34"
                    y="-12"
                    width="68"
                    height="24"
                    rx="12"
                    fill={active ? "#007AFF" : "#FFFFFF"}
                    stroke={active ? "#005ECB" : "#D1D1D6"}
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill={active ? "#FFFFFF" : "#1D1D1F"}
                    fontSize="11"
                    fontWeight="600"
                  >
                    {id} · {row?.trip?.minutes ?? "--"}m
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Mandatory text route fallback */}
      <div className="map-text-bar">
        <span>
          <strong>Route text:</strong>{" "}
          {blocked
            ? "All road segments blocked · route unknown"
            : `${focusMeta.name} (${focusMeta.distanceKm} km · path ${focusRow?.trip?.path.join(" → ") ?? "none"})`}
        </span>
        <span className="cg-subtle tabular">
          ETA {formatClockIST(focusRow?.eta)} IST · Simulated travel times
        </span>
      </div>
    </div>
  );
}
