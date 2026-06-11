import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { toCSV, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

// GET /api/export?survey_id=&unit_id=&product_id=&from=&to=
// Exporta as respostas (uma linha por resposta, com as perguntas em colunas)
export async function GET(req: NextRequest) {
  const supabase = await createClient();

  // Protege: exige usuário autenticado
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const surveyId = sp.get("survey_id");
  const unitId = sp.get("unit_id");
  const productId = sp.get("product_id");
  const from = sp.get("from");
  const to = sp.get("to");

  // 1) Respostas
  let respQuery = supabase
    .from("survey_responses")
    .select("*")
    .order("submitted_at", { ascending: false });

  if (surveyId) respQuery = respQuery.eq("survey_id", surveyId);
  if (unitId) respQuery = respQuery.eq("business_unit_id", unitId);
  if (productId) respQuery = respQuery.eq("product_id", productId);
  if (from) respQuery = respQuery.gte("submitted_at", from);
  if (to) respQuery = respQuery.lte("submitted_at", to);

  const { data: responses, error } = await respQuery;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!responses || responses.length === 0) {
    return new NextResponse("Nenhuma resposta encontrada para os filtros.", {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const responseIds = responses.map((r) => r.id);

  // 2) Respostas individuais (answers) + texto da pergunta
  const { data: answers } = await supabase
    .from("survey_answers")
    .select(
      "response_id, numeric_value, text_value, choice_value, survey_questions(question_text, order_index)"
    )
    .in("response_id", responseIds);

  // Mapa: response_id -> { pergunta: valor }
  const byResponse = new Map<string, Record<string, string>>();
  const questionSet = new Set<string>();

  for (const a of (answers ?? []) as any[]) {
    const q = a.survey_questions?.question_text ?? "Pergunta";
    questionSet.add(q);
    const val =
      a.numeric_value != null
        ? String(a.numeric_value)
        : a.choice_value ?? a.text_value ?? "";
    const bucket = byResponse.get(a.response_id) ?? {};
    bucket[q] = val;
    byResponse.set(a.response_id, bucket);
  }

  const questionCols = Array.from(questionSet);

  // 3) Monta linhas planas
  const rows = responses.map((r) => {
    const base: Record<string, unknown> = {
      id: r.id,
      data: formatDateTime(r.submitted_at),
      nome: r.respondent_name ?? "",
      email: r.respondent_email ?? "",
      telefone: r.respondent_phone ?? "",
      publico: r.respondent_type ?? "",
      origem: r.source ?? "",
    };
    const ans = byResponse.get(r.id) ?? {};
    for (const q of questionCols) base[q] = ans[q] ?? "";
    return base;
  });

  const csv = "\uFEFF" + toCSV(rows); // BOM para Excel abrir acentos corretamente
  const filename = `respostas-cppem-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
