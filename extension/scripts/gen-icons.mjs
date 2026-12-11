import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const cov = (d) => Math.max(0, Math.min(1, 0.5 - d)); // AA coverage from signed distance in px

function render(size) {
  const S = size, px = Buffer.alloc(S * S * 4);
  const navy = [11, 27, 58], coral = [255, 90, 54];
  const u = S / 24; // design grid 24
  const cx = 11.5 * u, cy = 12.5 * u, R = 7.6 * u, sw = 3.2 * u;
  const dx = 16.9 * u, dy = 7.1 * u, dr = (sw * 1.6) / 2;
  const N = 4; // supersampling for antialiasing
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let ar = 0, ad = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const X = x + (i + 0.5) / N, Y = y + (j + 0.5) / N;
      if (Math.abs(Math.hypot(X - cx, Y - cy) - R) <= sw / 2) ar++;
      if (Math.hypot(X - dx, Y - dy) <= dr) ad++;
    }
    ar /= N * N; ad /= N * N;
    // composite coral dot over navy ring (premultiplied), transparent background
    const a = ad + ar * (1 - ad);
    const o = (y * S + x) * 4;
    if (a > 0) for (let k = 0; k < 3; k++) px[o + k] = Math.round((coral[k] * ad + navy[k] * ar * (1 - ad)) / a);
    px[o + 3] = Math.round(a * 255);
  }
  const raw = Buffer.alloc((S * 4 + 1) * S);
  for (let y = 0; y < S; y++) { raw[y * (S * 4 + 1)] = 0; px.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
mkdirSync("public/icons", { recursive: true });
for (const s of [16, 32, 48, 128]) writeFileSync(`public/icons/icon${s}.png`, render(s));
console.log("icons written");
