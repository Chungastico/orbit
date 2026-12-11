import { NextResponse, type NextRequest } from "next/server";
import { corsHeaders } from "@/lib/http";

export const config = { matcher: "/api/:path*" };

export function middleware(req: NextRequest) {
  const allowed = (process.env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const h = corsHeaders(req.headers.get("origin"), allowed);
  if (req.method === "OPTIONS") return new NextResponse(null, { status: 204, headers: h });
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(h)) res.headers.set(k, v);
  return res;
}
