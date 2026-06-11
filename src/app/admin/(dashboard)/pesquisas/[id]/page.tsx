import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { KpiCard } from "@/components/ui/KpiCard";
import { Badge } from "@/components/ui/Badge";
import CopyLinkButton from "@/components/admin/CopyLinkButton";
import SurveyStatusToggle from "@/components/admin/SurveyStatusToggle";
import { computeMetrics, type ScoredAnswer } from "@/lib/metrics";
import type { Survey, SurveyQuestion } from "@/types/database";

export const dynamic = "force-dynamic";

const QT_LABEL: Record<string, string> = {
  nps_0_10: "NPS 0–10",
  stars_1_5: "Estrelas 1–5",
  csat_1_5: "CSAT 1–5",
  text: "Comentário livre",
  multiple_choice: "Múltipla escolha",
  yes_no: "Sim/Não",
};

export default async function SurveyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: survey } = await supabase
    .from("surveys")
    .select("*")
    .eq("id", id)
    .single<Survey>();
  if (!survey) notFound();

  const [{ data: questions }, { data: scored }, { count }] = await Promise.all([
    supabase
      .from("survey_questions")
      .select("*")
      .eq("survey_id", id)
      .order("order_index"),
    supabase
      .from("v_scored_answers")
      .select("question_type, score, submitted_at, business_unit_id, product_id, classification")
      .eq("survey_id", id),
    supabase
      .from("survey_responses")
      .select("id", { count: "exact", head: true })
      .eq("survey_id", id),
  ]);

  const metrics = computeMetrics((scored ?? []) as ScoredAnswer[]);
  const npsColor = metrics.nps >= 50 ? "#059669" : metrics.nps >= 0 ? "#d97706" : "#dc2626";

  return (
    <div className="p-6 lg:p-8">
      <Link
        href="/admin/pesquisas"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft size={16} /> Voltar
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{survey.name}</h1>
          <div className="mt-2 flex items-center gap-2">
            <Badge color={survey.is_active ? "green" : "slate"}>
              {survey.is_active ? "Ativa" : "Inativa"}
            </Badge>
            {survey.audience && <Badge color="blue">{survey.audience}</Badge>}
          </div>
          {survey.description && (
            <p className="mt-2 max-w-xl text-sm text-slate-500">{survey.description}</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <CopyLinkButton slug={survey.slug} />
          <SurveyStatusToggle id={survey.id} isActive={survey.is_active} />
        </div>
      </div>

      {/* Métricas */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="NPS" value={metrics.total ? metrics.nps : "—"} accent={npsColor} large />
        <KpiCard
          label="CSAT"
          value={metrics.csat != null ? `${metrics.csat}%` : "—"}
          accent="#0ea5e9"
        />
        <KpiCard
          label="Média estrelas"
          value={metrics.averageStars != null ? metrics.averageStars.toFixed(2) : "—"}
          accent="#ca8a04"
        />
        <KpiCard label="Respostas" value={count ?? 0} />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Promotores" value={`${metrics.promoters} (${metrics.promotersPct}%)`} accent="#059669" />
        <KpiCard label="Neutros" value={`${metrics.neutrals} (${metrics.neutralsPct}%)`} accent="#d97706" />
        <KpiCard label="Detratores" value={`${metrics.detractors} (${metrics.detractorsPct}%)`} accent="#dc2626" />
      </div>

      {/* Perguntas */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Perguntas
        </h2>
        <ol className="flex flex-col gap-2">
          {(questions as SurveyQuestion[] | null)?.map((q, i) => (
            <li
              key={q.id}
              className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-4 py-3 text-sm"
            >
              <span className="text-slate-700">
                <span className="font-semibold text-slate-400">{i + 1}.</span> {q.question_text}
                {q.is_required && <span className="text-red-500"> *</span>}
              </span>
              <Badge color="slate">{QT_LABEL[q.question_type]}</Badge>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
