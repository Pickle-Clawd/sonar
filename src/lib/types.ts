export type ScanCategory =
  | "tech"
  | "performance"
  | "security"
  | "seo"
  | "accessibility"
  | "dns";

export type Grade = "A" | "B" | "C" | "D" | "F";

export interface Finding {
  label: string;
  value: string;
  status: "good" | "warning" | "bad" | "info";
}

export interface ScanResult {
  category: ScanCategory;
  title: string;
  grade: Grade;
  score: number; // 0-100
  findings: Finding[];
}

export interface ScanResponse {
  url: string;
  results: ScanResult[];
  overallScore: number;
  overallGrade: Grade;
}

export const CATEGORY_META: Record<
  ScanCategory,
  { title: string; ring: number; angle: number; color: string }
> = {
  tech: { title: "Tech Stack", ring: 1, angle: 30, color: "#22d3ee" },
  performance: { title: "Performance", ring: 2, angle: 90, color: "#34d399" },
  security: { title: "Security", ring: 1, angle: 150, color: "#f87171" },
  seo: { title: "SEO", ring: 2, angle: 210, color: "#a78bfa" },
  accessibility: { title: "Accessibility", ring: 3, angle: 270, color: "#fbbf24" },
  dns: { title: "DNS & Infra", ring: 3, angle: 330, color: "#60a5fa" },
};
