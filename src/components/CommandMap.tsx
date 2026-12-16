import { useEffect, useMemo, useRef, useState } from "react";
import {
  AttributionControl,
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  setWorkerUrl,
  type GeoJSONSource,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Crosshair, Minus, Plus } from "lucide-react";
import {
  AMBULANCE_ORIGIN,
  AREA_AMBULANCES,
  DEMO_PICKUP_ROUTE,
  FACILITY_META,
  PICKUP_POINT,
} from "../lib/routes";
import type { CandidateRow, CommandStateData, FacilityId } from "../types/caregrid";

setWorkerUrl(
  import.meta.env.DEV
    ? "/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs"
    : "/assets/maplibre-gl-worker.mjs",
);

interface CommandMapProps {
  data: CommandStateData;
  requestSelected: boolean;
  selectedAmbulanceUnit: string | null;
  focusedHospital: FacilityId;
  primaryUnitAvailable?: boolean;
  onSelectRequest: () => void;
  onSelectAmbulance: (unit: string) => void;
  onSelectHospital: (id: FacilityId) => void;
}

function measureRouteDistances(route: [number, number][]): number[] {
  if (!route.length) return [0];
  const lngScale = Math.cos((route[0][1] * Math.PI) / 180);
  const dist = [0];
  for (let i = 1; i < route.length; i++) {
    const [x1, y1] = route[i - 1];
    const [x2, y2] = route[i];
    dist.push(dist[i - 1] + Math.hypot((x2 - x1) * lngScale, y2 - y1));
  }
  return dist;
}

