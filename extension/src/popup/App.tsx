import { useCallback, useEffect, useRef, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Settings as Gear, ShieldCheck, X, Loader2, Eye, EyeOff, Pause } from "lucide-react";
import { api, authenticate, openLinkedIn, isSafeLinkedIn } from "@/lib/api";
import { DEFAULT_SETTINGS, getKey, getSettings, onStorageChange, patchSettings, setKey } from "@/lib/storage";
import type { CachedDiscover, Encounter, Settings, Status } from "@/lib/types";
import { ROOM_RE, cn, sendBg } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Avatar } from "@/components/ui/avatar";
import { Linkedin } from "@/components/LinkedinIcon";
import { Radar } from "./Radar";
import { PersonCard } from "./PersonCard";

const openOptions = () => (chrome.runtime.openOptionsPage ? chrome.runtime.openOptionsPage() : undefined);

function Logo() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <rect width="22" height="22" rx="6" fill="#111113" stroke="#1F1F23" />
      <circle cx="11" cy="11" r="6" fill="none" stroke="#5E6AD2" strokeWidth="1.6" />
      <circle cx="15.2" cy="6.8" r="1.7" fill="#EDEDEF" />
    </svg>
  );
}

const STATUS_UI: Record<Status, { label: string; dot: string }> = {
  live: { label: "Live", dot: "bg-success" },
  polling: { label: "Polling", dot: "bg-accent" },
  paused: { label: "Pausado", dot: "bg-muted" },
  hidden: { label: "Oculto", dot: "bg-warning" },
  offline: { label: "Sin conexión", dot: "bg-danger" },
  needs_profile: { label: "Sin perfil", dot: "bg-warning" },
};

function ago(ms: number) {
  const m = Math.max(1, Math.round((Date.now() - ms) / 60000));
  return m < 60 ? `${m} min` : `${Math.round(m / 60)} h`;
}

