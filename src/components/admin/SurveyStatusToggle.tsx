"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Power, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SurveyStatusToggle({
  id,
  isActive,
}: {
  id: string;
  isActive: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(isActive);

  async function toggle() {
    setLoading(true);
    const supabase = createClient();
    const next = !active;
    const { error } = await supabase
      .from("surveys")
      .update({ is_active: next })
      .eq("id", id);
    if (!error) {
      setActive(next);
      router.refresh();
    }
    setLoading(false);
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
        active
          ? "border border-slate-300 text-slate-700 hover:bg-slate-50"
          : "bg-emerald-600 text-white hover:bg-emerald-700"
      }`}
    >
      {loading ? <Loader2 className="animate-spin" size={16} /> : <Power size={16} />}
      {active ? "Desativar" : "Ativar"}
    </button>
  );
}
