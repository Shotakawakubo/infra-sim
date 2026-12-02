import { useEffect, useState } from "react";

export type Route =
  | { name: "home" }
  | { name: "scenarios" }
  | { name: "play"; id: string }
  | { name: "progress" }
  | { name: "notFound" };

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, "").replace(/\/+$/, "") || "/";
  if (path === "/") return { name: "home" };
  if (path === "/scenarios") return { name: "scenarios" };
  if (path === "/progress") return { name: "progress" };
  const m = /^\/scenarios\/([^/]+)$/.exec(path);
  if (m) return { name: "play", id: decodeURIComponent(m[1]) };
  return { name: "notFound" };
}

export const href = {
  home: "#/",
  scenarios: "#/scenarios",
  play: (id: string) => `#/scenarios/${encodeURIComponent(id)}`,
  progress: "#/progress",
};

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}
