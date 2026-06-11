import { createClient } from "@/lib/supabase/server";
import CommentsClient, {
  type CommentItem,
} from "@/components/admin/CommentsClient";
import type { BusinessUnit, Product, Survey } from "@/types/database";

export const dynamic = "force-dynamic";

// Prioridade de classificação quando há mais de uma pergunta com nota na resposta
const TYPE_PRIORITY: Record<string, number> = {
  nps_0_10: 3,
  stars_1_5: 2,
  csat_1_5: 1,
};

export default async function CommentsPage() {
  const supabase = await createClient();

  const [{ data: units }, { data: products }, { data: surveys }] =
    await Promise.all([
      supabase.from("business_units").select("*").order("name"),
      supabase.from("products").select("*").order("name"),
      supabase.from("surveys").select("*").order("created_at", { ascending: false }),
    ]);

  // Comentários (texto) + metadados da resposta
  const { data: commentRows } = await supabase
    .from("survey_answers")
    .select(
      "response_id, text_value, survey_responses!inner(survey_id, submitted_at, business_unit_id, product_id)"
    )
    .not("text_value", "is", null)
    .order("created_at", { ascending: false })
    .limit(500);

  // Notas por resposta para classificar cada comentário
  const { data: scored } = await supabase
    .from("v_scored_answers")
    .select("response_id, question_type, score, classification");

  const scoreByResponse = new Map<
    string,
    { classification: "promoter" | "neutral" | "detractor" | null; score: number | null; prio: number }
  >();
  for (const s of (scored ?? []) as any[]) {
    const prio = TYPE_PRIORITY[s.question_type] ?? 0;
    const cur = scoreByResponse.get(s.response_id);
    if (!cur || prio > cur.prio) {
      scoreByResponse.set(s.response_id, {
        classification: s.classification ?? null,
        score: s.score ?? null,
        prio,
      });
    }
  }

  const comments: CommentItem[] = (commentRows ?? [])
    .map((r: any) => {
      const meta = scoreByResponse.get(r.response_id);
      const text = (r.text_value ?? "").trim();
      if (!text) return null;
      return {
        text,
        submitted_at: r.survey_responses?.submitted_at,
        business_unit_id: r.survey_responses?.business_unit_id ?? null,
        product_id: r.survey_responses?.product_id ?? null,
        survey_id: r.survey_responses?.survey_id ?? null,
        classification: meta?.classification ?? null,
        score: meta?.score ?? null,
      } as CommentItem;
    })
    .filter(Boolean) as CommentItem[];

  return (
    <CommentsClient
      units={(units ?? []) as BusinessUnit[]}
      products={(products ?? []) as Product[]}
      surveys={(surveys ?? []) as Survey[]}
      comments={comments}
    />
  );
}
