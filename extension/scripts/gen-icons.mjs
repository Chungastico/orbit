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
  const bg = [10, 10, 11], panel = [17, 17, 19], ac = [94, 106, 210], dot = [237, 237, 239];
  const cx = S / 2, cy = S / 2, R = S * 0.27, sw = Math.max(1.2, S * 0.07);
  const ang = -Math.PI / 4, sx = cx + R * Math.cos(ang), sy = cy + R * Math.sin(ang), sr = Math.max(1.3, S * 0.075);
  const rr = S * 0.22;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = x + 0.5, Y = y + 0.5;
    // rounded square SDF
    const qx = Math.abs(X - cx) - (S / 2 - rr), qy = Math.abs(Y - cy) - (S / 2 - rr);
    const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr;
    const a0 = cov(sd);
    let col = qy > -1e9 ? (Math.hypot(X - cx, Y - cy) < S * 0.45 ? panel : bg) : bg;
    const ring = cov(Math.abs(Math.hypot(X - cx, Y - cy) - R) - sw / 2);
    col = col.map((v, i) => v + (ac[i] - v) * ring);
    const d = cov(Math.hypot(X - sx, Y - sy) - sr);
    col = col.map((v, i) => v + (dot[i] - v) * d);
    const o = (y * S + x) * 4;
    px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = Math.round(a0 * 255);
  }
  const raw = Buffer.alloc((S * 4 + 1) * S);
  for (let y = 0; y < S; y++) { raw[y * (S * 4 + 1)] = 0; px.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
mkdirSync("public/icons", { recursive: true });
for (const s of [16, 32, 48, 128]) writeFileSync(`public/icons/icon${s}.png`, render(s));
console.log("icons written");
