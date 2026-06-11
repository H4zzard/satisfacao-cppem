"use client";

import { Star } from "lucide-react";

interface Props {
  value: number | null;
  onChange: (v: number) => void;
}

export default function StarRating({ value, onChange }: Props) {
  return (
    <div className="flex gap-2">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = (value ?? 0) >= n;
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={`${n} estrelas`}
            className="transition-transform hover:scale-110"
          >
            <Star
              size={40}
              strokeWidth={1.5}
              style={{
                color: "var(--b-accent)",
                fill: active ? "var(--b-accent)" : "transparent",
              }}
            />
          </button>
        );
      })}
    </div>
  );
}
