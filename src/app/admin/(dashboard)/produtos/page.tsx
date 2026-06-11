import { createClient } from "@/lib/supabase/server";
import ProductsManager from "@/components/admin/ProductsManager";
import type { BusinessUnit, Product } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const supabase = await createClient();
  const [{ data: units }, { data: products }] = await Promise.all([
    supabase.from("business_units").select("*").order("name"),
    supabase.from("products").select("*").order("name"),
  ]);

  return (
    <ProductsManager
      units={(units ?? []) as BusinessUnit[]}
      initialProducts={(products ?? []) as Product[]}
    />
  );
}
