# Reuse decisions | v2
Free-tier plan, not guaranteed unlimited. No accounts provisioned. Check quotas before launch.
| Need | Prefer | Reason and fallback |
|---|---|---|
| App | Vite react-ts template | No SSR or build setup from scratch. |
| State and updates | [Convex](https://docs.convex.dev/quickstart/react), [React hooks](https://docs.convex.dev/api/modules/react), [atomic mutations](https://docs.convex.dev/api/interfaces/server.GenericMutationCtx) | Replaces separate server, ORM, SQL, custom transactions and polling. Tradeoff: vendor-specific functions. If already working on Supabase keep tested RPC + scoped subscriptions instead; never implement both. |
| Cleanup | [Scheduler](https://docs.convex.dev/scheduling/scheduled-functions) | No cron host. Check [every public function](https://docs.convex.dev/understanding/best-practices/) server-side. |
| Demo access | Web Crypto and expiring scoped grants | Skip signup/OTP friction. Not clinical authentication. |
| UI | CSS grid, native buttons, Lucide, existing shadcn or Radix Dialog if needed | Avoid custom focus traps, dashboards, global stores, charts. |
| Clock | Integer scenario minutes + Intl | No date library. |
| Routes | [OSRM GeoJSON](https://project-osrm.org/docs/v26.6.1/http.html) prepared once, Leaflet | No graph solver or runtime API dependency. If unavailable use clearly labeled schematic. |
| Traffic | Provided peak and flood changes | No false live traffic claims or scraping. |
| Testing | Built-in Node tests and Playwright | No Python toolchain. Browser checks still needed. |
| Hosting | [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) + [Convex Free](https://www.convex.dev/pricing) | 1M included function calls with hard caps shared across team. Check other quotas too. No containers. |
| Share/video | Clipboard API, optional qrcode.react, OBS or existing recorder | Don't build QR, recording, SMS or video hosting. Check permissions logged out. |
| Build only | Readiness validity, evidence ordering, handoff, permissions and scoped responses | These are product rules, not a library feature. |

## Route preparation timebox 45 min
Pick fictional endpoints on Mumbai roads. Use /route/v1/driving/lon,lat;lon,lat?overview=full&geometries=geojson on authorized endpoint; add via point for detour. Verify snapped endpoints and geometry actually bypass closure. Save static GeoJSON with date, license and provenance. L.geoJSON + fitBounds, text fallback. Do not present fixture times as real. Respect [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/), visible attribution, no bulk tile caching. If blocked use synthetic schematic, no geographic claims.
