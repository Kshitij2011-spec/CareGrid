import { useEffect, useState } from "react";
import { consumeJoinFragment, routeForRole } from "./lib/auth";
import { convexHttp } from "./lib/convexClient";
import { api } from "../convex/_generated/api";
import { WelcomePage } from "./pages/WelcomePage";
import { CommandPage } from "./pages/CommandPage";
import { ReceivePage } from "./pages/ReceivePage";
import { StatusPage } from "./pages/StatusPage";
import type { CareGridSnapshot } from "./types/caregrid";

function normalizePath(pathname: string): string {
  if (pathname.startsWith("/run")) return "/run";
  if (pathname.startsWith("/receive")) return "/receive";
  if (pathname.startsWith("/status")) return "/status";
  if (pathname.startsWith("/crew")) return "/crew";
  return "/";
}

export function App() {
  const [path, setPath] = useState<string>(() => normalizePath(window.location.pathname));
  const [initialJoined] = useState<string | null>(() => consumeJoinFragment());

  function navigate(nextPath: string) {
    if (nextPath === "/crew") {
      window.location.assign(`/design-system/field-home.html${window.location.hash}`);
      return;
    }
    const normalized = normalizePath(nextPath);
    if (window.location.pathname !== normalized) {
      window.history.pushState(null, "", normalized);
    }
    setPath(normalized);
  }

  useEffect(() => {
    if (path === "/crew") {
      window.location.assign(`/design-system/field-home.html${window.location.hash}`);
    }
  }, [path]);

  useEffect(() => {
    const onPopState = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!initialJoined) return;
    convexHttp
      .query(api.demo.snapshot, { secret: initialJoined })
      .then((snap) => {
        const s = snap as CareGridSnapshot | null;
        if (!s) return;
        if (s.role === "Crew") {
          window.location.assign(`/design-system/field-home.html#join=${initialJoined}`);
          return;
        }
        navigate(routeForRole(s.role));
      })
      .catch(() => undefined);
  }, [initialJoined]);

  if (path === "/run") {
    return <CommandPage onNavigate={navigate} />;
  }
  if (path === "/receive") {
    return <ReceivePage onNavigate={navigate} />;
  }
  if (path === "/status") {
    return <StatusPage onNavigate={navigate} />;
  }
  return <WelcomePage onNavigate={navigate} />;
}

export default App;
