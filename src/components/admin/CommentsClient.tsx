"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ThumbsUp, ThumbsDown, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime, isRiskComment } from "@/lib/utils";
import type { BusinessUnit, Product, Survey } from "@/types/database";

export interface CommentItem {
  text: string;
  submitted_at: string;
  business_unit_id: string | null;
  product_id: string | null;
  survey_id: string | null;
  classification: "promoter" | "neutral" | "detractor" | null;
  score: number | null;
}

type ClassFilter = "all" | "promoter" | "neutral" | "detractor" | "risk";

export default function CommentsClient({
  units,
  products,
  surveys,
  comments,
}: {
  units: BusinessUnit[];
  products: Product[];
  surveys: Survey[];
  comments: CommentItem[];
}) {
  const [unitId, setUnitId] = useState("");
  const [productId, setProductId] = useState("");
  const [surveyId, setSurveyId] = useState("");
  const [klass, setKlass] = useState<ClassFilter>("all");

  const productsForUnit = unitId
    ? products.filter((p) => p.business_unit_id === unitId)
    : products;

  const filtered = useMemo(() => {
    return comments.filter((c) => {
      if (unitId && c.business_unit_id !== unitId) return false;
      if (productId && c.product_id !== productId) return false;
      if (surveyId && c.survey_id !== surveyId) return false;
      if (klass === "risk" && !isRiskComment(c.text)) return false;
      if (
        (klass === "promoter" || klass === "neutral" || klass === "detractor") &&
        c.classification !== klass
      )
        return false;
      return true;
    });
  }, [comments, unitId, productId, surveyId, klass]);

  const riskCount = comments.filter((c) => isRiskComment(c.text)).length;
  const promoters = comments.filter((c) => c.classification === "promoter").length;
  const detractors = comments.filter((c) => c.classification === "detractor").length;

  const surveyName = (id: string | null) =>
    id ? surveys.find((s) => s.id === id)?.name ?? "—" : "—";
  const productName = (id: string | null) =>
    id ? products.find((p) => p.id === id)?.name ?? "—" : "—";

  const filterBtns: { v: ClassFilter; label: string }[] = [
    { v: "all", label: "Todos" },
    { v: "risk", label: `Risco (${riskCount})` },
    { v: "detractor", label: "Detratores" },
    { v: "neutral", label: "Neutros" },
    { v: "promoter", label: "Promotores" },
  ];

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Comentários</h1>
        <p className="text-sm text-slate-500">
          Os comentários livres são o coração da análise de satisfação.
        </p>
      </div>

      {/* Resumo */}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-center gap-2 text-red-700">
            <AlertTriangle size={18} />
            <span className="text-sm font-semibold">Comentários de risco</span>
          </div>
          <p className="mt-1 text-2xl font-bold text-red-700">{riskCount}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center gap-2 text-emerald-700">
            <ThumbsUp size={18} />
            <span className="text-sm font-semibold">De promotores</span>
          </div>
          <p className="mt-1 text-2xl font-bold text-emerald-700">{promoters}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-slate-600">
            <MessageSquare size={18} />
            <span className="text-sm font-semibold">Total de comentários</span>
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-800">{comments.length}</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="mb-5 space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-3">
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
        </div>
        <div className="flex flex-wrap gap-2">
          {filterBtns.map((b) => (
            <button
              key={b.v}
              onClick={() => setKlass(b.v)}
              className={
                "rounded-full px-3 py-1 text-xs font-semibold transition-colors " +
                (klass === b.v
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200")
              }
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {filtered.map((c, i) => {
          const risk = isRiskComment(c.text);
          const border =
            c.classification === "detractor" || risk
              ? "border-red-200 bg-red-50/40"
              : c.classification === "promoter"
              ? "border-emerald-200 bg-emerald-50/40"
              : "border-slate-200 bg-white";
          return (
            <div key={i} className={`rounded-xl border p-4 shadow-sm ${border}`}>
              <p className="text-sm text-slate-800">“{c.text}”</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                {risk && (
                  <Badge color="red">
                    <AlertTriangle size={12} className="mr-1" /> Risco
                  </Badge>
                )}
                {c.classification === "promoter" && (
                  <Badge color="green">
                    <ThumbsUp size={12} className="mr-1" /> Promotor
                  </Badge>
                )}
                {c.classification === "detractor" && (
                  <Badge color="red">
                    <ThumbsDown size={12} className="mr-1" /> Detrator
                  </Badge>
                )}
                {c.classification === "neutral" && <Badge color="amber">Neutro</Badge>}
                {c.score != null && <Badge color="slate">Nota {c.score}</Badge>}
                <span>·</span>
                <span>{surveyName(c.survey_id)}</span>
                <span>·</span>
                <span>{productName(c.product_id)}</span>
                <span>·</span>
                <span>{formatDateTime(c.submitted_at)}</span>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-400">
            Nenhum comentário encontrado com os filtros atuais.
          </div>
        )}
      </div>
    </div>
  );
}
