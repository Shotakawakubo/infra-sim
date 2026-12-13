import { useMemo, useState } from "react";
import { ErrorBox, Loading, PageTitle } from "../components/Common";
import { ReportView } from "../components/ReportView";
import { loadIndex } from "../lib/loadScenarios";
import { useProgress } from "../lib/ProgressContext";
import { setLearnerName } from "../lib/progressStore";
import {
  buildReport,
  decodeReport,
  encodeReport,
  loadTrainerList,
  saveTrainerList,
  upsertTrainerEntry,
} from "../lib/report";
import { href } from "../lib/router";
import { useAsync } from "../lib/useAsync";

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export const reportUrl = (code: string) => `${window.location.origin}${window.location.pathname}${href.reportView(code)}`;

/** 自分の研修レポート。名前を入れて、印刷したり、教育担当に送るリンクを作ったりする。 */
export function ReportPage() {
  const { store, update } = useProgress();
  const index = useAsync(loadIndex, []);
  const report = useMemo(() => buildReport(store), [store]);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState<"ok" | "failed" | null>(null);

  const makeLink = async () => {
    const url = reportUrl(await encodeReport(report));
    setLink(url);
    try {
      await navigator.clipboard.writeText(url);
      setCopied("ok");
    } catch {
      setCopied("failed");
    }
  };

  if (index.status === "loading") return <Loading />;
  if (index.status === "error") return <ErrorBox message={index.error} />;

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageTitle sub="学習の進み具合とふりかえりメモをまとめたものです。印刷したり、リンクにして教育担当に送ったりできます。">研修レポート</PageTitle>

        <div className="space-y-4 rounded-xl bg-white p-5 ring-1 ring-slate-200">
          <div className="flex flex-col gap-1 sm:max-w-sm">
            <label htmlFor="learner-name" className="text-sm font-bold text-slate-800">
              レポートに載せる名前
            </label>
            <input
              id="learner-name"
              value={store.learnerName ?? ""}
              onChange={(e) => {
                update((s) => setLearnerName(s, e.target.value));
                setLink(null);
                setCopied(null);
              }}
              placeholder="例：山田 花子"
              autoComplete="name"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-base"
            />
            <p className="text-xs text-slate-500">このブラウザの中だけに保存されます。</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={makeLink} className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-700">
              教育担当に送るリンクを作る
            </button>
            <button type="button" onClick={() => window.print()} className="rounded-lg px-4 py-2 font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100">
              印刷する（PDFにも保存できます）
            </button>
          </div>
          {link && (
            <div className="space-y-2 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
              <p className="text-sm font-semibold text-slate-800">
                {copied === "ok" ? "✓ リンクをコピーしました。" : "下のリンクをコピーしてください。"}
                メールやチャットで教育担当に送ってください。
              </p>
              <label htmlFor="report-link" className="sr-only">
                レポートのリンク
              </label>
              <textarea
                id="report-link"
                readOnly
                value={link}
                rows={3}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs break-all"
              />
              <p className="text-xs leading-relaxed text-slate-500">
                リンクの中に、このページの内容（名前・結果・ふりかえりメモ）がそのまま入っています。サーバーには送られず、リンクを受け取った人だけが見られます。リンクを作ったあとに学習を進めたら、もう一度作り直してください。
              </p>
            </div>
          )}
        </div>
      </div>

      <ReportView report={report} index={index.data} />
    </div>
  );
}

/** 共有されたリンクで開いたレポート（読むだけ）。 */
export function ReportViewPage({ code }: { code: string }) {
  const index = useAsync(loadIndex, []);
  const report = useAsync(() => decodeReport(code), [code]);
  const [added, setAdded] = useState(false);

  if (index.status === "loading" || report.status === "loading") return <Loading />;
  if (index.status === "error") return <ErrorBox message={index.error} />;
  if (report.status === "error") return <ErrorBox message={`レポートを開けませんでした。リンクが途中で切れていないか確かめてください。（${report.error}）`} />;

  const add = () => {
    const list = upsertTrainerEntry(loadTrainerList(storage()), {
      code,
      name: report.data.name,
      createdAt: report.data.createdAt,
      addedAt: new Date().toISOString(),
    });
    setAdded(saveTrainerList(storage(), list));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 print:hidden">
        <p className="text-sm text-sky-950">
          共有された研修レポートです。内容はリンクの中にだけあり、どこにも保存されていません。
        </p>
        <div className="flex flex-wrap gap-2">
          {added ? (
            <a href={href.trainer} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white">
              ✓ 一覧に追加しました（一覧を見る）
            </a>
          ) : (
            <button type="button" onClick={add} className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white hover:bg-slate-700">
              教育担当の一覧に追加
            </button>
          )}
          <button type="button" onClick={() => window.print()} className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100">
            印刷する
          </button>
        </div>
      </div>
      <ReportView report={report.data} index={index.data} />
    </div>
  );
}
