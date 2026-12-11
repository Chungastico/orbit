// DEV ONLY: lets popup/options be previewed in a normal browser tab.
const listeners = new Set<(c: any, a: string) => void>();
const read = () => JSON.parse(localStorage.getItem("__orbit_dev") || "{}");
const w: any = window;
if (!w.chrome?.storage) {
  w.chrome = {
    storage: {
      local: {
        async get(k?: string | string[]) {
          const all = read();
          if (!k) return all;
          const keys = Array.isArray(k) ? k : [k];
          return Object.fromEntries(keys.filter((x) => x in all).map((x) => [x, all[x]]));
        },
        async set(o: Record<string, unknown>) {
          const all = read(); const ch: any = {};
          for (const [k, v] of Object.entries(o)) { ch[k] = { oldValue: all[k], newValue: v }; all[k] = v; }
          localStorage.setItem("__orbit_dev", JSON.stringify(all));
          listeners.forEach((f) => f(ch, "local"));
        },
        async remove(k: string | string[]) {
          const all = read(); (Array.isArray(k) ? k : [k]).forEach((x) => delete all[x]);
          localStorage.setItem("__orbit_dev", JSON.stringify(all));
        },
      },
      onChanged: { addListener: (f: any) => listeners.add(f), removeListener: (f: any) => listeners.delete(f) },
    },
    runtime: { sendMessage: async () => undefined, openOptionsPage: () => window.open("/options.html", "_blank") },
    action: { setBadgeText: async () => {}, setBadgeBackgroundColor: async () => {} },
    tabs: { create: ({ url }: { url: string }) => window.open(url, "_blank", "noopener") },
  };
}
export {};
