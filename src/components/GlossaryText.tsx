import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GLOSSARY_BY_ID, GLOSSARY_PATTERNS, splitByTerms } from "../lib/glossaryMatch";
import { href } from "../lib/router";

/**
 * 文章の中の用語に点線の下線を付け、押すと短い説明を出す。
 * 同じ用語に印を付けるのは、その文章の中で最初の1回だけ。
 */
export function GlossaryText({ text, exclude }: { text: string; /** 印を付けない用語の ID（用語集の、その用語自身の説明など） */ exclude?: string }) {
  const segments = useMemo(() => splitByTerms(text, GLOSSARY_PATTERNS), [text]);
  return (
    <>
      {segments.map((s, i) =>
        s.termId && s.termId !== exclude ? <TermButton key={i} label={s.text} termId={s.termId} /> : <Fragment key={i}>{s.text}</Fragment>,
      )}
    </>
  );
}

const POPOVER_WIDTH = 288; // px（w-72）
const MARGIN = 8;

function TermButton({ label, termId }: { label: string; termId: string }) {
  const term = GLOSSARY_BY_ID.get(termId);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const popId = useId();

  // ボタンの真下に出す。画面の右端からはみ出さないよう左右の位置をおさえる。
  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    const r = buttonRef.current.getBoundingClientRect();
    const width = Math.min(POPOVER_WIDTH, window.innerWidth - MARGIN * 2);
    const left = Math.max(MARGIN, Math.min(r.left, window.innerWidth - width - MARGIN));
    setPos({ top: r.bottom + 6, left });
    popRef.current?.focus();
  }, [open]);

  // 外を押す・Esc・スクロール・画面サイズの変更で閉じる
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!popRef.current?.contains(t) && !buttonRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const close = () => setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  if (!term) return <>{label}</>;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        aria-label={`${label}（用語の説明を見る）`}
        className="cursor-help rounded-sm text-inherit underline decoration-sky-600 decoration-dotted decoration-2 underline-offset-4 hover:bg-sky-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-600"
      >
        {label}
      </button>
      {open &&
        createPortal(
          <div
            ref={popRef}
            id={popId}
            role="dialog"
            aria-label={`用語：${term.term}`}
            tabIndex={-1}
            style={{ top: pos.top, left: pos.left, width: `min(${POPOVER_WIDTH}px, calc(100vw - ${MARGIN * 2}px))` }}
            className="fixed z-50 rounded-lg border border-sky-200 bg-white p-3 text-left shadow-lg outline-none"
          >
            <p className="text-xs font-bold tracking-wide text-sky-700">📖 用語</p>
            <p className="mt-0.5 font-bold text-slate-900">
              {term.term}
              {term.reading && <span className="ml-2 text-xs font-normal text-slate-500">{term.reading}</span>}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-800">{term.short}</p>
            <a
              href={href.term(term.id)}
              className="mt-2 inline-block text-sm font-semibold text-blue-700 underline hover:text-blue-900"
            >
              用語集でくわしく見る →
            </a>
          </div>,
          document.body,
        )}
    </>
  );
}
