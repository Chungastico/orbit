import { getSettings, setKey } from "./lib/storage";
import { leave, refreshAll, setBadge, setStatus } from "./lib/refresh";
import { api } from "./lib/api";

const ALARM = "orbit-heartbeat";

function ensureAlarm() {
  chrome.alarms.create(ALARM, { periodInMinutes: 0.5 });
}

chrome.runtime.onInstalled.addListener(async () => {
  ensureAlarm();
  let has = false;
  try { has = !!(await api.getProfile()).profile; } catch { /* offline */ }
  await setKey("hasProfile", has);
  if (!has) { await setStatus("needs_profile"); chrome.runtime.openOptionsPage(); }
  else await refreshAll();
});

chrome.runtime.onStartup.addListener(() => { ensureAlarm(); void refreshAll(); });

chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === ALARM) void refreshAll();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    switch (msg?.type) {
      case "refresh": sendResponse(await refreshAll()); break;
      case "settingsChanged": {
        const s = await getSettings();
        if (s.paused) { await leave(); await setStatus("paused"); sendResponse({ status: "paused" }); }
        else sendResponse(await refreshAll());
        break;
      }
      case "leave": await leave(); await setBadge(0); await setKey("lastDiscover", undefined); sendResponse({ ok: true }); break;
      default: sendResponse({ error: "unknown" });
    }
  })().catch(() => sendResponse({ error: "failed" }));
  return true;
});
