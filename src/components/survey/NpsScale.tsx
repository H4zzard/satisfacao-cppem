"use client";

interface Props {
  value: number | null;
  onChange: (v: number) => void;
}

export default function NpsScale({ value, onChange }: Props) {
  return (
    <div>
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-11">
        {Array.from({ length: 11 }, (_, i) => i).map((n) => {
          const active = value === n;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              className="aspect-square rounded-lg border text-base font-semibold transition-all"
              style={{
                borderColor: active ? "var(--b-primary)" : "var(--b-border)",
                background: active ? "var(--b-primary)" : "transparent",
                color: active ? "var(--b-primary-text)" : "var(--b-text)",
              }}
            >
              {n}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-xs b-muted">
        <span>Não indicaria</span>
        <span>Indicaria com certeza</span>
      </div>
    </div>
  );
}
