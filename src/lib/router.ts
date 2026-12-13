import { useEffect, useState } from "react";

export type Route =
  | { name: "home" }
  | { name: "scenarios" }
  | { name: "play"; id: string }
  | { name: "progress" }
  | { name: "glossary"; termId?: string }
  | { name: "editor" }
  | { name: "course" }
  | { name: "review" }
  | { name: "quiz"; chapterId?: string }
  | { name: "report" }
  | { name: "reportView"; code: string }
  | { name: "trainer" }
  | { name: "notFound" };

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, "").replace(/\/+$/, "") || "/";
  if (path === "/") return { name: "home" };
  if (path === "/scenarios") return { name: "scenarios" };
  if (path === "/progress") return { name: "progress" };
  if (path === "/glossary") return { name: "glossary" };
  if (path === "/editor") return { name: "editor" };
  if (path === "/course") return { name: "course" };
  if (path === "/review") return { name: "review" };
  if (path === "/quiz") return { name: "quiz" };
  const q = /^\/quiz\/([^/]+)$/.exec(path);
  if (q) return { name: "quiz", chapterId: decodeURIComponent(q[1]) };
  if (path === "/report") return { name: "report" };
  const r = /^\/report\/([A-Za-z0-9_-]+)$/.exec(path);
  if (r) return { name: "reportView", code: r[1] };
  if (path === "/trainer") return { name: "trainer" };
  const g = /^\/glossary\/([^/]+)$/.exec(path);
  if (g) return { name: "glossary", termId: decodeURIComponent(g[1]) };
  const m = /^\/scenarios\/([^/]+)$/.exec(path);
  if (m) return { name: "play", id: decodeURIComponent(m[1]) };
  return { name: "notFound" };
}

export const href = {
  home: "#/",
  scenarios: "#/scenarios",
  play: (id: string) => `#/scenarios/${encodeURIComponent(id)}`,
  progress: "#/progress",
  glossary: "#/glossary",
  term: (id: string) => `#/glossary/${encodeURIComponent(id)}`,
  editor: "#/editor",
  course: "#/course",
  review: "#/review",
  quiz: (chapterId?: string) => (chapterId ? `#/quiz/${encodeURIComponent(chapterId)}` : "#/quiz"),
  report: "#/report",
  reportView: (code: string) => `#/report/${code}`,
  trainer: "#/trainer",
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
