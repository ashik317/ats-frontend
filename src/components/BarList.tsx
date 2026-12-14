import type { Choice } from "@/lib/choices";
import { label } from "@/lib/choices";

const COLORS: Record<string, string> = {
  active: "bg-brand-500",
  hired: "bg-emerald-500",
  rejected: "bg-red-400",
  withdrawn: "bg-slate-400",
  open: "bg-emerald-500",
  draft: "bg-slate-400",
  paused: "bg-amber-400",
  closed: "bg-red-400",
};

/** A simple horizontal bar chart for counts by category. */
export function BarList({ data, choices }: { data: Record<string, number>; choices?: Choice[] }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  if (!entries.length || total === 0) return <p className="py-6 text-center text-sm text-slate-400">No data yet.</p>;
  const max = Math.max(...entries.map(([, value]) => value));
  return (
    <ul className="space-y-3">
      {entries.map(([key, value]) => (
        <li key={key}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-slate-700">{choices ? label(choices, key) : key}</span>
            <span className="font-medium tabular-nums text-slate-900">
              {value} <span className="font-normal text-slate-400">({Math.round((value / total) * 100)}%)</span>
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${COLORS[key] ?? "bg-brand-500"}`}
              style={{ width: `${Math.max(2, (value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
