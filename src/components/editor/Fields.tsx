import { useId, type ReactNode } from "react";

/** 「問題をつくる」画面で使う、ラベル付きの入力欄。 */

const inputCls = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-400";

function Label({ htmlFor, label, required }: { htmlFor: string; label: ReactNode; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-bold text-slate-800">
      {label}
      {required ? <span className="ml-1 text-xs font-normal text-red-700">必須</span> : <span className="ml-1 text-xs font-normal text-slate-500">任意</span>}
    </label>
  );
}

function Hint({ id, children }: { id: string; children?: ReactNode }) {
  return children ? (
    <p id={id} className="text-xs leading-relaxed text-slate-500">
      {children}
    </p>
  ) : null;
}

interface Common {
  label: ReactNode;
  hint?: ReactNode;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}

export function TextInput({ label, hint, value, onChange, placeholder, required, list }: Common & { list?: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} label={label} required={required} />
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        list={list}
        aria-describedby={hint ? `${id}-h` : undefined}
        className={inputCls}
      />
      <Hint id={`${id}-h`}>{hint}</Hint>
    </div>
  );
}

export function TextArea({ label, hint, value, onChange, placeholder, required, rows = 3 }: Common & { rows?: number }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} label={label} required={required} />
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        aria-describedby={hint ? `${id}-h` : undefined}
        // 対応するブラウザでは、書いた量に合わせて高さがのびる
        className={`${inputCls} min-h-16 leading-relaxed [field-sizing:content]`}
      />
      <Hint id={`${id}-h`}>{hint}</Hint>
    </div>
  );
}

export function Select<T extends string>({
  label,
  value,
  onChange,
  options,
  hideLabel,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  hideLabel?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "text-sm font-bold text-slate-800"}>
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className={inputCls}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function SmallButton({
  children,
  onClick,
  label,
  disabled,
  tone = "plain",
}: {
  children: ReactNode;
  onClick: () => void;
  label?: string;
  disabled?: boolean;
  tone?: "plain" | "danger";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={`rounded-md px-2 py-1 text-sm ring-1 disabled:cursor-not-allowed disabled:opacity-40 ${
        tone === "danger" ? "text-red-700 ring-red-200 hover:bg-red-50" : "text-slate-700 ring-slate-300 hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}

export function AddButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg border-2 border-dashed border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-slate-400 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>{children}</div>;
}
