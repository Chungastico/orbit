import { useEffect, useState } from "react";
import { Logo } from "../components/Logo";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { api, LINKEDIN_PROFILE_RE } from "@/lib/api";
import { DEFAULT_API_BASE, getApiBase, getKey, setKey } from "@/lib/storage";
import type { Availability, Profile } from "@/lib/types";
import { cn, sendBg } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const LOOKING: [string, string][] = [
  ["hiring", "Contratando"], ["job_seeking", "Buscando empleo"], ["investing", "Invirtiendo"], ["fundraising", "Levantando capital"],
  ["partnerships", "Alianzas"], ["mentoring", "Mentorear"], ["learning", "Aprender"], ["selling", "Vender"], ["buying", "Comprar"],
];
const EMPTY: Profile = { full_name: "", company: "", job_title: "", linkedin_url: "", avatar_url: null, interests: [], industry: null, looking_for: [], availability: "open" };

function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium">{label}</span>
      {children}
      {error ? <span className="text-[11px] text-danger">{error}</span> : hint ? <span className="text-[11px] text-muted">{hint}</span> : null}
    </label>
  );
}

export function Options() {
  const [p, setP] = useState<Profile>(EMPTY);
  const [interests, setInterests] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [hasProfile, setHasProfile] = useState(true);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [base, setBase] = useState(DEFAULT_API_BASE);
  const [conn, setConn] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    (async () => {
      setBase(await getApiBase());
      try {
        const { profile } = await api.getProfile();
        if (profile) { setP({ ...EMPTY, ...profile }); setInterests(profile.interests.join(", ")); }
        setHasProfile(!!profile);
        await setKey("hasProfile", !!profile);
      } catch { setMsg({ ok: false, text: "No pudimos conectar con el servidor. Revisa la sección Servidor." }); }
      setLoaded(true);
    })();
  }, []);

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }));
  const parsedInterests = () => [...new Set(interests.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean))].slice(0, 10);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!p.full_name.trim()) er.full_name = "Obligatorio";
    if (!LINKEDIN_PROFILE_RE.test(p.linkedin_url.trim())) er.linkedin_url = "Usa una URL como https://www.linkedin.com/in/tu-usuario";
    if (p.avatar_url && !/^https:\/\//.test(p.avatar_url)) er.avatar_url = "Debe comenzar con https://";
    if (parsedInterests().some((i) => i.length > 30)) er.interests = "Cada interés admite hasta 30 caracteres";
    setErrs(er);
    if (Object.keys(er).length) return;
    setSaving(true); setMsg(null);
    try {
      const body: Profile = {
        ...p, full_name: p.full_name.trim(), company: p.company.trim(), job_title: p.job_title.trim(), linkedin_url: p.linkedin_url.trim(),
        avatar_url: p.avatar_url?.trim() || null, industry: p.industry?.trim() || null, interests: parsedInterests(),
      };
      const r = await api.saveProfile(body);
      setP({ ...EMPTY, ...r.profile }); setInterests(r.profile.interests.join(", "));
      setHasProfile(true);
      await setKey("hasProfile", true);
      setMsg({ ok: true, text: "Perfil guardado." });
      void sendBg({ type: "refresh" });
    } catch (err: any) { setMsg({ ok: false, text: err?.message || "No pudimos guardar el perfil." }); }
    setSaving(false);
  };

  const test = async () => {
    setConn(null);
    try {
      await setKey("apiBase", base.trim().replace(/\/+$/, ""));
      const h = await api.health();
      setConn({ ok: true, text: `Conectado — modo ${h.mode}` });
    } catch { setConn({ ok: false, text: "No se pudo conectar. Revisa la URL y los permisos del host." }); }
  };

  const del = async () => {
    if (!confirmDel) { setConfirmDel(true); return; }
    try {
      await api.deleteProfile();
      await chrome.storage.local.remove(["auth", "lastDiscover", "seenIds", "hasProfile", "status"]);
      await sendBg({ type: "leave" });
      setP(EMPTY); setInterests(""); setHasProfile(false);
      setMsg({ ok: true, text: "Tu perfil y tus datos fueron eliminados." });
    } catch { setMsg({ ok: false, text: "No pudimos eliminar tus datos." }); }
    setConfirmDel(false);
  };

  return (
    <div className="mx-auto max-w-xl px-5 py-10">
      <h1><Logo size={26} /></h1>
      <p className="mt-1 text-xs text-muted">Tu perfil profesional, visible solo para quienes estén en tu misma sala o red.</p>

      {!hasProfile && loaded && (
        <Card className="mt-4 border-warning/30 p-3 text-xs"><b>Perfil requerido.</b> <span className="text-muted">Completa nombre y LinkedIn para aparecer en el radar.</span></Card>
      )}
      {msg && (
        <div className={cn("mt-4 flex items-center gap-2 rounded-md border px-3 py-2 text-xs", msg.ok ? "border-success/30 text-success" : "border-danger/30 text-danger")} role="status">
          {msg.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}{msg.text}
        </div>
      )}

      <form onSubmit={save} className="mt-6 flex flex-col gap-4" noValidate>
        <Field label="Nombre completo *" error={errs.full_name}><Input value={p.full_name} maxLength={80} onChange={(e) => set("full_name", e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Empresa"><Input value={p.company} maxLength={80} onChange={(e) => set("company", e.target.value)} /></Field>
          <Field label="Cargo"><Input value={p.job_title} maxLength={80} onChange={(e) => set("job_title", e.target.value)} /></Field>
        </div>
        <Field label="URL de LinkedIn *" error={errs.linkedin_url}><Input value={p.linkedin_url} placeholder="https://www.linkedin.com/in/tu-usuario" onChange={(e) => set("linkedin_url", e.target.value)} /></Field>
        <Field label="URL de avatar (opcional)" error={errs.avatar_url}><Input value={p.avatar_url ?? ""} placeholder="https://…" onChange={(e) => set("avatar_url", e.target.value)} /></Field>
        <Field label="Intereses" hint="Separados por comas" error={errs.interests}>
          <Input value={interests} placeholder="ai, saas, fintech" onChange={(e) => setInterests(e.target.value)} />
          {parsedInterests().length > 0 && <div className="flex flex-wrap gap-1">{parsedInterests().map((t) => <span key={t} className="rounded-full border border-border bg-surface2 px-2 py-0.5 text-[11px] text-muted">{t}</span>)}</div>}
        </Field>
        <Field label="Industria"><Input value={p.industry ?? ""} maxLength={40} onChange={(e) => set("industry", e.target.value)} /></Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium">Qué buscas <span className="font-normal text-muted">(máx. 5)</span></span>
          <div className="flex flex-wrap gap-1.5">
            {LOOKING.map(([k, l]) => {
              const on = p.looking_for.includes(k);
              return (
                <button type="button" key={k} aria-pressed={on}
                  onClick={() => set("looking_for", on ? p.looking_for.filter((x) => x !== k) : p.looking_for.length < 5 ? [...p.looking_for, k] : p.looking_for)}
                  className={cn("rounded-full border px-2.5 py-1 text-xs transition-colors duration-150", on ? "border-accent bg-accent/15 text-[#FFB09E]" : "border-border text-muted hover:text-text")}>
                  {l}
                </button>
              );
            })}
          </div>
        </div>
        <Field label="Disponibilidad">
          <select value={p.availability} onChange={(e) => set("availability", e.target.value as Availability)}
            className="h-8 rounded-md border border-white/10 bg-surface px-2 text-[13px] focus-visible:border-accent focus-visible:outline-none">
            <option value="open">Disponible</option><option value="busy">Ocupado</option><option value="away">Ausente</option>
          </select>
        </Field>
        <div><Button type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar perfil"}</Button></div>
      </form>

      <Card className="mt-8 p-4">
        <h2 className="text-sm font-semibold">Servidor</h2>
        <div className="mt-3 flex gap-2">
          <Input value={base} onChange={(e) => setBase(e.target.value)} aria-label="URL del servidor" />
          <Button variant="secondary" onClick={test}>Probar conexión</Button>
        </div>
        {conn && <div className={cn("mt-2 text-xs", conn.ok ? "text-success" : "text-danger")}>{conn.text}</div>}
        <p className="mt-2 text-[11px] text-muted">Las URLs distintas de localhost o *.vercel.app requieren agregar el host en el manifest.</p>
      </Card>

      <Card className="mt-4 p-4">
        <h2 className="text-sm font-semibold">Privacidad y tus datos</h2>
        <p className="mt-2 text-xs leading-5 text-muted">
          Orbit solo comparte lo que ingresas aquí, únicamente mientras estés visible y solo con personas de tu misma sala o red. No accede a tu navegación, cookies ni al contenido de LinkedIn.
        </p>
        <Button className="mt-3" variant="danger" onClick={del}>{confirmDel ? "Confirmar: no se puede deshacer" : "Eliminar mi perfil y datos"}</Button>
      </Card>
    </div>
  );
}
