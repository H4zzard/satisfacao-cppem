import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";
import type { Survey, BusinessUnit, Product } from "@/types/database";
import CopyLinkButton from "@/components/admin/CopyLinkButton";

export const dynamic = "force-dynamic";

const TYPE_LABEL: Record<string, string> = {
  nps: "NPS",
  csat: "CSAT",
  stars: "Estrelas",
  mista: "Mista",
};

export default async function SurveysPage() {
  const supabase = await createClient();
  const [{ data: surveys }, { data: units }, { data: products }] = await Promise.all([
    supabase.from("surveys").select("*").order("created_at", { ascending: false }),
    supabase.from("business_units").select("*"),
    supabase.from("products").select("*"),
  ]);

  const unitName = (id: string) =>
    (units as BusinessUnit[] | null)?.find((u) => u.id === id)?.name ?? "—";
  const productName = (id: string | null) =>
    id ? (products as Product[] | null)?.find((p) => p.id === id)?.name ?? "—" : "—";

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pesquisas</h1>
          <p className="text-sm text-slate-500">
            Crie pesquisas, gere links públicos e acompanhe os resultados.
          </p>
        </div>
        <Link
          href="/admin/pesquisas/nova"
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Plus size={18} /> Nova pesquisa
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Pesquisa</th>
              <th className="px-4 py-3">Unidade</th>
              <th className="px-4 py-3">Produto</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Criada em</th>
              <th className="px-4 py-3">Link</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(surveys as Survey[] | null)?.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">
                  <Link href={`/admin/pesquisas/${s.id}`} className="hover:underline">
                    {s.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">{unitName(s.business_unit_id)}</td>
                <td className="px-4 py-3 text-slate-600">{productName(s.product_id)}</td>
                <td className="px-4 py-3">
                  <Badge color="blue">{TYPE_LABEL[s.survey_type]}</Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge color={s.is_active ? "green" : "slate"}>
                    {s.is_active ? "Ativa" : "Inativa"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-slate-500">{formatDate(s.created_at)}</td>
                <td className="px-4 py-3">
                  <CopyLinkButton slug={s.slug} />
                </td>
              </tr>
            ))}
            {(!surveys || surveys.length === 0) && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                  Nenhuma pesquisa criada ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
