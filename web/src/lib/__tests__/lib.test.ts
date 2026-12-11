import { describe, expect, it } from "vitest";
import { computeMatch } from "../match";
import { computeNetworkId, getClientIp } from "../network";
import { profileSchema, presenceSchema } from "../schemas";

const base = { interests: [], industry: null, looking_for: [], company: "" };
describe("match", () => {
  it("scores", () => {
    const a = { ...base, interests: ["ai", "saas"], industry: "fintech", looking_for: ["investing"], company: "X" };
    const b = { ...base, interests: ["ai", "saas"], industry: "fintech", looking_for: ["fundraising"], company: "x" };
    const m = computeMatch(a, b);
    expect(m.score).toBe(30 + 20 + 25 + 10);
    expect(m.reasons).toHaveLength(4);
  });
  it("clamps and caps interests", () => {
    const i = ["a", "b", "c", "d", "e"];
    expect(computeMatch({ ...base, interests: i }, { ...base, interests: i }).score).toBe(45);
  });
});
describe("network", () => {
  const s = "x".repeat(32);
  it("stable, 22 chars, no ip", () => {
    const id = computeNetworkId(s, "1.2.3.4", "2026-01-01");
    expect(id).toBe(computeNetworkId(s, "1.2.3.4", "2026-01-01"));
    expect(id).toHaveLength(22);
    expect(id).not.toContain("1.2.3.4");
    expect(computeNetworkId(s, "1.2.3.5", "2026-01-01")).not.toBe(id);
    expect(computeNetworkId(s, "1.2.3.4", "2026-01-02")).not.toBe(id);
  });
  it("ip header order", () => {
    const h = (o: Record<string, string>) => ({ get: (k: string) => o[k] ?? null });
    expect(getClientIp(h({ "x-forwarded-for": "9.9.9.9, 1.1.1.1", "x-real-ip": "2.2.2.2" }))).toBe("2.2.2.2");
    expect(getClientIp(h({}))).toBe("local");
  });
});
describe("schemas", () => {
  const ok = { full_name: "A", linkedin_url: "https://www.linkedin.com/in/a-b/" };
  it("accepts/rejects", () => {
    expect(profileSchema.safeParse(ok).success).toBe(true);
    expect(profileSchema.safeParse({ ...ok, linkedin_url: "http://linkedin.com/in/a" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...ok, looking_for: ["x"] }).success).toBe(false);
    expect(profileSchema.safeParse({ ...ok, avatar_url: "http://a.com/x.png" }).success).toBe(false);
    expect(presenceSchema.parse({ room_id: "abc123" }).room_id).toBe("ABC123");
    expect(presenceSchema.safeParse({ room_id: "ab" }).success).toBe(false);
  });
});
