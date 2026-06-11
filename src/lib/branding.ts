// Identidade visual por unidade de negócio.
// Usado tanto na página pública da pesquisa quanto nos painéis.

export type BrandType = "concursos" | "colegio";

export interface Brand {
  type: BrandType;
  name: string;
  slogan: string;
  logoUrl: string;
  // Paleta
  bg: string;
  surface: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string; // cor de ação principal
  primaryText: string; // texto sobre a cor primária
  accent: string; // dourado
  // Tipografia (classes Tailwind)
  fontHeading: string;
  fontBody: string;
}

export const BRANDS: Record<BrandType, Brand> = {
  concursos: {
    type: "concursos",
    name: "CPPEM Concursos",
    slogan: "Seu sonho é o nosso principal objetivo.",
    logoUrl:
      "https://raw.githubusercontent.com/marketing942/fotos-dos-bots/main/LOGO%20CPPEM.png",
    bg: "#0A0A0A",
    surface: "#111111",
    border: "#1E1E1E",
    text: "#F5F5F5",
    textMuted: "#888888",
    primary: "#00E63C",
    primaryText: "#0A0A0A",
    accent: "#C9A84C",
    fontHeading: "font-bebas tracking-wide",
    fontBody: "font-montserrat",
  },
  colegio: {
    type: "colegio",
    name: "Colégio CPPEM",
    slogan: "Aqui, o sucesso do seu filho é inevitável.",
    logoUrl:
      "https://raw.githubusercontent.com/marketing942/fotos-dos-bots/main/LOGO%20COLE%CC%81GIO.png",
    bg: "#0D1B3E",
    surface: "#162247",
    border: "#1E2F5E",
    text: "#F8F5EE",
    textMuted: "#8A9BB8",
    primary: "#C9A227",
    primaryText: "#0D1B3E",
    accent: "#E8C350",
    fontHeading: "font-cinzel tracking-wide",
    fontBody: "font-dmsans",
  },
};

export function getBrand(type?: string | null): Brand {
  return type === "colegio" ? BRANDS.colegio : BRANDS.concursos;
}

// Variáveis CSS inline para aplicar a marca em qualquer container.
export function brandCssVars(brand: Brand): React.CSSProperties {
  return {
    ["--b-bg" as string]: brand.bg,
    ["--b-surface" as string]: brand.surface,
    ["--b-border" as string]: brand.border,
    ["--b-text" as string]: brand.text,
    ["--b-muted" as string]: brand.textMuted,
    ["--b-primary" as string]: brand.primary,
    ["--b-primary-text" as string]: brand.primaryText,
    ["--b-accent" as string]: brand.accent,
  };
}
