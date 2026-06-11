"use client";

import { useMemo, useState } from "react";
import {
  TrendingUp,
  Smile,
  Star,
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  AlertTriangle,
} from "lucide-react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Badge } from "@/components/ui/Badge";
import {
  TrendChart,
  DistributionChart,
  ProductComparisonChart,
} from "@/components/dashboard/Charts";
import {
  computeMetrics,
  monthlyTrend,
  scoreDistribution,
  type ScoredAnswer,
} from "@/lib/metrics";
import { isRiskComment, formatDate } from "@/lib/utils";
import type { BusinessUnit, Product } from "@/types/database";

export interface CommentItem {
  text: string;
  submitted_at: string;
  business_unit_id: string | null;
  product_id: string | null;
  score: number | null;
}

interface Props {
  units: BusinessUnit[];
  products: Product[];
  scored: ScoredAnswer[];
  comments: CommentItem[];
}

const PERIODS = [
  { v: "all", label: "Tudo" },
  { v: "30", label: "30 dias" },
  { v: "90", label: "90 dias" },
  { v: "365", label: "12 meses" },
];

export default function DashboardClient({ units, products, scored, comments }: Props) {
  const [unit, setUnit] = useState<string>("all");
  const [product, setProduct] = useState<string>("all");
  const [period, setPeriod] = useState<string>("all");

  const cutoff = useMemo(() => {
    if (period === "all") return null;
    const d = new Date();
    d.setDate(d.getDate() - Number(period));
    return d;
  }, [period]);

  const filtered = useMemo(() => {
    return scored.filter((a) => {
      if (unit !== "all" && a.business_unit_id !== unit) return false;
      if (product !== "all" && a.product_id !== product) return false;
      if (cutoff && new Date(a.submitted_at) < cutoff) return false;
      return true;
    });
  }, [scored, unit, product, cutoff]);

  const metrics = useMemo(() => computeMetrics(filtered), [filtered]);
  const trend = useMemo(() => monthlyTrend(filtered), [filtered]);
  const npsDist = useMemo(() => scoreDistribution(filtered, "nps_0_10"), [filtered]);

  const productRanking = useMemo(() => {
    const map = new Map<string, ScoredAnswer[]>();
    for (const a of filtered) {
      if (!a.product_id) continue;
      if (!map.has(a.product_id)) map.set(a.product_id, []);
      map.get(a.product_id)!.push(a);
    }
    return Array.from(map.entries())
      .map(([pid, list]) => ({
        name: products.find((p) => p.id === pid)?.name ?? "—",
        nps: computeMetrics(list).nps,
        total: list.length,
      }))
      .sort((a, b) => b.nps - a.nps);
  }, [filtered, products]);

  const filteredComments = useMemo(() => {
    return comments
      .filter((c) => {
        if (unit !== "all" && c.business_unit_id !== unit) return false;
        if (product !== "all" && c.product_id !== product) return false;
        if (cutoff && new Date(c.submitted_at) < cutoff) return false;
        return true;
      })
      .sort((a, b) => +new Date(b.submitted_at) - +new Date(a.submitted_at));
  }, [comments, unit, product, cutoff]);

  const riskComments = filteredComments.filter((c) => isRiskComment(c.text));

  const availableProducts =
    unit === "all" ? products : products.filter((p) => p.business_unit_id === unit);

  const npsColor = metrics.nps >= 50 ? "#059669" : metrics.nps >= 0 ? "#d97706" : "#dc2626";

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard de Satisfação</h1>
        <p className="text-sm text-slate-500">
          Visão geral de NPS, CSAT e estrelas das duas unidades.
        </p>
      </div>

      {/* Filtros */}
      <div className="mb-6 flex flex-wrap gap-3">
        <select
          value={unit}
          onChange={(e) => {
            setUnit(e.target.value);
            setProduct("all");
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="all">Todas as unidades</option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>

        <select
          value={product}
          onChange={(e) => setProduct(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
        >
          <option value="all">Todos os produtos</option>
          {availableProducts.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <div className="flex overflow-hidden rounded-lg border border-slate-300">
          {PERIODS.map((p) => (
            <button
              key={p.v}
              onClick={() => setPeriod(p.v)}
              className={`px-3 py-2 text-sm font-medium ${
                period === p.v ? "bg-slate-900 text-white" : "bg-white text-slate-600"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs principais */}
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="NPS Geral"
          value={metrics.total ? metrics.nps : "—"}
          sub={`${metrics.total} respostas avaliadas`}
          accent={npsColor}
          icon={<TrendingUp size={18} />}
          large
        />
        <KpiCard
          label="CSAT Geral"
          value={metrics.csat != null ? `${metrics.csat}%` : "—"}
          sub="Satisfeitos (notas 4 e 5)"
          accent="#0ea5e9"
          icon={<Smile size={18} />}
        />
        <KpiCard
          label="Média de Estrelas"
          value={metrics.averageStars != null ? metrics.averageStars.toFixed(2) : "—"}
          sub="Escala 1 a 5"
          accent="#ca8a04"
          icon={<Star size={18} />}
        />
        <KpiCard
          label="Total de Respostas"
          value={metrics.total}
          sub="No período/filtro atual"
          icon={<MessageSquare size={18} />}
        />
      </div>

      {/* KPIs secundários */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Promotores"
          value={`${metrics.promoters} (${metrics.promotersPct}%)`}
          accent="#059669"
          icon={<ThumbsUp size={18} />}
        />
        <KpiCard
          label="Neutros"
          value={`${metrics.neutrals} (${metrics.neutralsPct}%)`}
          accent="#d97706"
        />
        <KpiCard
          label="Detratores"
          value={`${metrics.detractors} (${metrics.detractorsPct}%)`}
          accent="#dc2626"
          icon={<ThumbsDown size={18} />}
        />
      </div>

      {/* Gráficos */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TrendChart data={trend} dataKey="nps" color="#059669" label="Evolução do NPS" />
        <TrendChart data={trend} dataKey="csat" color="#0ea5e9" label="Evolução do CSAT (%)" />
        <DistributionChart data={npsDist} label="Distribuição das notas NPS (0–10)" />
        {productRanking.length > 0 && (
          <ProductComparisonChart data={productRanking} label="NPS por produto" />
        )}
      </div>

      {/* Rankings */}
      {productRanking.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-sm font-semibold text-slate-700">
              🏆 Melhores produtos (NPS)
            </h3>
            <ul className="flex flex-col gap-2">
              {productRanking.slice(0, 5).map((p) => (
                <li key={p.name} className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">{p.name}</span>
                  <Badge color={p.nps >= 50 ? "green" : p.nps >= 0 ? "amber" : "red"}>
                    {p.nps}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-3 text-sm font-semibold text-slate-700">
              ⚠️ Produtos que precisam de atenção
            </h3>
            <ul className="flex flex-col gap-2">
              {[...productRanking].reverse().slice(0, 5).map((p) => (
                <li key={p.name} className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">{p.name}</span>
                  <Badge color={p.nps >= 50 ? "green" : p.nps >= 0 ? "amber" : "red"}>
                    {p.nps}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Comentários de risco */}
      {riskComments.length > 0 && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-red-700">
            <AlertTriangle size={18} /> Comentários de risco ({riskComments.length})
          </h3>
          <ul className="flex flex-col gap-2">
            {riskComments.slice(0, 5).map((c, i) => (
              <li key={i} className="rounded-lg bg-white p-3 text-sm text-slate-700">
                <p>“{c.text}”</p>
                <span className="mt-1 block text-xs text-slate-400">
                  {formatDate(c.submitted_at)}
                  {c.score != null && ` · nota ${c.score}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Últimos comentários */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-sm font-semibold text-slate-700">Últimos comentários</h3>
        {filteredComments.length === 0 ? (
          <p className="text-sm text-slate-400">Nenhum comentário no filtro atual.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-slate-100">
            {filteredComments.slice(0, 8).map((c, i) => (
              <li key={i} className="py-3 text-sm">
                <p className="text-slate-700">“{c.text}”</p>
                <span className="mt-1 block text-xs text-slate-400">
                  {formatDate(c.submitted_at)}
                  {isRiskComment(c.text) && (
                    <Badge color="red" className="ml-2">
                      risco
                    </Badge>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
