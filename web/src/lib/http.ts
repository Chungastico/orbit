import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message?: string) {
    super(message ?? code);
  }
}

export function corsHeaders(origin: string | null, allowed: string[]): Record<string, string> {
  const h: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin && (origin.startsWith("chrome-extension://") || allowed.includes(origin))) {
    h["Access-Control-Allow-Origin"] = origin;
  }
  return h;
}

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function readJson(req: Request): Promise<unknown> {
  const text = await req.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError(400, "invalid_json", "Body must be valid JSON");
  }
}

export function handle(fn: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    try {
      return await fn(req);
    } catch (e) {
      if (e instanceof ApiError) return json({ error: e.code, message: e.message }, e.status);
      if (e instanceof ZodError) {
        return json(
          { error: "validation_error", message: e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") },
          422,
        );
      }
      console.error("orbit internal error:", e instanceof Error ? e.message : "unknown");
      return json({ error: "internal_error", message: "Internal error" }, 500);
    }
  };
}
