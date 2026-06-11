"use client";

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

const AXIS = { fontSize: 12, fill: "#64748b" };

export function TrendChart({
  data,
  dataKey,
  color = "#0f172a",
  label,
}: {
  data: { month: string; [k: string]: number | string }[];
  dataKey: string;
  color?: string;
  label: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold text-slate-700">{label}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="month" tick={AXIS} />
          <YAxis tick={AXIS} />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: "1px solid #e2e8f0",
              fontSize: 13,
            }}
          />
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={2.5}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DistributionChart({
  data,
  color = "#0f172a",
  label,
}: {
  data: { score: string; qtd: number }[];
  color?: string;
  label: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold text-slate-700">{label}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="score" tick={AXIS} />
          <YAxis tick={AXIS} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: "#f8fafc" }}
            contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 13 }}
          />
          <Bar dataKey="qtd" radius={[4, 4, 0, 0]}>
            {data.map((d, i) => {
              const n = Number(d.score);
              // verde p/ promotor, amarelo neutro, vermelho detrator (escala 0-10)
              const isNps = data.length === 11;
              let c = color;
              if (isNps) c = n >= 9 ? "#10b981" : n >= 7 ? "#f59e0b" : "#ef4444";
              else c = n === 5 ? "#10b981" : n === 4 ? "#f59e0b" : "#ef4444";
              return <Cell key={i} fill={c} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProductComparisonChart({
  data,
  label,
}: {
  data: { name: string; nps: number }[];
  label: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-sm font-semibold text-slate-700">{label}</h3>
      <ResponsiveContainer width="100%" height={Math.max(180, data.length * 44)}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 5, right: 20, left: 10, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis type="number" domain={[-100, 100]} tick={AXIS} />
          <YAxis type="category" dataKey="name" width={130} tick={AXIS} />
          <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 13 }} />
          <Bar dataKey="nps" radius={[0, 4, 4, 0]}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.nps >= 50 ? "#10b981" : d.nps >= 0 ? "#f59e0b" : "#ef4444"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
