import { createClient } from "@/lib/supabase/server";
import DashboardClient, {
  type CommentItem,
} from "@/components/dashboard/DashboardClient";
import type { ScoredAnswer } from "@/lib/metrics";
import type { BusinessUnit, Product } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();

  const [{ data: units }, { data: products }, { data: scoredRaw }] = await Promise.all([
    supabase.from("business_units").select("*").order("name"),
    supabase.from("products").select("*").order("name"),
    supabase
      .from("v_scored_answers")
      .select("question_type, score, submitted_at, business_unit_id, product_id, classification"),
  ]);

  // Comentários (respostas de texto) + metadados da resposta
  const { data: commentRows } = await supabase
    .from("survey_answers")
    .select(
      "text_value, survey_responses!inner(submitted_at, business_unit_id, product_id)"
    )
    .not("text_value", "is", null)
    .order("created_at", { ascending: false })
    .limit(300);

  const comments: CommentItem[] = (commentRows ?? []).map((r: any) => ({
    text: r.text_value as string,
    submitted_at: r.survey_responses?.submitted_at,
    business_unit_id: r.survey_responses?.business_unit_id ?? null,
    product_id: r.survey_responses?.product_id ?? null,
    score: null,
  }));

  return (
    <DashboardClient
      units={(units ?? []) as BusinessUnit[]}
      products={(products ?? []) as Product[]}
      scored={(scoredRaw ?? []) as ScoredAnswer[]}
      comments={comments}
    />
  );
}