function sampleRouteAtProgress(
  route: [number, number][],
  distances: number[],
  progress: number,
): { position: [number, number]; remaining: [number, number][] } {
  if (route.length <= 1) {
    const pt = route[0] ?? PICKUP_POINT;
    return { position: pt, remaining: [pt] };
  }
  const p = Math.max(0, Math.min(1, progress));
  const total = distances[distances.length - 1] || 1;
  const target = p * total;
  let seg = 1;
  while (seg < distances.length - 1 && distances[seg] < target) seg++;
  const segLen = Math.max(1e-9, distances[seg] - distances[seg - 1]);
  const t = Math.max(0, Math.min(1, (target - distances[seg - 1]) / segLen));
  const [x1, y1] = route[seg - 1];
  const [x2, y2] = route[seg];
  const position: [number, number] = [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
  return {
    position,
    remaining: p >= 0.999 ? [route[route.length - 1]] : [position, ...route.slice(seg)],
  };
}

function getAmbulancePose(data: CommandStateData): {
  coords: [number, number];
  statusLabel: string;
} {
  const step = data.operation?.step;
  const activeId = data.request?.id;

  if (
    data.stage === "Arrived" ||
    data.stage === "Handed over" ||
    data.stage === "Receiving issue" ||
    data.stage === "Transfer draft"
  ) {
    if (activeId) {
      return {
        coords: FACILITY_META[activeId].coords,
        statusLabel: `Reached ${FACILITY_META[activeId].name}`,
      };
    }
  }

  if (data.stage === "En route") {
    if (activeId) {
      const meta = FACILITY_META[activeId];
      const line =
        activeId === "B" && data.flood && meta.detourRoute ? meta.detourRoute : meta.primaryRoute;
      return {
        coords: line[0] ?? PICKUP_POINT,
        statusLabel: `En route → ${meta.name}`,
      };
    }
    return {
      coords: DEMO_PICKUP_ROUTE[0],
      statusLabel: "En route · Destination pending",
    };
  }

  if (step === "toPickup") {
    return {
      coords: DEMO_PICKUP_ROUTE[0],
      statusLabel: "Traveling to emergency",
    };
  }

  if (step === "pickup" || step === "assessed" || (!data.operation && data.stage === "Destination selected")) {
    return { coords: PICKUP_POINT, statusLabel: "At emergency pickup" };
  }

  if (step === "assigned" || step === "accepted") {
    return {
      coords: AMBULANCE_ORIGIN,
      statusLabel: step === "accepted" ? "Accepted · Ready to roll" : "Assigned · Staging",
    };
  }

  return { coords: PICKUP_POINT, statusLabel: "At Kurla pickup" };
}

function createCircleGeoJson(center: [number, number], radiusMeters: number) {
  const pts: [number, number][] = [];
  const latFactor = 1 / 111320;
  const lngFactor = 1 / (111320 * Math.cos((center[1] * Math.PI) / 180));
  for (let i = 0; i <= 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    pts.push([
      center[0] + Math.cos(angle) * radiusMeters * lngFactor,
      center[1] + Math.sin(angle) * radiusMeters * latFactor,
    ]);
  }
  return {
    type: "Feature" as const,
    properties: {},
    geometry: { type: "Polygon" as const, coordinates: [pts] },
  };
}

function projectToSvg(coords: [number, number]): [number, number] {
  const minLng = 72.856;
  const maxLng = 72.888;
  const minLat = 19.068;
  const maxLat = 19.098;
  const x = ((coords[0] - minLng) / (maxLng - minLng)) * 560 + 340;
  const y = (1 - (coords[1] - minLat) / (maxLat - minLat)) * 540 + 90;
  return [x, y];
}

export function CommandMap({
  data,
  requestSelected,
  selectedAmbulanceUnit,
  focusedHospital,
  primaryUnitAvailable = true,
  onSelectRequest,
  onSelectAmbulance,
  onSelectHospital,
}: CommandMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const ambMarkerRef = useRef<Marker | null>(null);
  const completedLegRef = useRef<string | null>(null);
  const [tilesUnavailable, setTilesUnavailable] = useState(false);

  const visibleAreaAmbulances = useMemo(
    () =>
      primaryUnitAvailable
        ? AREA_AMBULANCES
        : AREA_AMBULANCES.filter((a) => a.unit !== data.unit),
    [data.unit, primaryUnitAvailable],
  );

  const step = data.operation?.step;
  const isWaitingOrClosed = step === "waiting" || step === "closed";
  const isUnassigned = step === "reported";
  const isHospitalPhase =
    !isWaitingOrClosed &&
    (!data.operation ||
      step === "assessed" ||
      ["Destination selected", "En route", "Arrived", "Receiving issue", "Transfer draft", "Handed over"].includes(
        data.stage,
      ));
  const showHospitalRoute =
    isHospitalPhase && !["Arrived", "Handed over"].includes(data.stage);
  const showPickupLeg =
    !!data.operation && ["assigned", "accepted", "toPickup"].includes(data.operation.step);

  const activeId = data.request?.id ?? data.operation?.provisional ?? focusedHospital;
  const activeMeta = FACILITY_META[activeId];
  const hospitalRouteCoords = useMemo(
    () =>
      activeId === "B" && data.flood && activeMeta.detourRoute
        ? activeMeta.detourRoute
        : activeMeta.primaryRoute,
    [activeId, activeMeta.detourRoute, activeMeta.primaryRoute, data.flood],
  );

  const ambPose = useMemo(() => getAmbulancePose(data), [data]);

  function fitWorkspaceBounds(map: MapLibreMap, animate = false) {
    const bounds = new LngLatBounds();
    bounds.extend(PICKUP_POINT);
    if (isUnassigned && requestSelected) {
      visibleAreaAmbulances.forEach((a) => bounds.extend(a.coords));
    } else if (!isWaitingOrClosed) {
      bounds.extend(AMBULANCE_ORIGIN);
      if (isHospitalPhase) {
        (["A", "B", "C"] as FacilityId[]).forEach((id) => bounds.extend(FACILITY_META[id].coords));
      }
    } else {
      visibleAreaAmbulances.forEach((a) => bounds.extend(a.coords));
    }

    const isDesktopWide = window.innerWidth >= 1024;
    map.fitBounds(bounds, {
      padding: isDesktopWide
        ? { top: 112, bottom: 96, left: 432, right: 88 }
        : { top: 104, bottom: 90, left: 48, right: 48 },
      maxZoom: 14.3,
      animate,
      duration: animate ? 750 : 0,
    });
  }

  useEffect(() => {
    const map = mapRef.current;
    if (map) fitWorkspaceBounds(map, true);
  }, [isHospitalPhase, isUnassigned, requestSelected]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let map: MapLibreMap | null = null;
    try {
      // Exact OpenFreeMap Positron + MapLibre GL setup observed from design-system/field-home.html
      map = new MapLibreMap({
        container: el,
        style: "https://tiles.openfreemap.org/styles/positron",
        center: [72.8746, 19.0798],
        zoom: 13.5,
        dragRotate: false,
        pitchWithRotate: false,
        attributionControl: false,
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new AttributionControl({ compact: false }), "bottom-right");
      mapRef.current = map;
      fitWorkspaceBounds(map);

      let loaded = false;
      map.on("error", () => {
        if (!loaded) setTilesUnavailable(true);
      });

      map.once("load", () => {
        loaded = true;
        setTilesUnavailable(false);

        map?.addSource("emergency-rings", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: [
              createCircleGeoJson(PICKUP_POINT, 380),
              createCircleGeoJson(PICKUP_POINT, 200),
            ],
          },
        });
        map?.addLayer({
          id: "emergency-rings-fill",
          type: "fill",
          source: "emergency-rings",
          paint: { "fill-color": "#D70015", "fill-opacity": 0.05 },
        });
        map?.addLayer({
          id: "emergency-rings-line",
          type: "line",
          source: "emergency-rings",
          paint: {
            "line-color": "#D70015",
            "line-opacity": 0.25,
            "line-width": 1.25,
            "line-dasharray": [3, 3],
          },
        });

        map?.addSource("demo-pickup-route", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: DEMO_PICKUP_ROUTE },
          },
        });
        map?.addLayer({
          id: "demo-pickup-route",
          type: "line",
          source: "demo-pickup-route",
          layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
          paint: {
            "line-color": "#1558a5",
            "line-width": 5,
          },
        });

        map?.addSource("hospital-preview-route", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: [] },
          },
          attribution: '<a href="https://routing.openstreetmap.de/about.html">FOSSGIS / OSRM</a>',
        });
        map?.addLayer({
          id: "hospital-preview-route",
          type: "line",
          source: "hospital-preview-route",
          layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
          paint: {
            "line-color": "#005fc7",
            "line-width": 6,
          },
        });
      });

      const ro = new ResizeObserver(() => map?.resize());
      ro.observe(el);

      return () => {
        ro.disconnect();
        markersRef.current.forEach((m) => m.remove());
        markersRef.current = [];
        ambMarkerRef.current?.remove();
        ambMarkerRef.current = null;
        map?.remove();
        mapRef.current = null;
      };
    } catch {
      setTilesUnavailable(true);
    }
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (map.getLayer("emergency-rings-fill")) {
      const ringVis = isWaitingOrClosed ? "none" : "visible";
      map.setLayoutProperty("emergency-rings-fill", "visibility", ringVis);
      map.setLayoutProperty("emergency-rings-line", "visibility", ringVis);
    }

    if (map.getLayer("demo-pickup-route")) {
      map.setLayoutProperty("demo-pickup-route", "visibility", showPickupLeg ? "visible" : "none");
      map.setPaintProperty(
        "demo-pickup-route",
        "line-opacity",
        step === "toPickup" ? 1 : 0.75,
      );
    }
    const pickupSrc = map.getSource("demo-pickup-route") as GeoJSONSource | undefined;
    if (pickupSrc && step !== "toPickup") {
      pickupSrc.setData({
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: DEMO_PICKUP_ROUTE },
      });
    }

    const src = map.getSource("hospital-preview-route") as GeoJSONSource | undefined;
    if (src && data.stage !== "En route") {
      src.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: showHospitalRoute && !data.blocked ? hospitalRouteCoords : [],
        },
      });
    }
    if (map.getLayer("hospital-preview-route")) {
      map.setLayoutProperty(
        "hospital-preview-route",
        "visibility",
        showHospitalRoute && !data.blocked ? "visible" : "none",
      );
      map.setPaintProperty(
        "hospital-preview-route",
        "line-color",
        data.flood && activeId === "B" ? "#B86E00" : "#005fc7",
      );
    }

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    ambMarkerRef.current?.remove();
    ambMarkerRef.current = null;

    if (!isWaitingOrClosed) {
      // 1. Emergency / Unassigned Request Location Pin (clickable to select request)
      const emergencyBtn = document.createElement("button");
      emergencyBtn.type = "button";
      emergencyBtn.className = `field-pickup-marker${isUnassigned ? " is-unassigned" : ""}`;
      emergencyBtn.style.border = "0";
      emergencyBtn.style.background = "transparent";
      emergencyBtn.style.cursor = "pointer";
      emergencyBtn.setAttribute(
        "aria-label",
        isUnassigned
          ? `Unassigned request ${data.ref} at Kurla pickup`
          : `Emergency ${data.ref} at Kurla pickup`,
      );
      emergencyBtn.innerHTML = `<svg width="30" height="36" viewBox="0 0 28 34" aria-hidden="true"><path d="M14 1a12 12 0 0 0-12 12c0 8 12 20 12 20s12-12 12-20A12 12 0 0 0 14 1Z" fill="currentColor" stroke="white" stroke-width="1.5"/><circle cx="14" cy="13" r="4" fill="white"/></svg><span>${
        isUnassigned ? `Unassigned · ${data.ref}` : `Emergency · ${data.ref}`
      }</span>`;
      emergencyBtn.onclick = () => onSelectRequest();
      markersRef.current.push(
        new Marker({ element: emergencyBtn, anchor: "bottom" }).setLngLat(PICKUP_POINT).addTo(map),
      );
    }

    if (isUnassigned && requestSelected) {
      // 2a. When an unassigned request is clicked, show ONLY currently available ambulances in the area
      visibleAreaAmbulances.forEach((amb) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `field-available-amb-marker${
          selectedAmbulanceUnit === amb.unit ? " is-selected" : ""
        }`;
        btn.setAttribute(
          "aria-label",
          `Available ambulance ${amb.unit} in ${amb.area}, ${amb.etaMinutes} minutes away`,
        );
        btn.innerHTML = `<svg width="28" height="34" viewBox="0 0 28 34" aria-hidden="true"><path d="M14 1a12 12 0 0 0-12 12c0 8 12 20 12 20s12-12 12-20A12 12 0 0 0 14 1Z" fill="currentColor" stroke="white" stroke-width="1.5"/><circle cx="14" cy="13" r="4" fill="white"/></svg><span>${amb.unit} · ${amb.etaMinutes}m</span>`;
        btn.onclick = () => onSelectAmbulance(amb.unit);
        markersRef.current.push(
          new Marker({ element: btn, anchor: "bottom" }).setLngLat(amb.coords).addTo(map),
        );
      });
    } else if (!isWaitingOrClosed && !isUnassigned) {
      // 2b. Once assigned, show the assigned ambulance's blue Field GPS dot + live status
      const isMoving = step === "toPickup" || (data.stage === "En route" && !data.blocked);
      const activeLegKey =
        step === "toPickup"
          ? `pickup:${data.ref}`
          : data.stage === "En route" && data.request?.id
            ? `hosp:${data.ref}:${data.request.id}:${Boolean(data.flood)}`
            : null;
      const reachedAnimatedEnd = Boolean(activeLegKey && completedLegRef.current === activeLegKey);
      const displayCoords: [number, number] = reachedAnimatedEnd
        ? step === "toPickup"
          ? PICKUP_POINT
          : FACILITY_META[data.request!.id].coords
        : ambPose.coords;

      const ambEl = document.createElement("div");
      ambEl.className = `field-unit-marker${isMoving && !reachedAnimatedEnd ? " is-moving" : ""}`;
      const ambLabel = document.createElement("span");
      ambLabel.textContent = `${data.unit} · ${ambPose.statusLabel}`;
      ambEl.append(ambLabel);
      const isAtPickup = displayCoords[0] === PICKUP_POINT[0] && displayCoords[1] === PICKUP_POINT[1];
      const isAtHospital = data.stage === "Arrived" || data.stage === "Handed over";
      const ambOffset: [number, number] = isAtPickup ? [28, 22] : isAtHospital ? [0, 20] : [0, 0];
      const markerInstance = new Marker({ element: ambEl, offset: ambOffset })
        .setLngLat(displayCoords)
        .addTo(map);
      ambMarkerRef.current = markerInstance;
      markersRef.current.push(markerInstance);
    }

    if (isHospitalPhase) {
      if (data.flood && !data.blocked) {
        const bRoute = FACILITY_META.B.primaryRoute;
        const closureCoord: [number, number] = [
          (bRoute[2][0] + bRoute[3][0]) / 2,
          (bRoute[2][1] + bRoute[3][1]) / 2,
        ];
        const closureEl = document.createElement("div");
        closureEl.className = "cmd-closure-marker";
        closureEl.textContent = "×";
        closureEl.title = "Closed low road segment (Flood preset)";
        markersRef.current.push(
          new Marker({ element: closureEl }).setLngLat(closureCoord).addTo(map),
        );
      }

      data.rows.forEach((row: CandidateRow, index: number) => {
        const rank = index + 1;
        const meta = FACILITY_META[row.id];
        const isAlerted = data.request?.id === row.id;
        const isFocused = activeId === row.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `field-hospital-marker${
          isAlerted ? " is-alerted" : isFocused ? " is-focused" : ""
        }`;
        const isConflicted = isAlerted && (data.request?.conflict || ["Limited", "Unable"].includes(data.request?.answer ?? ""));
        const statusColor = isConflicted
          ? "#D70015"
          : row.status === "supported"
            ? "#08634C"
            : row.status === "mismatch"
              ? "#9E2336"
              : row.status === "verify" || row.status === "review"
                ? "#854900"
                : "#4B6173";
        const mins = row.trip?.minutes != null ? `${row.trip.minutes}m` : "--";
        btn.innerHTML = `<span class="field-hospital-number" style="background:${
          isConflicted ? "#D70015" : isAlerted ? "#005fc7" : statusColor
        }">${rank}</span><span class="field-hospital-name">${meta.name} · ${
          isConflicted ? "Not viable" : mins
        }</span>`;
        btn.onclick = () => onSelectHospital(row.id);

        const offset: [number, number] =
          row.id === "A" ? [-16, -16] : row.id === "C" ? [-10, -16] : [0, -16];
        markersRef.current.push(
          new Marker({ element: btn, anchor: "top", offset }).setLngLat(meta.coords).addTo(map),
        );
      });
    }
  }, [
    activeId,
    ambPose,
    data.blocked,
    data.flood,
    data.ref,
    data.request?.id,
    data.rows,
    data.stage,
    data.unit,
    hospitalRouteCoords,
    isHospitalPhase,
    isUnassigned,
    isWaitingOrClosed,
    onSelectAmbulance,
    onSelectHospital,
    onSelectRequest,
    requestSelected,
    selectedAmbulanceUnit,
    showPickupLeg,
    step,
    visibleAreaAmbulances,
  ]);

  // 60fps continuous ambulance tracking & behind-driver blue route erasure
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const isPickupDrive = step === "toPickup";
    const isHospitalDrive = data.stage === "En route" && !!data.request?.id && !data.blocked;
    if (!isPickupDrive && !isHospitalDrive) {
      completedLegRef.current = null;
      return;
    }

    const legKey = isPickupDrive
      ? `pickup:${data.ref}`
      : `hosp:${data.ref}:${data.request!.id}:${Boolean(data.flood)}`;
    const activeRoute = isPickupDrive ? DEMO_PICKUP_ROUTE : hospitalRouteCoords;
    if (completedLegRef.current === legKey) {
      ambMarkerRef.current?.setLngLat(activeRoute[activeRoute.length - 1] ?? PICKUP_POINT);
      return;
    }

    const sourceName = isPickupDrive ? "demo-pickup-route" : "hospital-preview-route";
    const distances = measureRouteDistances(activeRoute);
    const durationMs = 6000;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const { position, remaining } = sampleRouteAtProgress(activeRoute, distances, progress);
      ambMarkerRef.current?.setLngLat(position);

      const source = map.getSource(sourceName) as GeoJSONSource | undefined;
      source?.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: remaining,
        },
      });

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        completedLegRef.current = legKey;
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [data.blocked, data.flood, data.ref, data.request?.id, data.stage, hospitalRouteCoords, step]);

  const emergencySvg = projectToSvg(PICKUP_POINT);
  const ambSvg = projectToSvg(ambPose.coords);

  return (
    <div className="cmd-map-stage">
      <div
        ref={containerRef}
        className="cmd-map-canvas"
        style={{ display: tilesUnavailable ? "none" : "block" }}
        aria-label="OpenFreeMap Positron view of Kurla emergency and ambulances"
      />

      {tilesUnavailable && (
        <svg
          viewBox="0 0 1000 720"
          className="cmd-map-canvas"
          role="img"
          aria-label="Schematic street map of Kurla emergency"
          style={{ background: "#edf1f4" }}
        >
          <g stroke="#dce3e8" strokeWidth="1.5" fill="none">
            <path d="M0 150 H1000 M0 300 H1000 M0 450 H1000 M0 600 H1000 M260 0 V720 M480 0 V720 M700 0 V720 M880 0 V720" />
          </g>
          {!isWaitingOrClosed && (
            <g transform={`translate(${emergencySvg[0]}, ${emergencySvg[1]})`}>
              <circle r="14" fill="#9E2336" />
              <text x="0" y="-20" textAnchor="middle" fill="#1D1D1F" fontSize="12" fontWeight="700">
                {isUnassigned ? `Unassigned · ${data.ref}` : `Emergency · ${data.ref}`}
              </text>
            </g>
          )}
          {isUnassigned &&
            requestSelected &&
            visibleAreaAmbulances.map((a) => {
              const pt = projectToSvg(a.coords);
              return (
                <g key={a.unit} transform={`translate(${pt[0]}, ${pt[1]})`}>
                  <circle r="11" fill="#248A3D" />
                  <text x="0" y="-16" textAnchor="middle" fill="#1D1D1F" fontSize="11" fontWeight="600">
                    {a.unit}
                  </text>
                </g>
              );
            })}
          {!isWaitingOrClosed && !isUnassigned && (
            <g transform={`translate(${ambSvg[0]}, ${ambSvg[1]})`}>
              <circle r="10" fill="#1558a5" />
            </g>
          )}
        </svg>
      )}

      {!tilesUnavailable && (
        <div className="cmd-map-controls" aria-label="Map controls">
          <button
            type="button"
            className="light-map-tool-btn"
            onClick={() => mapRef.current && fitWorkspaceBounds(mapRef.current)}
            aria-label="Recenter map"
            title="Recenter map"
          >
            <Crosshair size={17} strokeWidth={1.75} />
          </button>
          <div className="light-map-zoom-group">
            <button
              type="button"
              className="light-map-tool-btn"
              onClick={() => mapRef.current?.zoomIn()}
              aria-label="Zoom in"
              title="Zoom in"
            >
              <Plus size={17} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className="light-map-tool-btn"
              onClick={() => mapRef.current?.zoomOut()}
              aria-label="Zoom out"
              title="Zoom out"
            >
              <Minus size={17} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
