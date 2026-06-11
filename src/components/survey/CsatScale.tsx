"use client";

const FACES = [
  { v: 1, label: "Muito insatisfeito", emoji: "😠" },
  { v: 2, label: "Insatisfeito", emoji: "🙁" },
  { v: 3, label: "Neutro", emoji: "😐" },
  { v: 4, label: "Satisfeito", emoji: "🙂" },
  { v: 5, label: "Muito satisfeito", emoji: "😄" },
];

interface Props {
  value: number | null;
  onChange: (v: number) => void;
}

export default function CsatScale({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {FACES.map((f) => {
        const active = value === f.v;
        return (
          <button
            key={f.v}
            type="button"
            onClick={() => onChange(f.v)}
            className="flex flex-col items-center gap-1 rounded-lg border p-3 transition-all"
            style={{
              borderColor: active ? "var(--b-primary)" : "var(--b-border)",
              background: active ? "color-mix(in srgb, var(--b-primary) 14%, transparent)" : "transparent",
            }}
          >
            <span className="text-2xl">{f.emoji}</span>
            <span className="text-[10px] leading-tight b-muted text-center">{f.label}</span>
          </button>
        );
      })}
    </div>
  );
}
