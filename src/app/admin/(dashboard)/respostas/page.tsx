import { createClient } from "@/lib/supabase/server";
import ResponsesClient, {
  type ResponseRow,
} from "@/components/admin/ResponsesClient";
import type { BusinessUnit, Product, Survey } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ResponsesPage() {
  const supabase = await createClient();

  const [{ data: units }, { data: products }, { data: surveys }, { data: responses }] =
    await Promise.all([
      supabase.from("business_units").select("*").order("name"),
      supabase.from("products").select("*").order("name"),
      supabase.from("surveys").select("*").order("created_at", { ascending: false }),
      supabase
        .from("survey_responses")
        .select(
          "id, survey_id, business_unit_id, product_id, respondent_name, respondent_type, submitted_at, source"
        )
        .order("submitted_at", { ascending: false })
        .limit(1000),
    ]);

  return (
    <ResponsesClient
      units={(units ?? []) as BusinessUnit[]}
      products={(products ?? []) as Product[]}
      surveys={(surveys ?? []) as Survey[]}
      responses={(responses ?? []) as ResponseRow[]}
    />
  );
}
