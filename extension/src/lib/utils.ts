import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...i: ClassValue[]) => twMerge(clsx(i));
export const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const sendBg = <T = any>(msg: unknown): Promise<T | undefined> =>
  typeof chrome !== "undefined" && chrome.runtime?.sendMessage
    ? chrome.runtime.sendMessage(msg).catch(() => undefined)
    : Promise.resolve(undefined);
export const ROOM_RE = /^[A-Z0-9]{4,8}$/;
