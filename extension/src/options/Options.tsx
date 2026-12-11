import { useEffect, useMemo, useState } from "react";
import { Logo } from "../components/Logo";
import { Linkedin as LinkedinIcon } from "../components/LinkedinIcon";
import { CheckCircle2, AlertCircle, Check, X, ChevronDown, Puzzle, Pin, Users, Shield, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { DEFAULT_API_BASE, getApiBase, setKey } from "@/lib/storage";
import type { Availability, Profile } from "@/lib/types";
import { cn, sendBg } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";

const LOOKING: [string, string][] = [
  ["hiring", "Contratando"], ["job_seeking", "Buscando empleo"], ["investing", "Invirtiendo"], ["fundraising", "Levantando capital"],
  ["partnerships", "Alianzas"], ["mentoring", "Mentorear"], ["learning", "Aprender"], ["selling", "Vender"], ["buying", "Comprar"],
];
const AVAIL: [Availability, string, string][] = [
  ["open", "Disponible", "bg-success"], ["busy", "Ocupado", "bg-warning"], ["away", "Ausente", "bg-muted"],
];
const INTEREST_SUGGESTIONS = ["ai", "saas", "fintech", "data", "producto", "diseño", "startups", "marketing", "ventas", "web3"];
const INDUSTRIES = ["Tecnología", "Fintech", "Salud", "Educación", "Retail", "Consultoría", "Marketing", "Logística", "Energía", "Gobierno"];
const EMPTY: Profile = { full_name: "", company: "", job_title: "", linkedin_url: "", avatar_url: null, interests: [], industry: null, looking_for: [], availability: "open" };

/** Accepts a full profile URL, a URL without https, or just the username. */
function parseLinkedin(raw: string): { slug: string | null; hint?: string } {
  const v = raw.trim();
  if (!v) return { slug: null };
  const m = v.match(/linkedin\.com\/in\/([A-Za-z0-9_\-%]+)/i);
  if (m) return { slug: m[1] };
  if (/linkedin\.com/i.test(v)) {
    return { slug: null, hint: "Esa no es la URL de tu perfil. En LinkedIn ve a «Yo → Ver perfil» y copia la dirección (contiene /in/)." };
  }
  if (/^[A-Za-z0-9_\-%]{3,100}$/.test(v)) return { slug: v };
  return { slug: null, hint: "Escribe tu usuario (ej. maria-lopez) o pega la URL de tu perfil." };
}
const toUrl = (slug: string) => `https://www.linkedin.com/in/${slug}/`;
const slugFromUrl = (url: string) => parseLinkedin(url).slug ?? url;

function Section({ n, title, desc, children }: { n: number; title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-surface/60 p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-[11px] font-semibold text-[#FF8F73]">{n}</span>
        <div>
          <h2 className="font-display text-sm font-semibold">{title}</h2>
          {desc && <p className="mt-0.5 text-xs text-muted">{desc}</p>}
        </div>
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

function Field({ label, error, hint, optional, children }: { label: string; error?: string; hint?: React.ReactNode; optional?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium">{label}{optional && <span className="ml-1 font-normal text-muted">· opcional</span>}</span>
      {children}
      {error ? <span className="flex items-start gap-1 text-[11px] leading-4 text-danger"><AlertCircle size={12} className="mt-[1px] shrink-0" />{error}</span>
        : hint ? <span className="text-[11px] leading-4 text-muted">{hint}</span> : null}
    </div>
  );
}

const inputCls = "h-9 text-[13px] focus-visible:border-white/30 focus-visible:ring-2 focus-visible:ring-accent/25";

export function Options() {
  const [p, setP] = useState<Profile>(EMPTY);
  const [li, setLi] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [base, setBase] = useState(DEFAULT_API_BASE);
  const [conn, setConn] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    (async () => {
      setBase(await getApiBase());
      try {
        const { profile } = await api.getProfile();
        if (profile) {
          setP({ ...EMPTY, ...profile });
          setLi(slugFromUrl(profile.linkedin_url));
          setTags(profile.interests);
        }
        setHasProfile(!!profile);
        await setKey("hasProfile", !!profile);
      } catch {
        setMsg({ ok: false, text: "No pudimos conectar con el servidor. Revisa «Avanzado» al final de la página." });
      }
      setLoaded(true);
    })();
  }, []);

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => { setJustSaved(false); setP((x) => ({ ...x, [k]: v })); };
  const liParsed = useMemo(() => parseLinkedin(li), [li]);

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!p.full_name.trim()) e.full_name = "Escribe tu nombre para que te reconozcan.";
    if (!liParsed.slug) e.linkedin = liParsed.hint ?? "Necesitamos tu perfil de LinkedIn para que puedan conectar contigo.";
    if (p.avatar_url && !/^https:\/\/\S+$/.test(p.avatar_url.trim())) e.avatar_url = "Debe ser un enlace que empiece con https://";
    return e;
  }, [p.full_name, p.avatar_url, liParsed]);
  const show = (k: string) => (submitted || touched[k]) ? errors[k] : undefined;
  const touch = (k: string) => setTouched((t) => ({ ...t, [k]: true }));

  const addTag = (raw: string) => {
    const parts = raw.split(",").map((s) => s.trim().toLowerCase()).filter((s) => s && s.length <= 30);
    if (!parts.length) return;
    setJustSaved(false);
    setTags((t) => [...new Set([...t, ...parts])].slice(0, 10));
    setTagDraft("");
  };

  const required = [!!p.full_name.trim(), !!liParsed.slug];
  const optional = [!!p.company.trim(), !!p.job_title.trim(), tags.length > 0, p.looking_for.length > 0];
  const progress = Math.round(((required.filter(Boolean).length * 2 + optional.filter(Boolean).length) / (required.length * 2 + optional.length)) * 100);

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) {
      document.querySelector("[data-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSaving(true); setMsg(null);
    try {
      const pending = tagDraft.trim() ? [...new Set([...tags, ...tagDraft.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)])].slice(0, 10) : tags;
      const body: Profile = {
        ...p, full_name: p.full_name.trim(), company: p.company.trim(), job_title: p.job_title.trim(),
        linkedin_url: toUrl(liParsed.slug!), avatar_url: p.avatar_url?.trim() || null, industry: p.industry?.trim() || null, interests: pending,
      };
      const r = await api.saveProfile(body);
      setP({ ...EMPTY, ...r.profile }); setTags(r.profile.interests); setTagDraft(""); setLi(slugFromUrl(r.profile.linkedin_url));
      const first = !hasProfile;
      setHasProfile(true); setJustSaved(true);
      await setKey("hasProfile", true);
      setMsg({ ok: true, text: first ? "¡Listo! Ya puedes aparecer en el radar." : "Cambios guardados." });
      void sendBg({ type: "refresh" });
      if (first) window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      setMsg({ ok: false, text: err?.message || "No pudimos guardar el perfil. Inténtalo de nuevo." });
    }
    setSaving(false);
  };

  const test = async () => {
    setConn(null);
    try {
      await setKey("apiBase", base.trim().replace(/\/+$/, ""));
      const h = await api.health();
      setConn({ ok: true, text: `Conectado · modo ${h.mode}` });
    } catch { setConn({ ok: false, text: "No se pudo conectar. Revisa la URL." }); }
  };

  const del = async () => {
    if (!confirmDel) { setConfirmDel(true); return; }
    try {
      await api.deleteProfile();
      await chrome.storage.local.remove(["auth", "lastDiscover", "seenIds", "hasProfile", "status"]);
      await sendBg({ type: "leave" });
      setP(EMPTY); setTags([]); setLi(""); setHasProfile(false); setJustSaved(false);
      setMsg({ ok: true, text: "Tu perfil y tus datos fueron eliminados." });
    } catch { setMsg({ ok: false, text: "No pudimos eliminar tus datos." }); }
    setConfirmDel(false);
  };

  const availMeta = AVAIL.find((a) => a[0] === p.availability)!;

  return (
    <div className="min-h-screen pb-28">
      <header className="sticky top-0 z-10 border-b border-border bg-bg/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <Logo size={22} />
          <span className="flex items-center gap-1.5 text-[11px] text-muted"><Shield size={12} /> Solo compartes lo que escribes aquí</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 pt-8">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-semibold tracking-tight">{hasProfile ? "Tu perfil" : "Crea tu perfil profesional"}</h1>
          <p className="mt-1 text-sm text-muted">Las personas en tu misma sala o red verán esta tarjeta y podrán abrir tu LinkedIn. Toma menos de un minuto.</p>
        </div>

        {msg && (
          <div className={cn("mb-5 flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm", msg.ok ? "border-success/30 bg-success/10 text-success" : "border-danger/30 bg-danger/10 text-danger")} role="status">
            {msg.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}{msg.text}
          </div>
        )}

        {justSaved && (
          <Card className="mb-6 border-accent/30 bg-accent/5 p-5">
            <h2 className="font-display text-sm font-semibold">Siguiente paso: abre el radar</h2>
            <ol className="mt-3 grid gap-3 text-xs text-muted sm:grid-cols-3">
              <li className="flex gap-2"><Puzzle size={16} className="shrink-0 text-[#FF8F73]" /><span>Haz clic en el icono de <b className="text-text">extensiones</b> en la barra de Chrome.</span></li>
              <li className="flex gap-2"><Pin size={16} className="shrink-0 text-[#FF8F73]" /><span><b className="text-text">Fija Orbit</b> con el pin para tenerlo siempre a mano.</span></li>
              <li className="flex gap-2"><Users size={16} className="shrink-0 text-[#FF8F73]" /><span>Ábrelo y entra al <b className="text-text">mismo código de sala</b> que los demás (ej. DEMO42).</span></li>
            </ol>
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <form id="profile-form" onSubmit={save} className="flex flex-col gap-5" noValidate>
            <Section n={1} title="Quién eres" desc="Lo mínimo para que te encuentren.">
              <div data-invalid={!!show("full_name")}>
                <Field label="Nombre completo" error={show("full_name")}>
                  <Input className={inputCls} value={p.full_name} maxLength={80} placeholder="María López" autoFocus={loaded && !hasProfile}
                    onBlur={() => touch("full_name")} onChange={(e) => set("full_name", e.target.value)} aria-invalid={!!show("full_name")} />
                </Field>
              </div>
              <div data-invalid={!!show("linkedin")}>
                <Field label="Perfil de LinkedIn" error={show("linkedin")}
                  hint={liParsed.slug ? <span className="flex items-center gap-1 text-success"><Check size={12} /> {toUrl(liParsed.slug).replace("https://www.", "")}</span>
                    : "Pega la URL de tu perfil o escribe solo tu usuario."}>
                  <div className={cn("flex h-9 items-center overflow-hidden rounded-md border bg-surface transition-colors focus-within:ring-2 focus-within:ring-accent/25",
                    show("linkedin") ? "border-danger/60" : liParsed.slug ? "border-success/40" : "border-white/10 focus-within:border-white/30")}>
                    <span className="flex h-full items-center gap-1.5 border-r border-white/10 bg-surface2 px-2.5 text-xs text-muted">
                      <LinkedinIcon size={13} /> linkedin.com/in/
                    </span>
                    <input className="h-full flex-1 bg-transparent px-2.5 text-[13px] text-text placeholder:text-muted/60 focus:outline-none"
                      value={li} placeholder="tu-usuario" spellCheck={false} aria-invalid={!!show("linkedin")}
                      onBlur={() => { touch("linkedin"); if (liParsed.slug) setLi(liParsed.slug); }}
                      onPaste={(e) => { const t = e.clipboardData.getData("text"); const s = parseLinkedin(t).slug; if (s) { e.preventDefault(); setLi(s); touch("linkedin"); } }}
                      onChange={(e) => { setJustSaved(false); setLi(e.target.value); }} />
                  </div>
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Cargo" optional><Input className={inputCls} value={p.job_title} maxLength={80} placeholder="Frontend Engineer" onChange={(e) => set("job_title", e.target.value)} /></Field>
                <Field label="Empresa" optional><Input className={inputCls} value={p.company} maxLength={80} placeholder="Acme Inc." onChange={(e) => set("company", e.target.value)} /></Field>
              </div>
            </Section>

            <Section n={2} title="Qué te interesa" desc="Lo usamos para calcular tu compatibilidad con otras personas.">
              <Field label="Intereses" optional hint={`${tags.length}/10 · Enter o coma para añadir`}>
                <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-white/10 bg-surface px-2 py-1.5 focus-within:border-white/30 focus-within:ring-2 focus-within:ring-accent/25">
                  {tags.map((t) => (
                    <span key={t} className="flex items-center gap-1 rounded-full bg-surface2 py-0.5 pl-2 pr-1 text-xs">
                      {t}
                      <button type="button" aria-label={`Quitar ${t}`} className="rounded-full p-0.5 text-muted hover:bg-white/10 hover:text-text"
                        onClick={() => { setJustSaved(false); setTags(tags.filter((x) => x !== t)); }}><X size={11} /></button>
                    </span>
                  ))}
                  <input className="min-w-[120px] flex-1 bg-transparent text-[13px] placeholder:text-muted/60 focus:outline-none" value={tagDraft}
                    placeholder={tags.length ? "" : "ai, producto, fintech…"} disabled={tags.length >= 10}
                    onChange={(e) => { const v = e.target.value; if (v.endsWith(",")) addTag(v); else setTagDraft(v); }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { e.preventDefault(); addTag(tagDraft); }
                      if (e.key === "Backspace" && !tagDraft && tags.length) setTags(tags.slice(0, -1));
                    }}
                    onBlur={() => addTag(tagDraft)} />
                </div>
                <div className="flex flex-wrap gap-1">
                  {INTEREST_SUGGESTIONS.filter((s) => !tags.includes(s)).slice(0, 7).map((s) => (
                    <button type="button" key={s} onClick={() => addTag(s)} disabled={tags.length >= 10}
                      className="rounded-full border border-dashed border-white/15 px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-white/30 hover:text-text">+ {s}</button>
                  ))}
                </div>
              </Field>
              <Field label="Industria" optional>
                <Input className={inputCls} list="industries" value={p.industry ?? ""} maxLength={40} placeholder="Tecnología" onChange={(e) => set("industry", e.target.value)} />
                <datalist id="industries">{INDUSTRIES.map((i) => <option key={i} value={i} />)}</datalist>
              </Field>
              <Field label="¿Qué buscas en este evento?" optional hint="Conectamos perfiles complementarios: quien contrata con quien busca empleo, quien invierte con quien levanta capital…">
                <div className="flex flex-wrap gap-1.5">
                  {LOOKING.map(([k, l]) => {
                    const on = p.looking_for.includes(k);
                    return (
                      <button type="button" key={k} aria-pressed={on}
                        onClick={() => set("looking_for", on ? p.looking_for.filter((x) => x !== k) : p.looking_for.length < 5 ? [...p.looking_for, k] : p.looking_for)}
                        className={cn("flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors duration-150",
                          on ? "border-accent/60 bg-accent/15 text-[#FFB09E]" : "border-border text-muted hover:border-white/25 hover:text-text")}>
                        {on && <Check size={11} />}{l}
                      </button>
                    );
                  })}
                </div>
              </Field>
            </Section>

            <Section n={3} title="Cómo te ven" desc="Puedes cambiarlo cuando quieras.">
              <Field label="Disponibilidad">
                <div className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-surface p-1" role="radiogroup">
                  {AVAIL.map(([v, l, dot]) => (
                    <button type="button" key={v} role="radio" aria-checked={p.availability === v} onClick={() => set("availability", v)}
                      className={cn("flex h-8 items-center justify-center gap-1.5 rounded-md text-xs transition-colors",
                        p.availability === v ? "bg-surface2 text-text shadow-sm" : "text-muted hover:text-text")}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />{l}
                    </button>
                  ))}
                </div>
              </Field>
              <div data-invalid={!!show("avatar_url")}>
                <Field label="Foto" optional error={show("avatar_url")} hint="Enlace a una imagen pública. Si no pones una, usamos tus iniciales.">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.full_name || "?"} src={p.avatar_url} className="h-9 w-9 text-xs" />
                    <Input className={inputCls} value={p.avatar_url ?? ""} placeholder="https://…" onBlur={() => touch("avatar_url")} onChange={(e) => set("avatar_url", e.target.value)} />
                  </div>
                </Field>
              </div>
            </Section>

            <details className="group rounded-xl border border-border bg-surface/40">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3.5 text-sm text-muted hover:text-text">
                Avanzado <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
              </summary>
              <div className="flex flex-col gap-5 border-t border-border px-5 py-4">
                <div>
                  <h3 className="text-xs font-medium">Servidor</h3>
                  <div className="mt-2 flex gap-2">
                    <Input className={inputCls} value={base} onChange={(e) => setBase(e.target.value)} aria-label="URL del servidor" />
                    <Button type="button" variant="secondary" className="h-9" onClick={test}>Probar</Button>
                  </div>
                  {conn && <div className={cn("mt-2 text-xs", conn.ok ? "text-success" : "text-danger")}>{conn.text}</div>}
                </div>
                <div>
                  <h3 className="text-xs font-medium">Tus datos</h3>
                  <p className="mt-1 text-xs leading-5 text-muted">Orbit no accede a tu navegación, cookies ni al contenido de LinkedIn. Puedes borrar todo en cualquier momento.</p>
                  <Button type="button" className="mt-2" variant="danger" onClick={del}>{confirmDel ? "Confirmar: no se puede deshacer" : "Eliminar mi perfil y datos"}</Button>
                </div>
              </div>
            </details>
          </form>

          <aside className="lg:sticky lg:top-20 lg:self-start">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted">Vista previa · así te verán</p>
            <Card className="p-4">
              <div className="flex items-start gap-3">
                <Avatar name={p.full_name || "?"} src={p.avatar_url} className="h-11 w-11 text-sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{p.full_name.trim() || <span className="text-muted">Tu nombre</span>}</div>
                  <div className="truncate text-xs text-muted">
                    {[p.job_title.trim(), p.company.trim()].filter(Boolean).join(" · ") || "Cargo · Empresa"}
                  </div>
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-muted"><span className={cn("h-1.5 w-1.5 rounded-full", availMeta[2])} />{availMeta[1]}</span>
                </div>
              </div>
              {(tags.length > 0 || p.industry) && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {p.industry && <span className="rounded-full border border-accent/30 px-2 py-0.5 text-[10px] text-[#FFB09E]">{p.industry}</span>}
                  {tags.slice(0, 4).map((t) => <span key={t} className="rounded-full bg-surface2 px-2 py-0.5 text-[10px] text-muted">{t}</span>)}
                </div>
              )}
              <div className={cn("mt-3 flex h-8 items-center justify-center gap-1.5 rounded-md border text-xs",
                liParsed.slug ? "border-white/15 text-text" : "border-dashed border-white/10 text-muted")}>
                <LinkedinIcon size={13} /> {liParsed.slug ? "Ver LinkedIn" : "Añade tu LinkedIn"}
              </div>
            </Card>
            <div className="mt-4">
              <div className="flex justify-between text-[11px] text-muted"><span>Perfil completo</span><span>{progress}%</span></div>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface2">
                <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-2 text-[11px] leading-4 text-muted">Los perfiles con intereses y objetivos obtienen mejores coincidencias.</p>
            </div>
          </aside>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-6 py-3">
          <span className="text-xs text-muted">
            {Object.keys(errors).length && submitted ? <span className="text-danger">Revisa los campos marcados.</span>
              : justSaved ? <span className="flex items-center gap-1 text-success"><CheckCircle2 size={13} /> Todo guardado</span>
              : "Solo nombre y LinkedIn son obligatorios."}
          </span>
          <Button type="submit" form="profile-form" disabled={saving} className="h-9 px-5">
            {saving ? <><Loader2 size={14} className="animate-spin" /> Guardando…</> : hasProfile ? "Guardar cambios" : "Crear perfil"}
          </Button>
        </div>
      </div>
    </div>
  );
}
