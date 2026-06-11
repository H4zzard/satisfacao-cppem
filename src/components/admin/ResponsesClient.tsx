"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/utils";
import type { BusinessUnit, Product, Survey } from "@/types/database";

export interface ResponseRow {
  id: string;
  survey_id: string;
  business_unit_id: string | null;
  product_id: string | null;
  respondent_name: string | null;
  respondent_type: string | null;
  submitted_at: string;
  source: string | null;
}

export default function ResponsesClient({
  units,
  products,
  surveys,
  responses,
}: {
  units: BusinessUnit[];
  products: Product[];
  surveys: Survey[];
  responses: ResponseRow[];
}) {
  const [unitId, setUnitId] = useState("");
  const [productId, setProductId] = useState("");
  const [surveyId, setSurveyId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const unitName = (id: string | null) =>
    id ? units.find((u) => u.id === id)?.name ?? "—" : "—";
  const productName = (id: string | null) =>
    id ? products.find((p) => p.id === id)?.name ?? "—" : "—";
  const surveyName = (id: string) =>
    surveys.find((s) => s.id === id)?.name ?? "—";

  const filtered = useMemo(() => {
    return responses.filter((r) => {
      if (unitId && r.business_unit_id !== unitId) return false;
      if (productId && r.product_id !== productId) return false;
      if (surveyId && r.survey_id !== surveyId) return false;
      if (from && r.submitted_at < from) return false;
      if (to && r.submitted_at > to + "T23:59:59") return false;
      return true;
    });
  }, [responses, unitId, productId, surveyId, from, to]);

  const productsForUnit = unitId
    ? products.filter((p) => p.business_unit_id === unitId)
    : products;

  function exportCsv() {
    const params = new URLSearchParams();
    if (surveyId) params.set("survey_id", surveyId);
    if (unitId) params.set("unit_id", unitId);
    if (productId) params.set("product_id", productId);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    window.location.href = `/api/export?${params.toString()}`;
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Respostas</h1>
          <p className="text-sm text-slate-500">
            {filtered.length} resposta(s) com os filtros atuais.
          </p>
        </div>
        <button
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Download size={18} /> Exportar CSV
        </button>
      </div>

      {/* Filtros */}
      <div className="mb-5 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-5">
        <select
          value={unitId}
          onChange={(e) => {
            setUnitId(e.target.value);
            setProductId("");
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Todas as unidades</option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <select
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Todos os produtos</option>
          {productsForUnit.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={surveyId}
          onChange={(e) => setSurveyId(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Todas as pesquisas</option>
          {surveys.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Data</th>
              <th className="px-4 py-3">Pesquisa</th>
              <th className="px-4 py-3">Unidade</th>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Respondente</th>
              <th className="px-4 py-3">Público</th>
              <th className="px-4 py-3">Origem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                  {formatDateTime(r.submitted_at)}
                </td>
                <td className="px-4 py-3 text-slate-800">
                  {surveyName(r.survey_id)}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {unitName(r.business_unit_id)}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {productName(r.product_id)}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {r.respondent_name || (
                    <span className="text-slate-400">Anônimo</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {r.respondent_type || "—"}
                </td>
                <td className="px-4 py-3">
                  <Badge color={r.source === "seed" ? "amber" : "slate"}>
                    {r.source === "seed" ? "Demo" : r.source || "público"}
                  </Badge>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                  Nenhuma resposta encontrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
