"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2, GripVertical } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { slugify } from "@/lib/utils";
import type { BusinessUnit, Product, QuestionType, SurveyType } from "@/types/database";

interface DraftQuestion {
  question_text: string;
  question_type: QuestionType;
  is_required: boolean;
  options: string;
}

const QUESTION_TYPES: { v: QuestionType; label: string }[] = [
  { v: "nps_0_10", label: "NPS (0 a 10)" },
  { v: "stars_1_5", label: "Estrelas (1 a 5)" },
  { v: "csat_1_5", label: "CSAT (1 a 5)" },
  { v: "text", label: "Comentário livre" },
  { v: "multiple_choice", label: "Múltipla escolha" },
  { v: "yes_no", label: "Sim / Não" },
];

const SURVEY_TYPES: { v: SurveyType; label: string }[] = [
  { v: "nps", label: "NPS" },
  { v: "csat", label: "CSAT" },
  { v: "stars", label: "Estrelas" },
  { v: "mista", label: "Mista" },
];

export default function SurveyBuilder() {
  const router = useRouter();
  const supabase = createClient();

  const [units, setUnits] = useState<BusinessUnit[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [name, setName] = useState("");
  const [unitId, setUnitId] = useState("");
  const [productId, setProductId] = useState("");
  const [surveyType, setSurveyType] = useState<SurveyType>("mista");
  const [audience, setAudience] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [questions, setQuestions] = useState<DraftQuestion[]>([
    {
      question_text: "De 0 a 10, o quanto você indicaria o CPPEM para um amigo?",
      question_type: "nps_0_10",
      is_required: true,
      options: "",
    },
    {
      question_text: "Deixe seu comentário (o que podemos melhorar?)",
      question_type: "text",
      is_required: false,
      options: "",
    },
  ]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [{ data: u }, { data: p }] = await Promise.all([
        supabase.from("business_units").select("*").order("name"),
        supabase.from("products").select("*").eq("is_active", true).order("name"),
      ]);
      setUnits((u ?? []) as BusinessUnit[]);
      setProducts((p ?? []) as Product[]);
      if (u && u.length) setUnitId(u[0].id);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const availableProducts = products.filter((p) => p.business_unit_id === unitId);

  function addQuestion() {
    setQuestions((q) => [
      ...q,
      { question_text: "", question_type: "stars_1_5", is_required: true, options: "" },
    ]);
  }
  function removeQuestion(i: number) {
    setQuestions((q) => q.filter((_, idx) => idx !== i));
  }
  function updateQuestion(i: number, patch: Partial<DraftQuestion>) {
    setQuestions((q) => q.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));
  }

  async function save() {
    setError(null);
    if (!name.trim()) return setError("Dê um nome à pesquisa.");
    if (!unitId) return setError("Selecione a unidade de negócio.");
    if (questions.some((q) => !q.question_text.trim()))
      return setError("Preencha o texto de todas as perguntas.");

    setSaving(true);
    const baseSlug = slugify(name) || "pesquisa";
    const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

    const { data: survey, error: sErr } = await supabase
      .from("surveys")
      .insert({
        business_unit_id: unitId,
        product_id: productId || null,
        name,
        slug,
        description: description || null,
        survey_type: surveyType,
        audience: audience || null,
        is_active: isActive,
      })
      .select("id, slug")
      .single();

    if (sErr || !survey) {
      setError("Erro ao salvar a pesquisa.");
      setSaving(false);
      return;
    }

    const qRows = questions.map((q, i) => {
      const isScale = ["nps_0_10", "stars_1_5", "csat_1_5"].includes(q.question_type);
      return {
        survey_id: survey.id,
        question_text: q.question_text,
        question_type: q.question_type,
        scale_min: isScale ? (q.question_type === "nps_0_10" ? 0 : 1) : null,
        scale_max: isScale ? (q.question_type === "nps_0_10" ? 10 : 5) : null,
        options:
          q.question_type === "multiple_choice"
            ? q.options.split("\n").map((o) => o.trim()).filter(Boolean)
            : null,
        is_required: q.is_required,
        order_index: i + 1,
      };
    });

    const { error: qErr } = await supabase.from("survey_questions").insert(qRows);
    if (qErr) {
      setError("Pesquisa criada, mas houve erro ao salvar perguntas.");
      setSaving(false);
      return;
    }

    router.push(`/admin/pesquisas/${survey.id}`);
    router.refresh();
  }

  const input =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-slate-500";

  return (
    <div className="mx-auto max-w-3xl p-6 lg:p-8">
      <h1 className="mb-1 text-2xl font-bold text-slate-900">Nova pesquisa</h1>
      <p className="mb-6 text-sm text-slate-500">
        Configure a pesquisa e suas perguntas. O link público é gerado automaticamente.
      </p>

      {/* Dados básicos */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Dados da pesquisa
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Nome da pesquisa
            </label>
            <input
              className={input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: NPS Turma Presencial 2026"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Unidade</label>
            <select
              className={input}
              value={unitId}
              onChange={(e) => {
                setUnitId(e.target.value);
                setProductId("");
              }}
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Produto</label>
            <select
              className={input}
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
            >
              <option value="">— Sem produto específico —</option>
              {availableProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Tipo da pesquisa
            </label>
            <select
              className={input}
              value={surveyType}
              onChange={(e) => setSurveyType(e.target.value as SurveyType)}
            >
              {SURVEY_TYPES.map((t) => (
                <option key={t.v} value={t.v}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Público (opcional)
            </label>
            <input
              className={input}
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="Ex: aluno, pai/responsável, mentorado"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Descrição curta
            </label>
            <textarea
              rows={2}
              className={input}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Texto exibido para quem responde a pesquisa."
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Pesquisa ativa (aceita respostas)
          </label>
        </div>
      </div>

      {/* Perguntas */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Perguntas
          </h2>
          <button
            onClick={addQuestion}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus size={14} /> Adicionar pergunta
          </button>
        </div>

        <div className="flex flex-col gap-4">
          {questions.map((q, i) => (
            <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="mb-3 flex items-start gap-2">
                <GripVertical size={16} className="mt-2 text-slate-300" />
                <input
                  className={input}
                  value={q.question_text}
                  onChange={(e) => updateQuestion(i, { question_text: e.target.value })}
                  placeholder={`Texto da pergunta ${i + 1}`}
                />
                <button
                  onClick={() => removeQuestion(i)}
                  className="mt-1.5 text-slate-400 hover:text-red-600"
                  title="Remover"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="ml-6 flex flex-wrap items-center gap-3">
                <select
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                  value={q.question_type}
                  onChange={(e) =>
                    updateQuestion(i, { question_type: e.target.value as QuestionType })
                  }
                >
                  {QUESTION_TYPES.map((t) => (
                    <option key={t.v} value={t.v}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-1.5 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={q.is_required}
                    onChange={(e) => updateQuestion(i, { is_required: e.target.checked })}
                  />
                  Obrigatória
                </label>
              </div>
              {q.question_type === "multiple_choice" && (
                <textarea
                  rows={3}
                  className={`${input} mt-3 ml-6 w-[calc(100%-1.5rem)]`}
                  value={q.options}
                  onChange={(e) => updateQuestion(i, { options: e.target.value })}
                  placeholder="Uma alternativa por linha"
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {saving ? <Loader2 className="animate-spin" size={18} /> : null}
          Salvar pesquisa
        </button>
        <button
          onClick={() => router.back()}
          className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
