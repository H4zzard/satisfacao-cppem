import { cn } from "@/lib/utils";

interface Props {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string; // cor do valor
  icon?: React.ReactNode;
  large?: boolean;
}

export function KpiCard({ label, value, sub, accent, icon, large }: Props) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        {icon && <span className="text-slate-400">{icon}</span>}
      </div>
      <div
        className={cn(
          "mt-3 font-bold leading-none",
          large ? "text-5xl" : "text-3xl"
        )}
        style={{ color: accent ?? "#0f172a" }}
      >
        {value}
      </div>
      {sub && <p className="mt-2 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}
