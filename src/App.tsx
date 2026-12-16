import { useEffect, useState } from "react";
import { consumeJoinFragment, routeForRole } from "./lib/auth";
import { convexHttp } from "./lib/convexClient";
import { api } from "../convex/_generated/api";
import { WelcomePage } from "./pages/WelcomePage";
import { CommandPage } from "./pages/CommandPage";
import { PlaceholderRolePage } from "./pages/PlaceholderRolePage";
import type { CareGridSnapshot } from "./types/caregrid";

function normalizePath(pathname: string): string {
  if (pathname.startsWith("/run")) return "/run";
  if (pathname.startsWith("/receive")) return "/receive";
  if (pathname.startsWith("/status")) return "/status";
  return "/";
}

export function App() {
  const [path, setPath] = useState<string>(() => normalizePath(window.location.pathname));

  function navigate(nextPath: string) {
    const normalized = normalizePath(nextPath);
    if (window.location.pathname !== normalized) {
      window.history.pushState(null, "", normalized);
    }
    setPath(normalized);
  }

  useEffect(() => {
    const onPopState = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const joined = consumeJoinFragment();
    if (!joined) return;
    convexHttp
      .query(api.demo.snapshot, { secret: joined })
      .then((snap) => {
        const s = snap as CareGridSnapshot | null;
        if (!s) return;
        if (s.role === "Crew") {
          window.location.assign(`/design-system/field-home.html#join=${joined}`);
          return;
        }
        navigate(routeForRole(s.role));
      })
      .catch(() => undefined);
  }, []);

  if (path === "/run") {
    return <CommandPage onNavigate={navigate} />;
  }
  if (path === "/receive") {
    return (
      <PlaceholderRolePage
        expectedRole="Hospital"
        title="CareGrid · Receive (Hospital Dashboard)"
        onNavigate={navigate}
      />
    );
  }
  if (path === "/status") {
    return (
      <PlaceholderRolePage
        expectedRole="Family"
        title="CareGrid · Connect (Family Status)"
        onNavigate={navigate}
      />
    );
  }
  return <WelcomePage onNavigate={navigate} />;
}

export default App;
