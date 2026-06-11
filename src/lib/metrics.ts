// Cálculos de NPS, CSAT e estrelas.
// As views do Supabase já calculam server-side; estas funções servem para
// filtros dinâmicos no dashboard (período/produto/unidade) sobre os dados crus.

import type { QuestionType } from "@/types/database";

export interface ScoredAnswer {
  question_type: QuestionType;
  score: number;
  submitted_at: string;
  business_unit_id: string | null;
  product_id: string | null;
  classification?: "promoter" | "neutral" | "detractor" | null;
}

export function classify(qt: QuestionType, score: number) {
  if (qt === "nps_0_10") {
    if (score >= 9) return "promoter";
    if (score >= 7) return "neutral";
    return "detractor";
  }
  if (qt === "stars_1_5") {
    if (score === 5) return "promoter";
    if (score === 4) return "neutral";
    return "detractor";
  }
  if (qt === "csat_1_5") {
    if (score >= 4) return "promoter";
    if (score === 3) return "neutral";
    return "detractor";
  }
  return null;
}

export interface Metrics {
  total: number;
  promoters: number;
  neutrals: number;
  detractors: number;
  promotersPct: number;
  neutralsPct: number;
  detractorsPct: number;
  nps: number;
  csat: number | null;
  averageStars: number | null;
}

export function computeMetrics(answers: ScoredAnswer[]): Metrics {
  const scored = answers.filter((a) =>
    ["nps_0_10", "stars_1_5", "csat_1_5"].includes(a.question_type)
  );
  const total = scored.length;

  let promoters = 0,
    neutrals = 0,
    detractors = 0;
  for (const a of scored) {
    const c = a.classification ?? classify(a.question_type, a.score);
    if (c === "promoter") promoters++;
    else if (c === "neutral") neutrals++;
    else if (c === "detractor") detractors++;
  }

  const pct = (n: number) => (total ? Math.round((100 * n) / total) : 0);
  const nps = total ? Math.round((100 * promoters) / total - (100 * detractors) / total) : 0;

  const csatAnswers = scored.filter((a) => a.question_type === "csat_1_5");
  const csatSatisfied = csatAnswers.filter((a) => a.score >= 4).length;
  const csat = csatAnswers.length ? Math.round((100 * csatSatisfied) / csatAnswers.length) : null;

  const starAnswers = scored.filter((a) => a.question_type === "stars_1_5");
  const averageStars = starAnswers.length
    ? Math.round((starAnswers.reduce((s, a) => s + a.score, 0) / starAnswers.length) * 100) / 100
    : null;

  return {
    total,
    promoters,
    neutrals,
    detractors,
    promotersPct: pct(promoters),
    neutralsPct: pct(neutrals),
    detractorsPct: pct(detractors),
    nps,
    csat,
    averageStars,
  };
}

// Agrupa por mês p/ gráfico de evolução
export function monthlyTrend(answers: ScoredAnswer[]) {
  const groups = new Map<string, ScoredAnswer[]>();
  for (const a of answers) {
    const d = new Date(a.submitted_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(a);
  }
  return Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, list]) => {
      const m = computeMetrics(list);
      return { month, nps: m.nps, csat: m.csat ?? 0, stars: m.averageStars ?? 0, total: m.total };
    });
}

// Distribuição de notas (para gráfico de barras)
export function scoreDistribution(answers: ScoredAnswer[], qt: QuestionType) {
  const list = answers.filter((a) => a.question_type === qt);
  const map = new Map<number, number>();
  for (const a of list) map.set(a.score, (map.get(a.score) ?? 0) + 1);
  const min = qt === "nps_0_10" ? 0 : 1;
  const max = qt === "nps_0_10" ? 10 : 5;
  const out = [];
  for (let i = min; i <= max; i++) out.push({ score: String(i), qtd: map.get(i) ?? 0 });
  return out;
}
