"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Loader2 } from "lucide-react";
import type { Survey, SurveyQuestion } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import NpsScale from "./NpsScale";
import StarRating from "./StarRating";
import CsatScale from "./CsatScale";
import Choice from "./Choice";
import YesNo from "./YesNo";

interface Props {
  survey: Survey;
  questions: SurveyQuestion[];
}

type AnswerMap = Record<
  string,
  { numeric_value?: number; text_value?: string; choice_value?: string }
>;

export default function SurveyForm({ survey, questions }: Props) {
  const router = useRouter();
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function setNumeric(qid: string, v: number) {
    setAnswers((a) => ({ ...a, [qid]: { numeric_value: v } }));
  }
  function setText(qid: string, v: string) {
    setAnswers((a) => ({ ...a, [qid]: { text_value: v } }));
  }
  function setChoice(qid: string, v: string) {
    setAnswers((a) => ({ ...a, [qid]: { choice_value: v } }));
  }

  function validate(): boolean {
    for (const q of questions) {
      if (!q.is_required) continue;
      const a = answers[q.id];
      const empty =
        !a ||
        (a.numeric_value == null &&
          !a.text_value?.trim() &&
          !a.choice_value);
      if (empty) {
        setError("Por favor, responda as perguntas obrigatórias.");
        return false;
      }
    }
    setError(null);
    return true;
  }

  async function handleSubmit() {
    if (!validate()) return;
    setSubmitting(true);
    const supabase = createClient();

    const { data: resp, error: rErr } = await supabase
      .from("survey_responses")
      .insert({
        survey_id: survey.id,
        business_unit_id: survey.business_unit_id,
        product_id: survey.product_id,
        user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
        source: "public",
      })
      .select("id")
      .single();

    if (rErr || !resp) {
      setError("Não foi possível enviar. Tente novamente.");
      setSubmitting(false);
      return;
    }

    const rows = Object.entries(answers)
      .filter(([, v]) => v.numeric_value != null || v.text_value || v.choice_value)
      .map(([question_id, v]) => ({
        response_id: resp.id,
        question_id,
        numeric_value: v.numeric_value ?? null,
        text_value: v.text_value ?? null,
        choice_value: v.choice_value ?? null,
      }));

    if (rows.length) {
      const { error: aErr } = await supabase.from("survey_answers").insert(rows);
      if (aErr) {
        setError("Erro ao salvar respostas. Tente novamente.");
        setSubmitting(false);
        return;
      }
    }

    router.push(`/pesquisa/${survey.slug}/obrigado`);
  }

  return (
    <div className="flex flex-col gap-8">
      {questions.map((q, i) => {
        const a = answers[q.id] ?? {};
        return (
          <div key={q.id} className="flex flex-col gap-3">
            <label className="text-base font-semibold b-text">
              <span className="b-primary-text">{i + 1}.</span> {q.question_text}
              {q.is_required && <span style={{ color: "#ef4444" }}> *</span>}
            </label>

            {q.question_type === "nps_0_10" && (
              <NpsScale value={a.numeric_value ?? null} onChange={(v) => setNumeric(q.id, v)} />
            )}
            {q.question_type === "stars_1_5" && (
              <StarRating value={a.numeric_value ?? null} onChange={(v) => setNumeric(q.id, v)} />
            )}
            {q.question_type === "csat_1_5" && (
              <CsatScale value={a.numeric_value ?? null} onChange={(v) => setNumeric(q.id, v)} />
            )}
            {q.question_type === "yes_no" && (
              <YesNo value={a.choice_value ?? null} onChange={(v) => setChoice(q.id, v)} />
            )}
            {q.question_type === "multiple_choice" && (
              <Choice
                options={q.options ?? []}
                value={a.choice_value ?? null}
                onChange={(v) => setChoice(q.id, v)}
              />
            )}
            {q.question_type === "text" && (
              <textarea
                rows={4}
                value={a.text_value ?? ""}
                onChange={(e) => setText(q.id, e.target.value)}
                placeholder="Escreva aqui seu comentário..."
                className="w-full rounded-lg border bg-transparent p-4 text-sm outline-none b-text"
                style={{ borderColor: "var(--b-border)", background: "var(--b-bg)" }}
              />
            )}
          </div>
        );
      })}

      {error && (
        <p className="text-sm" style={{ color: "#f87171" }}>
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={submitting}
        className="b-primary-bg flex items-center justify-center gap-2 rounded-lg px-6 py-4 text-base font-bold uppercase tracking-wide transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {submitting ? <Loader2 className="animate-spin" size={20} /> : <Send size={18} />}
        {submitting ? "Enviando..." : "Enviar resposta"}
      </button>
    </div>
  );
}
