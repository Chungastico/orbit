import type { Profile } from "./types";

type M = Pick<Profile, "interests" | "industry" | "looking_for" | "company">;

const PAIRS: [string, string][] = [
  ["hiring", "job_seeking"],
  ["investing", "fundraising"],
  ["selling", "buying"],
  ["mentoring", "learning"],
  ["partnerships", "partnerships"],
];

export function computeMatch(a: M, b: M): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];

  const bi = new Set(b.interests);
  const shared = [...new Set(a.interests)].filter((i) => bi.has(i));
  if (shared.length) {
    score += Math.min(45, shared.length * 15);
    reasons.push(
      `${shared.length} ${shared.length === 1 ? "interés" : "intereses"} en común: ${shared.join(", ")}`,
    );
  }
  if (a.industry && b.industry && a.industry.toLowerCase() === b.industry.toLowerCase()) {
    score += 20;
    reasons.push(`Misma industria: ${a.industry}`);
  }
  const pair = PAIRS.find(
    ([x, y]) =>
      (a.looking_for.includes(x) && b.looking_for.includes(y)) ||
      (a.looking_for.includes(y) && b.looking_for.includes(x)),
  );
  if (pair) {
    score += 25;
    reasons.push(`Complementario: ${pair[0]} ↔ ${pair[1]}`);
  }
  if (a.company && b.company && a.company.trim().toLowerCase() === b.company.trim().toLowerCase()) {
    score += 10;
    reasons.push("Misma empresa");
  }
  return { score: Math.max(0, Math.min(100, score)), reasons };
}
