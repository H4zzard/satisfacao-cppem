"use client";

import { useState } from "react";
import { Copy, Check, ExternalLink } from "lucide-react";

export default function CopyLinkButton({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    const url = `${window.location.origin}/pesquisa/${slug}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={copy}
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
      >
        {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
        {copied ? "Copiado!" : "Copiar"}
      </button>
      <a
        href={`/pesquisa/${slug}`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-slate-400 hover:text-slate-700"
        title="Abrir pesquisa"
      >
        <ExternalLink size={15} />
      </a>
    </div>
  );
}
