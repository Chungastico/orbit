import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function Status() {
  const { mode } = getEnv();
  return (
    <main className="min-h-screen bg-[#0A0A0B] text-[#EDEDEF] px-6 py-24">
      <div className="mx-auto max-w-md rounded-xl border border-[#1F1F23] bg-[#111113] p-6">
        <h1 className="text-xl font-semibold">Orbit status</h1>
        <p className="mt-3 text-sm text-[#8A8F98]">
          API: <span className="text-[#4CC38A]">ok</span>
        </p>
        <p className="text-sm text-[#8A8F98]">
          Mode: <span className="text-[#EDEDEF]">{mode}</span>
        </p>
      </div>
    </main>
  );
}
