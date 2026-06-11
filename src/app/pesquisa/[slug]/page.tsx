import { notFound } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { getBrand, brandCssVars } from "@/lib/branding";
import type { Survey, SurveyQuestion, BusinessUnit } from "@/types/database";
import SurveyForm from "@/components/survey/SurveyForm";

export const dynamic = "force-dynamic";

export default async function SurveyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: survey } = await supabase
    .from("surveys")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .single<Survey>();

  if (!survey) notFound();

  const [{ data: questions }, { data: bu }] = await Promise.all([
    supabase
      .from("survey_questions")
      .select("*")
      .eq("survey_id", survey.id)
      .order("order_index", { ascending: true }),
    supabase
      .from("business_units")
      .select("*")
      .eq("id", survey.business_unit_id)
      .single<BusinessUnit>(),
  ]);

  const brand = getBrand(bu?.brand_type);

  return (
    <main
      className={`branded min-h-screen ${brand.fontBody}`}
      style={brandCssVars(brand)}
    >
      <div className="mx-auto flex max-w-xl flex-col px-5 py-10 sm:py-16">
        {/* Header com logo da unidade correta */}
        <div className="mb-8 flex flex-col items-center text-center">
          {brand.logoUrl && (
            <Image
              src={brand.logoUrl}
              alt={brand.name}
              width={120}
              height={120}
              className="mb-4 h-20 w-auto object-contain"
              unoptimized
            />
          )}
          <h1 className={`text-3xl ${brand.fontHeading} b-text`}>
            {survey.name}
          </h1>
          {survey.description && (
            <p className="mt-3 text-sm b-muted">{survey.description}</p>
          )}
          <p className="mt-2 text-xs b-accent italic">{brand.slogan}</p>
        </div>

        {/* Card do formulário */}
        <div
          className="b-surface rounded-2xl border p-6 sm:p-8 fade-in-up"
          style={{ borderColor: "var(--b-border)" }}
        >
          {questions && questions.length > 0 ? (
            <SurveyForm survey={survey} questions={questions as SurveyQuestion[]} />
          ) : (
            <p className="b-muted text-center text-sm">
              Esta pesquisa ainda não possui perguntas.
            </p>
          )}
        </div>

        <p className="mt-6 text-center text-xs b-muted">
          Suas respostas são confidenciais e usadas apenas para melhorar sua experiência.
        </p>
      </div>
    </main>
  );
}
