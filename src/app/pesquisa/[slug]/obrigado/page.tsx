import Image from "next/image";
import { CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getBrand, brandCssVars } from "@/lib/branding";
import type { Survey, BusinessUnit } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ObrigadoPage({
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
    .single<Survey>();

  let bu: BusinessUnit | null = null;
  if (survey) {
    const { data } = await supabase
      .from("business_units")
      .select("*")
      .eq("id", survey.business_unit_id)
      .single<BusinessUnit>();
    bu = data;
  }

  const brand = getBrand(bu?.brand_type);

  return (
    <main
      className={`branded flex min-h-screen items-center justify-center px-5 ${brand.fontBody}`}
      style={brandCssVars(brand)}
    >
      <div className="flex max-w-md flex-col items-center text-center fade-in-up">
        {brand.logoUrl && (
          <Image
            src={brand.logoUrl}
            alt={brand.name}
            width={120}
            height={120}
            className="mb-6 h-16 w-auto object-contain"
            unoptimized
          />
        )}
        <CheckCircle2 size={64} style={{ color: "var(--b-primary)" }} />
        <h1 className={`mt-6 text-4xl ${brand.fontHeading} b-text`}>Obrigado!</h1>
        <p className="mt-4 text-base b-text">
          Sua resposta foi enviada com sucesso. Sua opinião ajuda o {brand.name} a
          melhorar todos os dias.
        </p>
        <p className="mt-4 text-sm b-accent italic">{brand.slogan}</p>
      </div>
    </main>
  );
}
