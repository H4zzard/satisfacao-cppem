import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { getBrand } from "@/lib/branding";
import { Badge } from "@/components/ui/Badge";
import type { BusinessUnit, Product } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();
  const [{ data: units }, { data: products }, { data: user }] = await Promise.all([
    supabase.from("business_units").select("*").order("name"),
    supabase.from("products").select("*"),
    supabase.auth.getUser(),
  ]);

  const countProducts = (unitId: string) =>
    (products as Product[] | null)?.filter((p) => p.business_unit_id === unitId).length ?? 0;

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Configurações</h1>
        <p className="text-sm text-slate-500">
          Unidades de negócio, identidade visual e conta.
        </p>
      </div>

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
        Unidades de negócio
      </h2>
      <div className="mb-8 grid gap-4 md:grid-cols-2">
        {(units as BusinessUnit[] | null)?.map((u) => {
          const brand = getBrand(u.brand_type);
          return (
            <div
              key={u.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div
                className="flex items-center gap-4 p-5"
                style={{ background: brand.bg }}
              >
                <div className="relative h-14 w-14 shrink-0">
                  <Image
                    src={brand.logoUrl}
                    alt={u.name}
                    fill
                    className="object-contain"
                  />
                </div>
                <div>
                  <p
                    className="text-lg font-bold"
                    style={{ color: brand.text }}
                  >
                    {u.name}
                  </p>
                  <p className="text-xs" style={{ color: brand.textMuted }}>
                    {brand.slogan}
                  </p>
                </div>
              </div>
              <div className="p-5">
                <div className="mb-3 flex flex-wrap gap-2">
                  <Badge color="blue">{countProducts(u.id)} produto(s)</Badge>
                  <Badge color="slate">/{u.slug}</Badge>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Paleta:</span>
                  {[brand.bg, brand.surface, brand.primary, brand.accent].map(
                    (c) => (
                      <span
                        key={c}
                        title={c}
                        className="h-6 w-6 rounded-full border border-slate-200"
                        style={{ background: c }}
                      />
                    )
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">
        Conta
      </h2>
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm text-slate-600">
          Logado como{" "}
          <span className="font-semibold text-slate-900">
            {user.user?.email ?? "—"}
          </span>
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Para adicionar novos administradores, crie usuários em
          Authentication → Users no painel do Supabase.
        </p>
      </div>
    </div>
  );
}
