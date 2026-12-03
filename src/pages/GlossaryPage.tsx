import { useEffect, useMemo, useState } from "react";
import { GlossaryText } from "../components/GlossaryText";
import { PageTitle } from "../components/Common";
import { GLOSSARY, type GlossaryTerm } from "../data/glossary";
import { loadGlossaryLinks, loadIndex } from "../lib/loadScenarios";
import { href } from "../lib/router";
import { useAsync } from "../lib/useAsync";
import { DOMAIN_LABELS, DOMAINS, type ScenarioIndexEntry } from "../types/scenario";

const anchorId = (termId: string) => `term-${termId}`;

function matches(t: GlossaryTerm, q: string): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return [t.term, t.reading ?? "", ...(t.aliases ?? []), t.short, t.body].some((x) => x.toLowerCase().includes(s));
}

export function GlossaryPage({ termId }: { termId?: string }) {
  const [query, setQuery] = useState("");
  const related = useAsync(
    () => Promise.all([loadGlossaryLinks(), loadIndex()]).then(([links, index]) => ({ links, index })),
    [],
  );

  // 用語を指定して開かれたら、その用語まで移動して目立たせる
  useEffect(() => {
    if (!termId) return;
    setQuery("");
    const el = document.getElementById(anchorId(termId));
    if (el) {
      el.scrollIntoView({ block: "start" });
      el.focus({ preventScroll: true });
    }
  }, [termId]);

  const groups = useMemo(
    () =>
      DOMAINS.map((d) => ({ domain: d, terms: GLOSSARY.filter((t) => t.domain === d && matches(t, query)) })).filter(
        (g) => g.terms.length > 0,
      ),
    [query],
  );
  const hitCount = groups.reduce((n, g) => n + g.terms.length, 0);

  return (
    <div>
      <PageTitle sub="シナリオに出てくる用語を、領域ごとにまとめています。解説の中の点線の用語を押しても、短い説明を見られます。">
        用語集
      </PageTitle>

      <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          用語をさがす
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="例：DNS、VLAN、多要素認証"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-base"
          />
        </label>
        {!query && (
          <nav aria-label="領域へ移動" className="mt-3 flex flex-wrap gap-1.5">
            {groups.map((g) => (
              <button
                key={g.domain}
                type="button"
                onClick={() => document.getElementById(`glossary-${g.domain}`)?.scrollIntoView({ block: "start" })}
                className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700 ring-1 ring-slate-200 hover:bg-slate-200"
              >
                {DOMAIN_LABELS[g.domain]}（{g.terms.length}）
              </button>
            ))}
          </nav>
        )}
        <p className="sr-only" aria-live="polite">
          {query ? `${hitCount} 語が見つかりました` : ""}
        </p>
      </div>

      {groups.length === 0 && <p className="py-8 text-center text-slate-500">「{query}」に当てはまる用語はありません。</p>}

      <div className="space-y-8">
        {groups.map((g) => (
          <section key={g.domain} id={`glossary-${g.domain}`} aria-labelledby={`glossary-h-${g.domain}`} className="scroll-mt-4">
            <h2 id={`glossary-h-${g.domain}`} className="mb-3 text-lg font-bold text-slate-900">
              {DOMAIN_LABELS[g.domain]}
            </h2>
            <ul className="space-y-3">
              {g.terms.map((t) => (
                <li key={t.id}>
                  <TermCard
                    term={t}
                    highlighted={t.id === termId}
                    scenarios={related.status === "ok" ? pickScenarios(t.id, related.data) : undefined}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function pickScenarios(
  termId: string,
  data: { links: Record<string, string[]>; index: ScenarioIndexEntry[] },
): ScenarioIndexEntry[] {
  const ids = new Set(data.links[termId] ?? []);
  return data.index.filter((e) => ids.has(e.id));
}

function TermCard({
  term,
  highlighted,
  scenarios,
}: {
  term: GlossaryTerm;
  highlighted: boolean;
  scenarios?: ScenarioIndexEntry[];
}) {
  return (
    <article
      id={anchorId(term.id)}
      tabIndex={-1}
      aria-labelledby={`${anchorId(term.id)}-h`}
      className={`scroll-mt-4 rounded-xl border bg-white p-4 shadow-sm outline-none [overflow-wrap:anywhere] ${
        highlighted ? "border-sky-500 ring-2 ring-sky-300" : "border-slate-200"
      }`}
    >
      <h3 id={`${anchorId(term.id)}-h`} className="font-bold text-slate-900">
        {term.term}
        {term.reading && <span className="ml-2 text-sm font-normal text-slate-500">{term.reading}</span>}
      </h3>
      {term.aliases && term.aliases.length > 0 && (
        <p className="mt-0.5 text-xs text-slate-500">ほかの書き方：{term.aliases.join("、")}</p>
      )}
      <p className="mt-2 font-medium text-slate-900">{term.short}</p>
      <p className="mt-1 leading-relaxed text-slate-700">
        <GlossaryText text={term.body} exclude={term.id} />
      </p>
      {scenarios && scenarios.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-bold text-slate-500">この用語が出てくるシナリオ（{scenarios.length}本）</p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {scenarios.map((s) => (
              <li key={s.id}>
                <a
                  href={href.play(s.id)}
                  className="inline-block rounded-md bg-slate-50 px-2 py-1 text-sm text-blue-800 ring-1 ring-slate-200 hover:bg-blue-50 hover:ring-blue-300"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
