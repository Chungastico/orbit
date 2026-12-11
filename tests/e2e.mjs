// E2E against a running /web in memory mode. Run server with PRESENCE_TTL_SECONDS=3.
// A and B below are TEST FIXTURES, not real people.
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const TTL_MS = Number(process.env.TTL_WAIT_MS ?? 3500);
let fails = 0;
const check = (name, ok, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : " " + extra}`);
  if (!ok) fails++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(method, path, { token, body, headers = {} } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
}

const health = await call("GET", "/api/health");
check("health ok", health.status === 200 && health.json?.ok === true);
if (health.json?.mode !== "memory") { console.log("FAIL server not in memory mode"); process.exit(1); }

const mk = async () => (await call("POST", "/api/auth/anonymous")).json;
const A = await mk(), B = await mk();
check("anon auth A,B", A.access_token && B.access_token && A.user_id !== B.user_id);

const un = await call("GET", "/api/profile");
check("unauthenticated -> 401", un.status === 401);

const profA = { full_name: "Test Alice (fixture)", company: "FixtureCo", job_title: "CTO", linkedin_url: "https://www.linkedin.com/in/test-alice/", interests: ["AI", " SaaS "], industry: "fintech", looking_for: ["investing"], availability: "open" };
const profB = { full_name: "Test Bob (fixture)", company: "OtherCo", job_title: "Founder", linkedin_url: "https://linkedin.com/in/test-bob", interests: ["ai", "saas", "music"], industry: "fintech", looking_for: ["fundraising"], availability: "busy" };

const noProf = await call("POST", "/api/presence", { token: A.access_token, body: {} });
check("presence without profile -> 422", noProf.status === 422 && noProf.json?.error === "profile_required");

const bad = await call("POST", "/api/profile", { token: A.access_token, body: { ...profA, linkedin_url: "https://evil.com/in/x" } });
check("invalid linkedin -> 422", bad.status === 422);

const pa = await call("POST", "/api/profile", { token: A.access_token, body: profA });
const pb = await call("POST", "/api/profile", { token: B.access_token, body: profB });
check("profiles created", pa.status === 200 && pb.status === 200);
check("interests normalized", JSON.stringify(pa.json.profile.interests) === '["ai","saas"]');
const gp = await call("GET", "/api/profile", { token: A.access_token });
check("GET profile", gp.json?.profile?.full_name === profA.full_name);

const bad2 = await call("POST", "/api/presence", { token: A.access_token, body: { room_id: "x" } });
check("invalid room -> 422", bad2.status === 422);

// ROOM
const room = "TESTRM1";
let r = await call("POST", "/api/presence", { token: A.access_token, body: { room_id: "testrm1" } });
check("A joins room (normalized)", r.status === 200 && r.json.session.room_id === room && r.json.session.scope_type === "room");
check("presence never returns network_id", !JSON.stringify(r.json).includes("network_id"));
r = await call("POST", "/api/presence", { token: B.access_token, body: { room_id: room } });
check("B joins room, active_count 1", r.json?.active_count === 1);
let d = await call("GET", "/api/discover", { token: A.access_token });
check("A discovers B", d.json?.participants?.length === 1 && d.json.participants[0].user_id === B.user_id);
const pt = d.json?.participants?.[0];
check("match score present", typeof pt?.match?.score === "number" && pt.match.score > 0 && pt.match.reasons.length > 0, JSON.stringify(pt?.match));
check("linkedin_url returned", pt?.linkedin_url === "https://linkedin.com/in/test-bob");
check("is_new + stats", pt?.is_new === true && d.json.stats.active === 1 && d.json.stats.new_encounters >= 1);
d = await call("GET", "/api/discover", { token: B.access_token });
check("B discovers A", d.json?.participants?.[0]?.user_id === A.user_id);
let e = await call("GET", "/api/encounters", { token: A.access_token });
check("A encounter recorded w/ profile", e.json?.encounters?.[0]?.encountered_user_id === B.user_id && e.json.encounters[0].profile?.full_name === profB.full_name);
e = await call("GET", "/api/encounters", { token: B.access_token });
check("B encounter recorded", e.json?.encounters?.[0]?.encountered_user_id === A.user_id);

// VISIBILITY
await call("POST", "/api/presence", { token: A.access_token, body: { room_id: room, is_visible: false } });
d = await call("GET", "/api/discover", { token: B.access_token });
check("A hidden -> B doesn't see A", d.json?.participants?.length === 0);
d = await call("GET", "/api/discover", { token: A.access_token });
check("A gets hidden:true", d.json?.hidden === true && d.json.participants.length === 0);
await call("POST", "/api/presence", { token: A.access_token, body: { room_id: room, is_visible: true } });
d = await call("GET", "/api/discover", { token: B.access_token });
check("A visible again", d.json?.participants?.length === 1);

// LEAVE
await call("DELETE", "/api/presence", { token: B.access_token });
d = await call("GET", "/api/discover", { token: A.access_token });
check("B left -> A doesn't see B", d.json?.participants?.length === 0);

// NETWORK (same IP)
await call("POST", "/api/presence", { token: A.access_token, body: {} });
r = await call("POST", "/api/presence", { token: B.access_token, body: {} });
check("network scope", r.json?.session?.scope_type === "network");
d = await call("GET", "/api/discover", { token: A.access_token });
check("network: same IP discover each other", d.json?.participants?.length === 1 && d.json.scope_type === "network");

// different networks
await call("POST", "/api/presence", { token: A.access_token, body: {}, headers: { "x-forwarded-for": "203.0.113.10" } });
await call("POST", "/api/presence", { token: B.access_token, body: {}, headers: { "x-forwarded-for": "198.51.100.20" } });
d = await call("GET", "/api/discover", { token: A.access_token });
check("network: different IPs do NOT see each other", d.json?.participants?.length === 0);
await call("POST", "/api/presence", { token: B.access_token, body: {}, headers: { "x-forwarded-for": "203.0.113.10" } });
d = await call("GET", "/api/discover", { token: A.access_token });
check("network: same forwarded IP sees each other", d.json?.participants?.length === 1);

// EXPIRY: A stops heartbeating, B keeps alive
const until = Date.now() + TTL_MS;
while (Date.now() < until) {
  await call("POST", "/api/presence", { token: B.access_token, body: {}, headers: { "x-forwarded-for": "203.0.113.10" } });
  await sleep(1000);
}
d = await call("GET", "/api/discover", { token: B.access_token });
check("expired A disappears", d.json?.participants?.length === 0);
d = await call("GET", "/api/discover", { token: A.access_token });
check("expired session -> 404 no_session", d.status === 404);

// encounters + data deletion
r = await call("DELETE", "/api/encounters", { token: A.access_token });
e = await call("GET", "/api/encounters", { token: A.access_token });
check("DELETE encounters clears", r.json?.ok && e.json?.encounters?.length === 0);
e = await call("GET", "/api/encounters", { token: B.access_token });
check("B's encounters unaffected", e.json?.encounters?.length >= 1);
r = await call("DELETE", "/api/profile", { token: A.access_token });
gp = await call("GET", "/api/profile", { token: A.access_token });
check("DELETE profile", r.json?.ok && gp.json?.profile === null);

const opt = await fetch(BASE + "/api/discover", { method: "OPTIONS", headers: { Origin: "chrome-extension://abc", "Access-Control-Request-Method": "GET" } });
check("CORS preflight chrome-extension", opt.status === 204 && opt.headers.get("access-control-allow-origin") === "chrome-extension://abc");

console.log(fails ? `\n${fails} check(s) FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
