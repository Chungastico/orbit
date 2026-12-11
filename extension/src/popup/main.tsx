import React from "react";
import { createRoot } from "react-dom/client";
import "../index.css";

async function boot() {
  if (import.meta.env.DEV) await import("../dev/chromeShim");
  const { App } = await import("./App");
  createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
}
void boot();
