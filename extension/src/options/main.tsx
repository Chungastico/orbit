import React from "react";
import { createRoot } from "react-dom/client";
import "../index.css";

async function boot() {
  if (import.meta.env.DEV) await import("../dev/chromeShim");
  const { Options } = await import("./Options");
  createRoot(document.getElementById("root")!).render(<React.StrictMode><Options /></React.StrictMode>);
}
void boot();
