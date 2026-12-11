"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const ZIP = "/orbit-extension.zip";
const REPO = "https://github.com/Chungastico/orbit";

function Mark({ size = 28, ring = "#0B1B3A" }: { size?: number; ring?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <circle cx="15" cy="17" r="10" fill="none" stroke={ring} strokeWidth="5.5" />
      <circle cx="23" cy="8.5" r="4.6" fill="#FF5A36" />
    </svg>
  );
}

const STEPS = [
  { n: "01", t: "Crea tu perfil", d: "Nombre, cargo y tu LinkedIn. Nada más." },
  { n: "02", t: "Entra a la sala", d: "Mismo código o mismo Wi-Fi. Orbit hace el resto." },
  { n: "03", t: "Conecta", d: "Ves quién está, qué busca y abres su LinkedIn en un clic." },
];

const PRIVACY = [
  ["Tú decides", "Visible solo si lo activas. Ocúltate en un toque."],
  ["Sin rastreo", "Sin GPS, sin escanear dispositivos, sin leer LinkedIn."],
  ["Sin IPs guardadas", "La red se identifica con un hash que rota cada día."],
  ["Efímero", "Si te vas, desapareces del radar en 90 segundos."],
];

export function Landing() {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Hero intro
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        tl.from(".hero-word", { yPercent: 110, opacity: 0, duration: 0.9, stagger: 0.06 })
          .from(".hero-sub", { y: 16, opacity: 0, duration: 0.6 }, "-=0.5")
          .from(".hero-cta > *", { y: 12, opacity: 0, duration: 0.5, stagger: 0.08 }, "-=0.35")
          .from(".hero-shot", { y: 60, opacity: 0, rotate: 3, duration: 1.1, ease: "expo.out" }, 0.2)
          .from(".orbit-ring", { scale: 0.6, opacity: 0, duration: 1.2, stagger: 0.12, ease: "expo.out" }, 0.1);

        // Continuous orbits
        gsap.to(".orbit-spin-a", { rotate: 360, duration: 18, repeat: -1, ease: "none", transformOrigin: "50% 50%" });
        gsap.to(".orbit-spin-b", { rotate: -360, duration: 28, repeat: -1, ease: "none", transformOrigin: "50% 50%" });
        gsap.to(".hero-shot", { y: -10, duration: 3, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 1.2 });

        // Parallax on the screenshot while scrolling out of hero
        gsap.to(".hero-shot-wrap", {
          yPercent: -12, ease: "none",
          scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
        });

        // Steps: line draws, cards rise
        gsap.from(".step", {
          y: 50, opacity: 0, duration: 0.8, stagger: 0.15, ease: "power3.out",
          scrollTrigger: { trigger: ".steps", start: "top 75%" },
        });
        gsap.from(".steps-line", {
          scaleX: 0, transformOrigin: "left center", duration: 1.2, ease: "power2.inOut",
          scrollTrigger: { trigger: ".steps", start: "top 75%" },
        });

        // Privacy: inverted panel expands, items fade in
        gsap.from(".privacy-panel", {
          clipPath: "inset(12% 6% 12% 6% round 40px)", duration: 1.1, ease: "power3.out",
          scrollTrigger: { trigger: ".privacy-panel", start: "top 85%" },
        });
        gsap.from(".privacy-item", {
          y: 30, opacity: 0, duration: 0.7, stagger: 0.1, ease: "power3.out",
          scrollTrigger: { trigger: ".privacy-panel", start: "top 65%" },
        });
        gsap.from(".privacy-dot", {
          scale: 0, duration: 0.6, stagger: 0.1, ease: "back.out(3)",
          scrollTrigger: { trigger: ".privacy-panel", start: "top 65%" },
        });

        // CTA
        gsap.from(".cta > *", {
          y: 30, opacity: 0, duration: 0.7, stagger: 0.1, ease: "power3.out",
          scrollTrigger: { trigger: ".cta", start: "top 80%" },
        });
      });
    }, root);
    return () => { ctx.revert(); mm.revert(); };
  }, []);

  const headline = "Las oportunidades están más cerca de lo que imaginas.".split(" ");

  return (
    <div ref={root} className="overflow-x-clip">
      {/* Nav */}
      <header className="fixed inset-x-0 top-0 z-50">
        <nav className="mx-auto mt-4 flex max-w-6xl items-center justify-between rounded-full border border-ink/5 bg-white/70 px-4 py-2.5 backdrop-blur-md sm:px-6">
          <a href="#" className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight"><Mark size={24} />orbit</a>
          <div className="flex items-center gap-1 text-sm">
            <a href="#como" className="hidden rounded-full px-3 py-1.5 text-ink/60 transition hover:text-ink sm:block">Cómo funciona</a>
            <a href="#privacidad" className="hidden rounded-full px-3 py-1.5 text-ink/60 transition hover:text-ink sm:block">Privacidad</a>
            <a href={ZIP} download className="rounded-full bg-ink px-4 py-1.5 font-medium text-white transition hover:bg-ink/85">Descargar</a>
          </div>
        </nav>
      </header>

      {/* 1 · Hero */}
      <section className="hero relative mx-auto grid min-h-screen max-w-6xl items-center gap-12 px-6 pb-16 pt-32 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-1 text-xs text-ink/60">
            <span className="h-1.5 w-1.5 rounded-full bg-coral" /> Extensión para Chrome · Networking en eventos
          </span>
          <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            {headline.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden pb-1 align-bottom">
                <span className={`hero-word inline-block ${w.startsWith("cerca") ? "text-coral" : ""}`}>{w}&nbsp;</span>
              </span>
            ))}
          </h1>
          <p className="hero-sub mt-6 max-w-md text-lg leading-relaxed text-ink/65">
            Descubre a los profesionales que están en tu misma sala y abre su LinkedIn sin pedir datos uno por uno.
          </p>
          <div className="hero-cta mt-8 flex flex-wrap items-center gap-3">
            <a href={ZIP} download className="group inline-flex items-center gap-2 rounded-full bg-coral px-6 py-3 font-medium text-white shadow-[0_10px_30px_-10px_rgba(255,90,54,.6)] transition hover:-translate-y-0.5">
              Descargar extensión
              <span className="transition group-hover:translate-x-0.5">→</span>
            </a>
            <a href="#como" className="rounded-full px-5 py-3 font-medium text-ink/70 transition hover:text-ink">Ver cómo funciona</a>
          </div>
        </div>

        <div className="hero-shot-wrap relative mx-auto flex aspect-square w-full max-w-[520px] items-center justify-center">
          {/* Orbits */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 520 520" aria-hidden>
            <circle className="orbit-ring" cx="260" cy="260" r="250" fill="none" stroke="#0B1B3A" strokeOpacity=".08" />
            <circle className="orbit-ring" cx="260" cy="260" r="190" fill="none" stroke="#0B1B3A" strokeOpacity=".1" strokeDasharray="2 6" />
            <g className="orbit-spin-a"><circle cx="260" cy="10" r="8" fill="#FF5A36" /></g>
            <g className="orbit-spin-b"><circle cx="450" cy="260" r="5" fill="#0B1B3A" /></g>
          </svg>
          <div className="hero-shot relative w-[300px] overflow-hidden rounded-[22px] border border-ink/10 bg-ink shadow-[0_40px_80px_-30px_rgba(11,27,58,.55)] sm:w-[340px]">
            <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-white/20" /><span className="h-2 w-2 rounded-full bg-white/20" /><span className="h-2 w-2 rounded-full bg-white/20" />
            </div>
            <Image src="/img/popup.png" alt="Popup de Orbit mostrando el radar, estadísticas y personas en la sala DEMO42" width={800} height={1120} priority className="h-auto w-full" />
          </div>
          <p className="absolute -bottom-2 text-[11px] text-ink/40">Captura real · perfiles de demostración</p>
        </div>
      </section>

      {/* 2 · Cómo funciona */}
      <section id="como" className="steps mx-auto max-w-6xl px-6 py-28">
        <h2 className="max-w-xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">Tres pasos. Cero tarjetas de presentación.</h2>
        <div className="relative mt-16">
          <div className="steps-line absolute left-0 right-0 top-6 hidden h-px bg-ink/15 md:block" />
          <div className="grid gap-10 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="step relative">
                <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-ink/10 bg-white font-display text-sm font-semibold text-coral shadow-sm">{s.n}</div>
                <h3 className="mt-6 font-display text-2xl font-semibold">{s.t}</h3>
                <p className="mt-2 max-w-xs text-ink/60">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 · Privacidad */}
      <section id="privacidad" className="px-3 sm:px-6">
        <div className="privacy-panel mx-auto max-w-6xl rounded-[32px] bg-ink px-8 py-20 text-white sm:px-14">
          <div className="flex items-center gap-3"><Mark size={30} ring="#FFFFFF" /><span className="text-sm text-white/50">Privacidad por diseño</span></div>
          <h2 className="mt-6 max-w-2xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">Solo te encuentran si tú quieres.</h2>
          <div className="mt-14 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {PRIVACY.map(([t, d]) => (
              <div key={t} className="privacy-item">
                <span className="privacy-dot block h-2.5 w-2.5 rounded-full bg-coral" />
                <h3 className="mt-4 font-display text-lg font-semibold">{t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-white/60">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4 · CTA */}
      <section className="cta mx-auto flex max-w-3xl flex-col items-center px-6 py-32 text-center">
        <Mark size={44} />
        <h2 className="mt-6 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Llévalo a tu próximo evento.</h2>
        <p className="mt-4 text-ink/60">Descarga, descomprime y carga la carpeta en <code className="rounded bg-white px-1.5 py-0.5 text-sm">chrome://extensions</code> con el modo desarrollador activo.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={ZIP} download className="rounded-full bg-coral px-6 py-3 font-medium text-white shadow-[0_10px_30px_-10px_rgba(255,90,54,.6)] transition hover:-translate-y-0.5">Descargar extensión</a>
          <a href={REPO} target="_blank" rel="noopener noreferrer" className="rounded-full border border-ink/15 bg-white px-6 py-3 font-medium transition hover:border-ink/30">Código en GitHub</a>
        </div>
        <footer className="mt-24 text-xs text-ink/40">Orbit · MVP · Hecho con consentimiento, no con rastreo.</footer>
      </section>
    </div>
  );
}
