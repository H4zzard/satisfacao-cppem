export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function slugify(text: string) {
  return text
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Palavras que sinalizam comentário de RISCO (cancelamento/insatisfação)
const RISK_WORDS = [
  "cancelar", "cancelamento", "desisti", "desistir", "péssimo", "pessimo",
  "horrível", "horrivel", "ruim", "reembolso", "estorno", "decepcion",
  "insatisf", "demora", "não recomendo", "nao recomendo", "fraco",
  "atraso", "problema", "reclamação", "reclamacao", "lento", "trava",
];

export function isRiskComment(text: string) {
  const t = text.toLowerCase();
  return RISK_WORDS.some((w) => t.includes(w));
}

export function toCSV(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    headers.join(";"),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(";")),
  ];
  return lines.join("\n");
}
