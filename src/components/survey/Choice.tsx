"use client";

interface Props {
  options: string[];
  value: string | null;
  onChange: (v: string) => void;
}

export default function Choice({ options, value, onChange }: Props) {
  return (
    <div className="flex flex-col gap-2">
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className="rounded-lg border px-4 py-3 text-left text-sm transition-all"
            style={{
              borderColor: active ? "var(--b-primary)" : "var(--b-border)",
              background: active ? "color-mix(in srgb, var(--b-primary) 14%, transparent)" : "transparent",
              color: "var(--b-text)",
            }}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}
