"use client";

interface Props {
  value: string | null;
  onChange: (v: string) => void;
}

export default function YesNo({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {["Sim", "Não"].map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className="rounded-lg border px-4 py-3 font-semibold transition-all"
            style={{
              borderColor: active ? "var(--b-primary)" : "var(--b-border)",
              background: active ? "var(--b-primary)" : "transparent",
              color: active ? "var(--b-primary-text)" : "var(--b-text)",
            }}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}