export function App() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [data, setData] = useState<CachedDiscover | null>(null);
  const [bgStatus, setBgStatus] = useState<Status>("polling");
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"radar" | "encuentros">("radar");
  const [sheet, setSheet] = useState(false);
  const [room, setRoom] = useState("");
  const [roomErr, setRoomErr] = useState("");
  const [enc, setEnc] = useState<Encounter[] | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [toast, setToast] = useState("");
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2200); };

  // Cached-first load
  useEffect(() => {
    (async () => {
      setSettings(await getSettings());
      setData((await getKey("lastDiscover")) ?? null);
      setBgStatus((await getKey("status")) ?? "polling");
      const hp = await getKey("hasProfile");
      setHasProfile(hp ?? null);
      setLoading(false);
      void sendBg({ type: "refresh" });
    })();
    return onStorageChange((c) => {
      if (c.lastDiscover) setData((c.lastDiscover.newValue as CachedDiscover) ?? null);
      if (c.status) setBgStatus(c.status.newValue as Status);
      if (c.hasProfile) setHasProfile(!!c.hasProfile.newValue);
      if (c.settings) setSettings({ ...DEFAULT_SETTINGS, ...(c.settings.newValue as Settings) });
    });
  }, []);

  const fetchNow = useCallback(async () => {
    const s = settingsRef.current;
    if (s.paused) return;
    try {
      const d = await api.discover();
      const entry: CachedDiscover = { ...d, fetched_at: Date.now() };
      await setKey("lastDiscover", entry);
      setData(entry);
      if (bgStatusRef.current === "offline") setBgStatus("polling");
    } catch { setBgStatus("offline"); }
  }, []);
  const bgStatusRef = useRef(bgStatus);
  bgStatusRef.current = bgStatus;

  // Poll every 10s while open
  useEffect(() => {
    const t = setInterval(fetchNow, 10_000);
    return () => clearInterval(t);
  }, [fetchNow]);

  // Realtime (refetch signal only)
  useEffect(() => {
    let client: SupabaseClient | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let dead = false;
    (async () => {
      let auth = await getKey("auth");
      if (!auth) { try { auth = await authenticate(); } catch { return; } }
      if (!auth.realtime || dead) return;
      client = createClient(auth.realtime.url, auth.realtime.anon_key, { auth: { persistSession: false, autoRefreshToken: false } });
      client.realtime.setAuth(auth.access_token);
      client.channel("orbit-presence")
        .on("postgres_changes", { event: "*", schema: "public", table: "presence_sessions" }, () => {
          clearTimeout(timer); timer = setTimeout(fetchNow, 500); // payload is never read
        })
        .subscribe((st) => { if (!dead) setLive(st === "SUBSCRIBED"); });
    })().catch(() => {});
    return () => { dead = true; clearTimeout(timer); client?.removeAllChannels(); setLive(false); };
  }, [fetchNow]);

  useEffect(() => {
    if (tab === "encuentros") api.encounters().then((r) => setEnc(r.encounters)).catch(() => setEnc([]));
  }, [tab]);

  const changeSettings = async (p: Partial<Settings>) => {
    const s = await patchSettings(p);
    setSettings(s);
    await sendBg({ type: "settingsChanged" });
  };

  const status: Status =
    hasProfile === false || bgStatus === "needs_profile" ? "needs_profile"
    : settings.paused ? "paused" : !settings.visible || data?.hidden ? "hidden"
    : bgStatus === "offline" ? "offline" : live ? "live" : "polling";
  const st = STATUS_UI[status];

  const join = async () => {
    const code = room.trim().toUpperCase();
    if (!ROOM_RE.test(code)) { setRoomErr("Código de 4 a 8 letras o números"); return; }
    setRoomErr(""); setRoom("");
    await changeSettings({ room_id: code });
  };
  const leaveRoom = async () => { await setKey("lastDiscover", undefined); setData(null); await changeSettings({ room_id: null }); };

  const clearHistory = async () => {
    if (!confirmClear) { setConfirmClear(true); setTimeout(() => setConfirmClear(false), 4000); return; }
    setConfirmClear(false);
    try { await api.clearEncounters(); setEnc([]); await setKey("seenIds", []); flash("Historial borrado"); } catch { flash("No pudimos borrar el historial"); }
  };
  const leaveAndClear = async () => {
    await sendBg({ type: "leave" });
    setData(null);
    await patchSettings({ room_id: null });
    setSettings(await getSettings());
    flash("Saliste de la sala");
  };

  const participants = [...(data?.participants ?? [])].sort((a, b) => b.match.score - a.match.score || +new Date(b.last_seen) - +new Date(a.last_seen));
  const stats = data?.stats ?? { active: participants.length, companies: 0, new_encounters: 0 };
  const hiddenNow = status === "hidden", paused = status === "paused";

  return (
    <div className="popup-root relative flex flex-col bg-bg text-text">
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-4">
        <Logo />
        <span className="text-sm font-semibold">Orbit</span>
        <div className="ml-auto flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] text-muted" aria-live="polite">
            <span className={cn("h-1.5 w-1.5 rounded-full", st.dot, status === "live" && "animate-pulse")} />
            {st.label}
          </span>
          <Button variant="ghost" size="icon" aria-label="Ajustes" onClick={openOptions}><Gear size={15} /></Button>
        </div>
      </header>

      {status === "needs_profile" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-10 text-center">
          <Logo />
          <div className="text-sm font-semibold">Completa tu perfil</div>
          <p className="text-xs text-muted">Necesitamos tu nombre y LinkedIn para que otros te vean.</p>
          <Button onClick={openOptions}>Crear perfil</Button>
        </div>
      ) : (
        <>
          <nav className="flex shrink-0 gap-1 border-b border-border px-3 pt-1.5">
            {(["radar", "encuentros"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={cn("relative px-2.5 py-1.5 text-xs font-medium capitalize transition-colors duration-150", tab === t ? "text-text" : "text-muted hover:text-text")}>
                {t === "radar" ? "Radar" : "Encuentros"}
                {tab === t && <span className="absolute inset-x-1 -bottom-px h-px bg-accent" />}
              </button>
            ))}
          </nav>

          <main className="flex-1 overflow-y-auto px-4 pb-3 pt-3">
            {tab === "radar" ? (
              <div className="flex flex-col gap-3">
                {status === "offline" && (
                  <Card className="flex items-center gap-2 border-danger/30 p-2.5 text-xs">
                    <span className="flex-1"><b>Sin conexión.</b> <span className="text-muted">{data ? `Mostrando la última lista de hace ${ago(data.fetched_at)}.` : "Vuelve a intentarlo en unos segundos."}</span></span>
                    <Button size="sm" variant="secondary" onClick={() => sendBg({ type: "refresh" })}>Reintentar</Button>
                  </Card>
                )}
                {paused && (
                  <Card className="flex items-center gap-2 p-2.5 text-xs">
                    <Pause size={14} className="text-muted" />
                    <span className="flex-1"><b>Descubrimiento en pausa.</b> <span className="text-muted">No enviamos ni recibimos presencia.</span></span>
                    <Button size="sm" variant="secondary" onClick={() => changeSettings({ paused: false })}>Reanudar</Button>
                  </Card>
                )}
                {hiddenNow && !paused && (
                  <Card className="flex items-center gap-2 p-2.5 text-xs">
                    <EyeOff size={14} className="text-warning" />
                    <span className="flex-1"><b>Estás oculto.</b> <span className="text-muted">Nadie puede verte. Tú tampoco ves a otros.</span></span>
                    <Button size="sm" variant="secondary" onClick={() => changeSettings({ visible: true })}>Ser visible</Button>
                  </Card>
                )}

                <Radar participants={paused || hiddenNow ? [] : participants} searching={!paused && !hiddenNow && !loading} />

                <div className="grid grid-cols-3 gap-2">
                  {[["Activos", stats.active], ["Empresas", stats.companies], ["Nuevos", stats.new_encounters]].map(([l, n]) => (
                    <Card key={l} className="px-3 py-2">
                      <div className="text-xl font-semibold leading-6 tabular-nums">{paused || hiddenNow ? 0 : n}</div>
                      <div className="text-[11px] text-muted">{l}</div>
                    </Card>
                  ))}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-[#9BA4F0]">
                      {settings.room_id ? `Sala ${settings.room_id}` : "Red compartida"}
                    </span>
                    {settings.room_id && <Button size="sm" variant="ghost" className="ml-auto" onClick={leaveRoom}>Salir</Button>}
                  </div>
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void join(); }}>
                    <Input value={room} onChange={(e) => setRoom(e.target.value.toUpperCase())} placeholder="Código de sala (ABC123)" maxLength={8} aria-label="Código de sala" />
                    <Button type="submit" variant="secondary">Unirse</Button>
                  </form>
                  {roomErr && <div className="text-[11px] text-danger">{roomErr}</div>}
                </div>

                {!paused && !hiddenNow && (
                  participants.length === 0 ? (
                    loading ? <Loader2 className="mx-auto animate-spin text-muted" size={16} /> :
                    <div className="py-4 text-center text-xs text-muted"><b className="block text-text">Aún no hay nadie aquí</b>Compartiendo tu presencia con {settings.room_id ? "la sala" : "tu red"}.</div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-muted">Personas · {participants.length}</div>
                      {participants.map((p, i) => <PersonCard key={p.user_id} p={p} i={i} />)}
                    </div>
                  )
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {enc === null ? <Loader2 className="mx-auto mt-6 animate-spin text-muted" size={16} /> :
                  enc.length === 0 ? <div className="py-8 text-center text-xs text-muted">Aún no tienes encuentros.</div> :
                  enc.map((e) => (
                    <Card key={e.encountered_user_id} className="flex items-center gap-2.5 p-3">
                      <Avatar name={e.profile?.full_name ?? "?"} src={e.profile?.avatar_url} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">{e.profile?.full_name ?? "Perfil eliminado"}</div>
                        <div className="truncate text-xs text-muted">{[e.profile?.job_title, e.profile?.company].filter(Boolean).join(" · ")}</div>
                        <div className="text-[11px] text-muted/80">Visto {new Date(e.last_seen).toLocaleString("es", { dateStyle: "short", timeStyle: "short" })}</div>
                      </div>
                      {e.profile && (
                        <Button variant="secondary" size="icon" aria-label="Abrir LinkedIn" disabled={!isSafeLinkedIn(e.profile.linkedin_url)} onClick={() => openLinkedIn(e.profile!.linkedin_url)}>
                          <Linkedin size={14} />
                        </Button>
                      )}
                    </Card>
                  ))}
              </div>
            )}
          </main>
        </>
      )}

      <footer className="flex h-10 shrink-0 items-center border-t border-border px-4">
        <Button variant="ghost" size="sm" onClick={() => setSheet(true)}><ShieldCheck size={14} />Privacidad</Button>
        <span className="ml-auto text-[11px] text-muted">{settings.visible && !settings.paused ? <><Eye size={11} className="mr-1 inline" />Visible</> : "No visible"}</span>
      </footer>

      {toast && <div className="absolute bottom-12 left-1/2 -translate-x-1/2 rounded-md border border-border bg-surface2 px-3 py-1.5 text-xs">{toast}</div>}

      {sheet && (
        <div className="absolute inset-0 z-10 flex items-end bg-black/60" onClick={() => setSheet(false)} onKeyDown={(e) => e.key === "Escape" && setSheet(false)}>
          <div className="card-in w-full rounded-t-xl border-t border-border bg-surface p-4" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Privacidad">
            <div className="mb-3 flex items-center">
              <span className="text-sm font-semibold">Privacidad</span>
              <Button className="ml-auto" variant="ghost" size="icon" aria-label="Cerrar" autoFocus onClick={() => setSheet(false)}><X size={14} /></Button>
            </div>
            <div className="flex flex-col gap-3">
              <Row title="Visible para otros" desc="Solo mientras estés en tu sala o red.">
                <Switch label="Visible para otros" checked={settings.visible} onChange={(v) => changeSettings({ visible: v })} />
              </Row>
              <Row title="Pausar descubrimiento" desc="Detiene los latidos y borra tu presencia.">
                <Switch label="Pausar descubrimiento" checked={settings.paused} onChange={(v) => changeSettings({ paused: v })} />
              </Row>
              <div className="flex gap-2 pt-1">
                <Button variant="danger" className="flex-1" onClick={clearHistory}>{confirmClear ? "¿Seguro? Toca otra vez" : "Borrar historial"}</Button>
                <Button variant="secondary" className="flex-1" onClick={leaveAndClear}>Abandonar sala</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1"><div className="text-[13px] font-medium">{title}</div><div className="text-[11px] text-muted">{desc}</div></div>
      {children}
    </div>
  );
}
