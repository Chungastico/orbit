import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#0A0A0B] text-[#EDEDEF] px-6 py-24">
      <div className="mx-auto max-w-2xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#1F1F23] bg-[#111113] px-3 py-1 text-xs text-[#8A8F98]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#4CC38A]" /> Networking radar
        </div>
        <h1 className="mt-6 text-5xl font-semibold tracking-tight">Orbit</h1>
        <p className="mt-4 text-lg text-[#8A8F98]">
          See who is around you professionally, in the same room or on the same network, and connect on LinkedIn.
          Opt-in, ephemeral, no location tracking.
        </p>
        <section className="mt-12 rounded-xl border border-[#1F1F23] bg-[#111113] p-6">
          <h2 className="font-medium">Install the extension</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-[#8A8F98]">
            <li>Build it: <code className="text-[#EDEDEF]">cd extension &amp;&amp; npm run build</code></li>
            <li>Open <code className="text-[#EDEDEF]">chrome://extensions</code>, enable Developer mode</li>
            <li>Load unpacked and pick <code className="text-[#EDEDEF]">extension/dist</code></li>
            <li>Fill in your profile in the options page, then open the popup</li>
          </ol>
        </section>
        <section className="mt-6 rounded-xl border border-[#1F1F23] bg-[#111113] p-6">
          <h2 className="font-medium">Privacy principles</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#8A8F98]">
            <li>No GPS or precise location; discovery by room code or a daily-rotating hashed network id.</li>
            <li>Raw IP addresses are never stored, logged or returned.</li>
            <li>Presence expires automatically; you can hide, pause or leave at any time.</li>
            <li>Delete your profile and history whenever you want.</li>
          </ul>
        </section>
        <Link href="/status" className="mt-8 inline-block text-sm text-[#5E6AD2] hover:underline">
          Service status
        </Link>
      </div>
    </main>
  );
}
