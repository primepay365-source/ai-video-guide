/* AI video guide: procedural preview engine.
   One tiny 3D scene renderer (flat-shaded polygons + sprites), driven by small spec objects:
   {w: world, s: subject, m: camera move, fx: effect, hue, tod, ...}. No video files. */
window.VG = (() => {
'use strict';
const W = 288, H = 180, TAU = Math.PI * 2, PI = Math.PI;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - ((2 - 2 * t) ** 3) / 2;
const eo = t => 1 - (1 - t) ** 3, ei = t => t * t * t, sm = t => t * t * (3 - 2 * t);
const R = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hsl = (h, s, l) => { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const cl = c => typeof c === 'string' ? hx(c) : c;
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul = (c, k) => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
const nz = (t, s) => Math.sin(t * 1.3 + s) * .5 + Math.sin(t * 2.9 + s * 2.1) * .3 + Math.sin(t * 6.1 + s * 3.7) * .2;
const FONT = "'Inter Tight','Inter',system-ui,sans-serif";
let NOW = 0;

/* ---------- geometry ---------- */
const LT = (() => { const v = [-.45, .8, -.45], m = Math.hypot(...v); return v.map(x => x / m); })();
function face(F, pts, c, c0, o) {
  const a = pts[0], b = pts[1], d = pts[2];
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const m = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / m, n[1] / m, n[2] / m];
  let x = 0, y = 0, z = 0; for (const p of pts) { x += p[0]; y += p[1]; z += p[2]; }
  const k = pts.length, cen = [x / k, y / k, z / k];
  if (c0 && n[0] * (cen[0] - c0[0]) + n[1] * (cen[1] - c0[1]) + n[2] * (cen[2] - c0[2]) < 0) n = [-n[0], -n[1], -n[2]];
  F.push(Object.assign({ pts, c: cl(c), n, cen }, o));
}
const BX = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]];
function box(F, x, y, z, w, h, d, c, o = {}) {
  const a = x - w / 2, b = x + w / 2, e = y + h, f = z - d / 2, g = z + d / 2, cc = [x, y + h / 2, z];
  const P = [[a, y, f], [b, y, f], [b, e, f], [a, e, f], [a, y, g], [b, y, g], [b, e, g], [a, e, g]];
  for (const q of BX) face(F, [P[q[0]], P[q[1]], P[q[2]], P[q[3]]], c, cc, o);
}
function cyl(F, x, y, z, r1, r2, h, c, o = {}, n = 12, ax = 'y') {
  const pt = (a, r, u) => { const p = Math.cos(a) * r, q = Math.sin(a) * r; return ax === 'y' ? [x + p, y + u, z + q] : ax === 'x' ? [x + u, y + p, z + q] : [x + p, y + q, z + u]; };
  const cc = ax === 'y' ? [x, y + h / 2, z] : ax === 'x' ? [x + h / 2, y, z] : [x, y, z + h / 2];
  const T = [], B = [];
  for (let i = 0; i < n; i++) {
    const a0 = i / n * TAU, a1 = (i + 1) / n * TAU;
    face(F, [pt(a0, r1, 0), pt(a1, r1, 0), pt(a1, r2, h), pt(a0, r2, h)], c, cc, o);
    T.push(pt(a0, r2, h)); B.push(pt(a0, r1, 0));
  }
  if (r2 > .005) face(F, T, o.top || c, cc, o);
  if (o.bot !== false) face(F, B, c, cc, o);
}
const quad = (F, pts, c, o = {}) => face(F, pts, c, null, Object.assign({ two: 1 }, o));
const flat = (F, x0, x1, z0, z1, y, c, o = {}) => F.push(Object.assign({ pts: [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], c: cl(c), n: [0, 1, 0], cen: [(x0 + x1) / 2, y, (z0 + z1) / 2], flat: 1 }, o));
function xf(F, i0, ry, dx, dy, dz, sx = 1, sy = 1, py = 0) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const T = p => { const x = p[0] * sx, y = (p[1] - py) * sy + py, z = p[2] * sx; return [x * c + z * s + dx, y + dy, -x * s + z * c + dz]; };
  for (let i = i0; i < F.length; i++) { const f = F[i]; f.pts = f.pts.map(T); f.cen = T(f.cen); const n = f.n; f.n = [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c]; }
}

/* ---------- camera & projection ---------- */
const NEAR = .06;
function camK(c) { const k = Object.assign({ roll: 0, f: 1.15 }, c); k.cy = Math.cos(k.yaw); k.sy = Math.sin(k.yaw); k.cp = Math.cos(k.pitch); k.sp = Math.sin(k.pitch); k.F = k.f * H; return k; }
function tr(k, X, Y, Z) { const dx = X - k.x, dy = Y - k.y, dz = Z - k.z, x1 = dx * k.cy - dz * k.sy, z1 = dx * k.sy + dz * k.cy; return [x1, dy * k.cp - z1 * k.sp, dy * k.sp + z1 * k.cp]; }
const pj = (k, p) => [W / 2 + p[0] / p[2] * k.F, H / 2 - p[1] / p[2] * k.F];
function clipN(ps) {
  const out = [];
  for (let i = 0; i < ps.length; i++) {
    const a = ps[i], b = ps[(i + 1) % ps.length], ai = a[2] >= NEAR, bi = b[2] >= NEAR;
    if (ai) out.push(a);
    if (ai !== bi) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); }
  }
  return out;
}
function look(c, T) { const dx = T[0] - c.x, dy = T[1] - c.y, dz = T[2] - c.z; c.yaw = Math.atan2(dx, dz); c.pitch = Math.atan2(dy, Math.hypot(dx, dz)); c.roll = c.roll || 0; return c; }

/* ---------- sprites ---------- */
const fc = (c, fg, sc) => fg > 0 && sc.fog ? mix(c, sc.fog, fg) : c;
const SP = {
  softbox(c, x, y, s) { c.strokeStyle = 'rgba(20,20,24,.85)'; c.lineWidth = Math.max(.6, .05 * s); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 2.1 * s); c.stroke(); c.fillStyle = 'rgba(255,250,240,.95)'; c.fillRect(x - .45 * s, y - 2.9 * s, .9 * s, .8 * s); },
  lamp(c, x, y, s, o, fg, sc) { c.strokeStyle = css(fc([40, 40, 46], fg, sc)); c.lineWidth = Math.max(.5, .07 * s); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 3 * s); c.stroke(); if (sc.night) { c.fillStyle = 'rgba(255,210,140,.22)'; c.beginPath(); c.arc(x, y - 3 * s, .7 * s, 0, TAU); c.fill(); } c.fillStyle = sc.night ? '#ffe2a8' : css(fc([220, 220, 210], fg, sc)); c.beginPath(); c.arc(x, y - 3 * s, .14 * s, 0, TAU); c.fill(); },
  tree(c, x, y, s, o, fg, sc) { c.fillStyle = css(fc([78, 56, 40], fg, sc)); c.fillRect(x - .08 * s, y - 1 * s, .16 * s, 1 * s); c.fillStyle = css(fc(o.col || [48, 96, 62], fg, sc)); c.beginPath(); if (o.pine) { c.moveTo(x, y - 3.6 * s); c.lineTo(x + .85 * s, y - .6 * s); c.lineTo(x - .85 * s, y - .6 * s); } else { c.arc(x, y - 1.8 * s, .75 * s, 0, TAU); c.arc(x - .45 * s, y - 1.3 * s, .5 * s, 0, TAU); c.arc(x + .45 * s, y - 1.35 * s, .5 * s, 0, TAU); } c.fill(); },
  plant(c, x, y, s) { c.fillStyle = '#c9b49a'; c.fillRect(x - .2 * s, y - .45 * s, .4 * s, .45 * s); c.fillStyle = '#3f7a4e'; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(x + (i - 2) * .14 * s, y - (.8 + (i % 2) * .25) * s, .1 * s, .4 * s, (i - 2) * .35, 0, TAU); c.fill(); } },
  pendant(c, x, y, s, o, fg, sc) { c.strokeStyle = 'rgba(30,30,30,.7)'; c.lineWidth = Math.max(.4, .02 * s); c.beginPath(); c.moveTo(x, y - 1.2 * s); c.lineTo(x, y); c.stroke(); c.fillStyle = 'rgba(255,210,150,.25)'; c.beginPath(); c.arc(x, y + .1 * s, .5 * s, 0, TAU); c.fill(); c.fillStyle = '#ffd59a'; c.beginPath(); c.arc(x, y + .1 * s, .12 * s, 0, TAU); c.fill(); },
  sun(c, x, y, s, o) { const r = o.r || 16, g = c.createRadialGradient(x, y, 0, x, y, r * 4); g.addColorStop(0, css(o.col || [255, 236, 190], .9)); g.addColorStop(.25, css(o.col || [255, 200, 140], .35)); g.addColorStop(1, 'rgba(255,190,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 4, 0, TAU); c.fill(); c.fillStyle = css(o.core || [255, 246, 220]); c.beginPath(); c.arc(x, y, r * .55, 0, TAU); c.fill(); },
  drop(c, x, y, s, o) { const r = Math.max(.6, o.r * s); c.fillStyle = `rgba(190,230,255,${o.a ?? .85})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(x - r * .3, y - r * .3, r * .35, 0, TAU); c.fill(); },
  dot(c, x, y, s, o) { const r = Math.max(.6, o.r * s); c.fillStyle = css(o.col, o.a ?? 1); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); },
  spark(c, x, y, s, o) { const r = Math.max(1.2, o.r * s) * (.6 + .4 * Math.sin(NOW * 5 + o.ph)); c.fillStyle = css(o.col || [255, 240, 200]); c.beginPath(); c.moveTo(x, y - r * 2); c.lineTo(x + r * .4, y - r * .4); c.lineTo(x + r * 2, y); c.lineTo(x + r * .4, y + r * .4); c.lineTo(x, y + r * 2); c.lineTo(x - r * .4, y + r * .4); c.lineTo(x - r * 2, y); c.lineTo(x - r * .4, y - r * .4); c.fill(); },
  puff(c, x, y, s, o) { c.fillStyle = css(o.col || [235, 235, 240], o.a ?? .12); c.beginPath(); c.arc(x, y, o.r * s, 0, TAU); c.fill(); },
  shadow(c, x, y, s, o) { c.fillStyle = `rgba(0,0,0,${o.a ?? .25})`; c.beginPath(); c.ellipse(x, y, o.r * s, o.r * s * .28, 0, 0, TAU); c.fill(); },
  steam(c, x, y, s) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(.8, .05 * s); for (let i = 0; i < 3; i++) { c.beginPath(); for (let j = 0; j <= 12; j++) { const q = j / 12, yy = y - q * 1.1 * s, xx = x + (i - 1) * .16 * s + Math.sin(q * 6 + NOW * 2.2 + i * 2) * .08 * s * (1 + q); j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); } },
  ring(c, x, y, s, o, fg, sc, k) { const r = .26 * s, cy = y - .3 * s, sx = Math.max(.12, Math.abs(Math.cos(k.yaw - (o.ry || 0)))); c.lineWidth = Math.max(1, .07 * s); c.strokeStyle = '#d9b25e'; c.beginPath(); c.ellipse(x, cy, r * sx, r, 0, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,240,200,.8)'; c.lineWidth = Math.max(.5, .025 * s); c.beginPath(); c.ellipse(x, cy, r * sx, r, 0, PI * 1.1, PI * 1.6); c.stroke(); c.fillStyle = '#eaf6ff'; c.beginPath(); c.moveTo(x, cy - r - .16 * s); c.lineTo(x + .1 * s, cy - r - .06 * s); c.lineTo(x, cy - r + .02 * s); c.lineTo(x - .1 * s, cy - r - .06 * s); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x - .02 * s, cy - r - .09 * s, .025 * s, 0, TAU); c.fill(); },
  person(c, x, y, s, o, fg, sc, k) {
    const t = NOW * (o.spd || 1) + (o.ph || 0), sw = o.walk ? Math.sin(t * 7) * .16 : 0, jy = (o.jy || 0) * s;
    y -= jy;
    const top = fc(o.top, fg, sc), leg = fc(o.leg, fg, sc), skin = fc(o.skin, fg, sc), hair = fc(o.hair, fg, sc);
    c.lineCap = 'round';
    if (o.sit) { c.strokeStyle = css(leg); c.lineWidth = .16 * s; c.beginPath(); c.moveTo(x - .32 * s, y - .08 * s); c.lineTo(x + .32 * s, y - .08 * s); c.stroke(); y += .5 * s; }
    else { c.strokeStyle = css(leg); c.lineWidth = .15 * s; c.beginPath(); c.moveTo(x - .09 * s, y - .92 * s); c.lineTo(x - .09 * s + sw * s, y - .04 * s); c.moveTo(x + .09 * s, y - .92 * s); c.lineTo(x + .09 * s - sw * s, y - .04 * s); c.stroke(); }
    if (o.long && !o.back) { c.fillStyle = css(hair); c.fillRect(x - .14 * s, y - 1.68 * s, .28 * s, .34 * s); }
    c.fillStyle = css(top); c.beginPath();
    if (o.dress) { c.moveTo(x - .19 * s, y - 1.46 * s); c.lineTo(x + .19 * s, y - 1.46 * s); c.lineTo(x + .4 * s, y - .22 * s); c.lineTo(x - .4 * s, y - .22 * s); }
    else { c.moveTo(x - .23 * s, y - 1.46 * s); c.lineTo(x + .23 * s, y - 1.46 * s); c.lineTo(x + .18 * s, y - .86 * s); c.lineTo(x - .18 * s, y - .86 * s); }
    c.closePath(); c.fill();
    c.strokeStyle = css(o.dress ? skin : top); c.lineWidth = .1 * s; c.beginPath();
    if (o.up) { c.moveTo(x - .2 * s, y - 1.42 * s); c.lineTo(x - .3 * s, y - 2.05 * s); c.moveTo(x + .2 * s, y - 1.42 * s); c.lineTo(x + .3 * s, y - 2.05 * s); }
    else { c.moveTo(x - .22 * s, y - 1.42 * s); c.lineTo(x - .27 * s - sw * .5 * s, y - .95 * s); c.moveTo(x + .22 * s, y - 1.42 * s); c.lineTo(x + .27 * s + sw * .5 * s, y - .95 * s); }
    c.stroke();
    c.fillStyle = css(skin); c.beginPath(); c.arc(x, y - 1.63 * s, .12 * s, 0, TAU); c.fill();
    c.fillStyle = css(hair); c.beginPath(); if (o.back) c.arc(x, y - 1.63 * s, .127 * s, 0, TAU); else c.arc(x, y - 1.66 * s, .127 * s, PI, TAU); c.fill();
    if (o.long && o.back) c.fillRect(x - .14 * s, y - 1.66 * s, .28 * s, .34 * s);
  },
  dish(c, x, y, s, o) { c.fillStyle = css(o.col); c.beginPath(); c.ellipse(x, y, o.r * s, o.r * s * .45, 0, 0, TAU); c.fill(); },
  crowd(c, x, y, s, o, fg, sc) { for (let i = 0; i < 6; i++) { c.fillStyle = css(fc(hsl(R(i + o.ph) * 360, 20, 30), fg, sc)); c.beginPath(); c.arc(x + (i - 2.5) * .5 * s, y - .9 * s, .17 * s, 0, TAU); c.fill(); c.fillRect(x + (i - 2.5) * .5 * s - .18 * s, y - .75 * s, .36 * s, .75 * s); } },
  cloud(c, x, y, s, o) { c.fillStyle = `rgba(255,255,255,${o.a ?? .7})`; c.beginPath(); c.ellipse(x, y, 3 * s, 1 * s, 0, 0, TAU); c.ellipse(x + 1.6 * s, y - .5 * s, 2 * s, 1 * s, 0, 0, TAU); c.fill(); },
  post(c, x, y, s, o, fg, sc) { c.fillStyle = css(fc([235, 235, 230], fg, sc)); c.fillRect(x - .06 * s, y - .9 * s, .12 * s, .9 * s); c.fillStyle = '#e8402f'; c.fillRect(x - .06 * s, y - .85 * s, .12 * s, .12 * s); }
};

/* ---------- worlds (static parts cached) ---------- */
const WB = {
  studio(o) {
    const h = o.hue ?? 30, dk = o.dark, F = [], S = [];
    cyl(F, 0, 0, 0, .95, .95, .5, dk ? hsl(h, 10, 18) : hsl(h, 12, 74), {}, 20);
    S.push({ p: [-3.3, 0, 2.4], d: SP.softbox }, { p: [3.3, 0, 2.4], d: SP.softbox });
    return { sky: dk ? [hsl(h, 25, 5), hsl(h, 30, 16)] : [hsl(h, 30, 16), hsl(h, 36, 38)], gnd: dk ? [hsl(h, 20, 13), hsl(h, 20, 4)] : [hsl(h, 28, 32), hsl(h, 24, 10)], fog: dk ? hsl(h, 25, 10) : hsl(h, 32, 30), fogD: [7, 26], F, S, grid: { a: .07, x: [-10, 10], z: [-12, 14], st: 1 }, y0: .5 };
  },
  void(o) {
    const h = o.hue ?? 210;
    return { sky: [hsl(h, 40, 5), hsl(h, 45, 14)], gnd: [hsl(h, 40, 10), hsl(h, 40, 3)], fog: hsl(h, 40, 8), fogD: [6, 22], F: [], S: [], grid: { a: .16, c: hsl(h, 80, 65), x: [-12, 12], z: [-12, 16], st: 1 }, y0: 0 };
  },
  city(o) {
    const F = [], S = [], n = o.tod === 'night', dk = o.tod === 'dusk';
    flat(F, -3, 3, -70, 24, 0, n ? [30, 32, 42] : [74, 76, 84]);
    flat(F, -6.5, -3, -70, 24, .02, n ? [48, 46, 58] : [150, 144, 138]);
    flat(F, 3, 6.5, -70, 24, .02, n ? [48, 46, 58] : [150, 144, 138]);
    for (let z = -66; z < 22; z += 6) flat(F, -.08, .08, z, z + 2.5, .01, n ? [210, 200, 160] : [235, 230, 210]);
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
      const z = -64 + i * 7.6, w = 3 + R(i * 3 + s) * 3, ht = 4 + R(i * 7 + s * 5) * 13, d = 6.6;
      const c = n ? hsl(235 + R(i) * 40, 18, 12 + R(i + 1) * 8) : dk ? hsl(260 + R(i) * 50, 14, 30 + R(i + 4) * 14) : hsl(20 + R(i * 2 + s) * 30, 14, 52 + R(i + 4) * 22);
      box(F, s * (6.5 + w / 2), 0, z, w, ht, d, c);
      const xw = s * 6.48, wc = n ? hsl(40 + R(i * 9) * 160, 80, 62) : dk ? [255, 196, 140] : [150, 180, 205];
      for (let j = 0; j < Math.min(4, ht / 3 | 0); j++) quad(F, [[xw, 1.4 + j * 2.8, z - d / 2 + .5], [xw, 1.4 + j * 2.8, z + d / 2 - .5], [xw, 2.4 + j * 2.8, z + d / 2 - .5], [xw, 2.4 + j * 2.8, z - d / 2 + .5]], wc, { glow: n || dk ? 1 : 0 });
      if (n && i % 3 === 0) quad(F, [[xw, 2.2, z - 1.2], [xw, 2.2, z + 1.2], [xw, 3, z + 1.2], [xw, 3, z - 1.2]], hsl(R(i + s) * 360, 90, 60), { glow: 1 });
    }
    for (let z = -60; z < 20; z += 9) S.push({ p: [-3.4, 0, z], d: SP.lamp }, { p: [3.4, 0, z + 4.5], d: SP.lamp });
    const sky = n ? [[6, 8, 24], [46, 30, 70]] : dk ? [[54, 46, 104], [250, 150, 112]] : [[86, 148, 218], [204, 226, 244]];
    return { sky, gnd: n ? [[30, 30, 40], [14, 14, 20]] : [[100, 100, 106], [60, 60, 66]], fog: n ? [24, 18, 44] : dk ? [214, 140, 130] : [196, 214, 232], fogD: [18, 70], F, S, night: n, y0: 0 };
  },
  nature(o) {
    const F = [], S = [], g = o.tod === 'golden', dw = o.tod === 'dawn';
    const mc = g ? [120, 88, 110] : dw ? [130, 140, 160] : [96, 120, 140];
    for (let i = 0; i < 9; i++) { const x = -90 + i * 22 + R(i) * 10, z = 70 + R(i + 3) * 40, hh = 14 + R(i + 5) * 22, w = 22 + R(i + 9) * 14; quad(F, [[x - w, 0, z], [x + w, 0, z], [x, hh, z]], mix(mc, [255, 255, 255], R(i + 2) * .15)); }
    for (let i = 0; i < 46; i++) { const x = (R(i * 5) - .5) * 60, z = -20 + R(i * 7 + 1) * 70; if (Math.abs(x) < 3 && z < 8) continue; S.push({ p: [x, 0, z], d: SP.tree, pine: o.pine || R(i) > .5, col: dw ? [60, 92, 84] : [44 + R(i) * 20, 90 + R(i + 1) * 20, 58] }); }
    S.push({ p: [-60, g ? 14 : 40, 240], d: SP.sun, col: g ? [255, 190, 120] : [255, 240, 210], r: g ? 20 : 12, zb: 1e4 });
    if (!g) S.push({ p: [40, 34, 200], d: SP.cloud, zb: 1e4 }, { p: [-30, 40, 220], d: SP.cloud, zb: 1e4 });
    const sky = g ? [[70, 70, 130], [255, 176, 120]] : dw ? [[120, 140, 180], [236, 210, 200]] : [[90, 160, 230], [210, 234, 248]];
    return { sky, gnd: g ? [[150, 120, 70], [70, 70, 40]] : dw ? [[120, 140, 120], [60, 80, 64]] : [[120, 160, 90], [60, 100, 52]], fog: g ? [240, 170, 130] : dw ? [220, 214, 214] : [190, 214, 230], fogD: [10, 90], F, S, y0: 0 };
  },
  room(o) {
    const F = [], S = [], v = o.var || 'light';
    const P = { light: [[236, 230, 220], [190, 160, 120], [170, 210, 240]], warm: [[120, 80, 60], [90, 60, 40], [255, 190, 120]], night: [[60, 58, 70], [80, 64, 52], [40, 50, 110]], gym: [[52, 54, 60], [40, 40, 44], [200, 210, 220]], red: [[90, 30, 34], [60, 26, 28], [255, 70, 60]], sauna: [[170, 110, 60], [130, 84, 50], [255, 170, 90]], spa: [[214, 222, 220], [170, 176, 170], [190, 230, 236]], office: [[210, 212, 214], [120, 120, 126], [180, 214, 240]] }[v] || [[236, 230, 220], [190, 160, 120], [170, 210, 240]];
    const [wall, floor, win] = P;
    flat(F, -6, 6, -12, 6, 0, floor);
    for (let x = -6; x < 6; x += 1.2) flat(F, x, x + .03, -12, 6, .005, mul(floor, .8));
    quad(F, [[-6, 0, 6], [6, 0, 6], [6, 3.3, 6], [-6, 3.3, 6]], wall);
    quad(F, [[-6, 0, -12], [-6, 0, 6], [-6, 3.3, 6], [-6, 3.3, -12]], mul(wall, .92));
    quad(F, [[6, 0, -12], [6, 0, 6], [6, 3.3, 6], [6, 3.3, -12]], mul(wall, .86));
    quad(F, [[-6, 3.3, -12], [6, 3.3, -12], [6, 3.3, 6], [-6, 3.3, 6]], mul(wall, 1.05));
    quad(F, [[-2.6, .9, 5.97], [2.6, .9, 5.97], [2.6, 2.8, 5.97], [-2.6, 2.8, 5.97]], win, { glow: 1 });
    if (v === 'night') for (let i = 0; i < 14; i++) { const x = -2.4 + R(i) * 4.6, h = .1 + R(i + 3) * 1; quad(F, [[x, .9, 5.95], [x + .3, .9, 5.95], [x + .3, .9 + h, 5.95], [x, .9 + h, 5.95]], [20, 24, 50], { glow: 1 }); }
    if (v === 'gym') { box(F, -3.5, 0, 3, 1.6, .5, .6, [30, 30, 34]); cyl(F, -4.6, .9, 3, .35, .35, .08, [20, 20, 20], {}, 12, 'x'); cyl(F, 2.6, .9, 3, .35, .35, .08, [20, 20, 20], {}, 12, 'x'); box(F, 4, 0, 4, 1, 1.8, .4, [60, 60, 66]); }
    else if (v === 'sauna') { box(F, 0, 0, 4.6, 10, .5, 1.4, mul(floor, 1.1)); box(F, 0, .9, 5.4, 10, .45, .9, mul(floor, 1.15)); }
    else if (v === 'red') { box(F, 0, 0, 5.3, 2.2, 2.9, .2, [50, 20, 22]); quad(F, [[-1, .1, 5.18], [1, .1, 5.18], [1, 2.8, 5.18], [-1, 2.8, 5.18]], [255, 60, 50], { glow: 1 }); }
    else { box(F, 0, 0, 4.4, 3.6, .45, 1.1, v === 'warm' ? [140, 60, 50] : [120, 130, 150]); box(F, 0, .45, 4.85, 3.6, .55, .25, v === 'warm' ? [130, 56, 46] : [110, 120, 140]); flat(F, -2.2, 2.2, 1, 3.8, .01, v === 'warm' ? [160, 110, 70] : [200, 196, 186]); }
    S.push({ p: [-4.6, 0, 4.6], d: SP.plant }, { p: [4.4, 0, 4.8], d: SP.plant }, { p: [0, 2.6, 2.2], d: SP.pendant });
    return { sky: [mul(wall, .9), mul(wall, 1.05)], gnd: [mul(floor, .9), mul(floor, .6)], fog: null, F, S, y0: 0, amb: v === 'red' ? .55 : .45 };
  },
  table(o) {
    const F = [], S = [], h = o.hue ?? 28;
    const wood = hsl(h, 38, 30);
    box(F, 0, -.14, .4, 6, .14, 4.2, wood);
    for (let x = -3; x < 3; x += .55) flat(F, x, x + .02, -1.7, 2.5, .002, mul(wood, .7));
    quad(F, [[-8, -3, 3], [8, -3, 3], [8, 4, 3], [-8, 4, 3]], hsl(h + 10, 22, 70));
    box(F, -2.2, 1.5, 2.8, 2, .06, .35, hsl(h, 30, 40)); box(F, 2.4, 1.1, 2.8, 2, .06, .35, hsl(h, 30, 40));
    S.push({ p: [-1.9, 1.56, 2.8], d: SP.plant }, { p: [2.2, 1.16, 2.8], d: SP.dish, col: [230, 224, 214], r: .3 });
    return { sky: [hsl(h + 10, 20, 58), hsl(h + 10, 24, 72)], gnd: [hsl(h, 20, 20), hsl(h, 20, 10)], fog: null, F, S, y0: 0 };
  },
  spa(o) {
    const F = [], S = [];
    flat(F, -7, 7, -10, 8, 0, [210, 214, 210]);
    for (let x = -7; x < 7; x += 1) flat(F, x, x + .02, -10, 8, .004, [180, 186, 182]);
    flat(F, -6, 6, 3, 6.5, .01, [90, 200, 214], { glow: 1 });
    quad(F, [[-7, 0, 8], [7, 0, 8], [7, 3.4, 8], [-7, 3.4, 8]], [200, 190, 172]);
    for (let x = -6.5; x < 7; x += .5) quad(F, [[x, 0, 7.95], [x + .3, 0, 7.95], [x + .3, 3.4, 7.95], [x, 3.4, 7.95]], [176, 140, 100]);
    S.push({ p: [-5, 0, 2], d: SP.plant }, { p: [5, 0, 2.6], d: SP.plant });
    return { sky: [[214, 210, 200], [236, 232, 224]], gnd: [[200, 204, 200], [150, 156, 152]], fog: null, F, S, y0: 0 };
  },
  runway(o) {
    const F = [], S = [];
    box(F, 0, 0, -3, 2.4, .5, 26, [230, 230, 236]);
    for (let z = -14; z < 10; z += 2.2) S.push({ p: [-3.6, 0, z], d: SP.crowd, ph: z }, { p: [3.6, 0, z + 1], d: SP.crowd, ph: z + 9 });
    for (let z = -12; z < 10; z += 4) S.push({ p: [0, 5, z], d: SP.pendant });
    return { sky: [[10, 10, 14], [40, 36, 46]], gnd: [[26, 24, 30], [8, 8, 10]], fog: [20, 18, 26], fogD: [8, 30], F, S, y0: .5, night: 1 };
  },
  clear(o) { return { sky: null, gnd: null, fog: null, F: [], S: [], y0: .5 }; },
  road(o) {
    const F = [], S = [], n = o.tod === 'night';
    flat(F, -200, 200, -2.2, 2.2, 0, n ? [28, 28, 34] : [64, 64, 70]);
    for (let x = -200; x < 200; x += 4) flat(F, x, x + 2, -.06, .06, .01, [236, 220, 150]);
    for (let x = -120; x < 120; x += 6) S.push({ p: [x, 0, -2.6], d: SP.post }, { p: [x + 3, 0, 2.6], d: SP.post });
    for (let i = 0; i < 9; i++) { const x = -160 + i * 40 + R(i) * 20, z = 60 + R(i + 3) * 30, hh = 10 + R(i + 5) * 18, w = 24 + R(i + 9) * 14; quad(F, [[x - w, 0, z], [x + w, 0, z], [x, hh, z]], n ? [30, 30, 54] : [176, 120, 92]); }
    const sky = n ? [[8, 10, 26], [40, 40, 80]] : [[120, 170, 220], [250, 210, 170]];
    return { sky, gnd: n ? [[40, 36, 40], [18, 16, 18]] : [[214, 170, 120], [160, 110, 70]], fog: n ? [30, 30, 60] : [244, 204, 170], fogD: [20, 100], F, S, y0: 0, night: n };
  }
};
const STAT = new Map();
function world(id, sp) { const key = id + '|' + (sp.tod || '') + '|' + (sp.hue ?? '') + '|' + (sp.var || '') + '|' + (sp.dark ? 1 : 0); let w = STAT.get(key); if (!w) { w = (WB[id] || WB.studio)(sp); STAT.set(key, w); } return w; }

/* ---------- subjects ---------- */
const MACH = {
  device: [['c', 0, 0, 0, .55, .55, .14, '#2b2e34', 0, 0, 0], ['c', 0, .14, 0, .5, .5, .06, '#c8a258', 0, .35, 0], ['c', 0, .2, 0, .42, .42, .3, '#5d6b7c', 0, .7, 0], ['c', 0, .5, 0, .22, .22, .2, '!#7fd1ff', 0, 1.05, 0], ['c', 0, .7, 0, .48, .44, .1, '#d9dde3', 0, 1.4, 0], ['c', 0, .8, 0, .44, .16, .16, '#1d2025', 0, 1.75, 0]],
  drone: [['b', 0, .1, 0, .55, .16, .55, '#2a2d33', 0, 0, 0], ['b', 0, .26, 0, .38, .1, .38, '#d24b3a', 0, .5, 0], ['b', 0, .14, 0, 1.6, .06, .1, '#3b3f47', 0, .25, 0], ['b', 0, .14, 0, .1, .06, 1.6, '#3b3f47', 0, .25, 0], ['c', .8, .2, 0, .32, .32, .02, '#9aa3ad', .6, .6, 0], ['c', -.8, .2, 0, .32, .32, .02, '#9aa3ad', -.6, .6, 0], ['c', 0, .2, .8, .32, .32, .02, '#9aa3ad', 0, .6, .6], ['c', 0, .2, -.8, .32, .32, .02, '#9aa3ad', 0, .6, -.6], ['c', 0, -.05, -.2, .12, .12, .15, '!#5fd3ff', 0, -.3, -.4]],
  engine: [['b', 0, 0, 0, 1.1, .5, .7, '#4a4f57', 0, 0, 0], ['b', 0, .5, 0, 1.1, .35, .55, '#8a929c', 0, .5, 0], ['c', -.38, .55, 0, .11, .11, .4, '#c9ced6', 0, 1, 0], ['c', -.13, .55, 0, .11, .11, .4, '#c9ced6', 0, 1.15, 0], ['c', .13, .55, 0, .11, .11, .4, '#c9ced6', 0, 1.3, 0], ['c', .38, .55, 0, .11, .11, .4, '#c9ced6', 0, 1.45, 0], ['b', 0, .95, 0, 1.15, .18, .6, '#c0392b', 0, 1.9, 0], ['c', -.7, .2, 0, .1, .1, 1.4, '#d4a64a', -.6, 0, 0, 'x']],
  watch: [['c', 0, 0, 0, .45, .45, .1, '#9aa1aa', 0, 0, 0], ['c', 0, .1, 0, .4, .4, .04, '#d4a64a', 0, .3, 0], ['c', .15, .14, .05, .14, .14, .04, '#e0b860', .2, .6, .1], ['c', -.12, .14, -.08, .1, .1, .04, '#c79a3e', -.2, .7, -.1], ['c', 0, .18, 0, .38, .38, .03, '#14161a', 0, 1, 0], ['c', 0, .21, 0, .36, .36, .02, '!#7fe0c8', 0, 1.25, 0], ['c', 0, .23, 0, .42, .42, .04, '#e8f4ff', 0, 1.55, 0]],
  phone: [['b', 0, 0, 0, .7, .04, 1.3, '#202328', 0, 0, 0], ['b', 0, .04, 0, .55, .05, .6, '#3d4a5a', 0, .35, 0], ['b', 0, .09, .1, .6, .03, 1.1, '#2e7d4f', 0, .7, 0], ['b', 0, .12, 0, .72, .05, 1.32, '#a8afb8', 0, 1.05, 0], ['b', 0, .17, 0, .68, .02, 1.26, '!#5b8cff', 0, 1.4, 0]],
  lens: [['c', 0, .4, -.6, .4, .4, .3, '#1c1e22', 0, 0, 0, 'z'], ['c', 0, .4, -.3, .38, .38, .2, '#2b2e34', 0, 0, .4, 'z'], ['c', 0, .4, -.1, .3, .3, .05, '!#9fd8ff', 0, 0, .8, 'z'], ['c', 0, .4, -.05, .36, .36, .25, '#3a3e46', 0, 0, 1.2, 'z'], ['c', 0, .4, .2, .28, .28, .05, '!#c9b8ff', 0, 0, 1.6, 'z'], ['c', 0, .4, .25, .4, .4, .12, '#cc3333', 0, 0, 2, 'z']],
  headphones: [['c', -.5, .5, 0, .26, .26, .14, '#1f2126', -.5, 0, 0, 'x'], ['c', -.36, .5, 0, .2, .2, .04, '!#9a7cff', -.25, 0, 0, 'x'], ['c', .36, .5, 0, .26, .26, .14, '#1f2126', .5, 0, 0, 'x'], ['c', .32, .5, 0, .2, .2, .04, '!#9a7cff', .25, 0, 0, 'x'], ['b', 0, 1.12, 0, .9, .08, .16, '#2c2f36', 0, .6, 0], ['b', -.5, .78, 0, .08, .36, .12, '#8b9099', -.3, .3, 0], ['b', .5, .78, 0, .08, .36, .12, '#8b9099', .3, .3, 0]],
  sneaker: [['b', 0, 0, 0, 1.05, .05, .4, '#ff6a2b', 0, 0, 0], ['b', 0, .05, 0, 1, .1, .38, '#f2f2ee', 0, .35, 0], ['b', .1, .15, 0, .72, .26, .34, '#3a6df0', 0, .7, 0], ['b', -.32, .15, 0, .34, .14, .32, '#3a6df0', -.2, .7, 0], ['b', .05, .41, 0, .4, .04, .2, '#f5f5f5', 0, 1.05, 0]],
  burger: [['c', 0, 0, 0, .5, .5, .14, '#d4914e', 0, 0, 0], ['c', 0, .14, 0, .54, .54, .12, '#5a321e', 0, .3, 0], ['b', 0, .26, 0, .95, .03, .95, '#f6c443', 0, .55, 0], ['c', 0, .29, 0, .56, .56, .04, '#4fa84a', 0, .8, 0], ['c', 0, .33, 0, .5, .5, .06, '#d8463a', 0, 1.05, 0], ['c', 0, .39, 0, .5, .28, .32, '#dc9a55', 0, 1.35, 0]],
  jar: [['c', 0, 0, 0, .42, .42, .32, '#eef0f2', 0, 0, 0], ['c', 0, .32, 0, .38, .38, .03, '!#fbf6ee', 0, .4, 0], ['c', 0, .35, 0, .44, .44, .14, '#c0c6cd', 0, .85, 0]]
};
function mach(F, v, y0, e) {
  for (const p of MACH[v] || MACH.device) {
    const [t, x, y, z, a, b, c, col, ex, ey, ez, ax] = p, gl = col[0] === '!', cc = gl ? col.slice(1) : col, o = gl ? { glow: 1 } : {};
    const X = x + ex * e, Y = y0 + y + ey * e, Z = z + ez * e;
    if (t === 'b') box(F, X, Y, Z, a, b, c, cc, o); else cyl(F, X, Y, Z, a, b, c, cc, o, ax ? 10 : 14, ax || 'y');
  }
}
const LOOK = {
  def: { top: [214, 92, 70], leg: [40, 44, 60], skin: [176, 122, 92], hair: [30, 22, 20] },
  street: { top: [120, 130, 110], leg: [70, 70, 60], skin: [176, 122, 92], hair: [24, 20, 20] },
  saree: { top: [176, 30, 46], leg: [176, 30, 46], skin: [170, 116, 88], hair: [20, 16, 14], dress: 1, long: 1 },
  gown: { top: [20, 120, 84], leg: [20, 120, 84], skin: [210, 160, 130], hair: [60, 36, 24], dress: 1, long: 1 },
  linen: { top: [244, 240, 230], leg: [232, 226, 214], skin: [180, 126, 96], hair: [40, 30, 24] },
  leather: { top: [26, 26, 30], leg: [40, 44, 64], skin: [190, 140, 110], hair: [16, 14, 14] },
  sport: { top: [40, 170, 190], leg: [30, 30, 40], skin: [176, 122, 92], hair: [24, 18, 16], long: 1 },
  bridal: { top: [240, 226, 200], leg: [240, 226, 200], skin: [184, 130, 100], hair: [18, 14, 12], dress: 1, long: 1 },
  suit: { top: [34, 44, 80], leg: [34, 44, 80], skin: [170, 120, 92], hair: [20, 18, 18] },
  coat: { top: [110, 80, 60], leg: [40, 36, 40], skin: [180, 130, 100], hair: [24, 20, 18] },
  white: { top: [236, 236, 236], leg: [200, 200, 206], skin: [180, 126, 96], hair: [24, 20, 18], long: 1 },
  dark: { top: [16, 16, 18], leg: [16, 16, 18], skin: [16, 16, 18], hair: [16, 16, 18] }
};
const SUB = {
  none() {},
  perfume(F, S, o) { const y = o.y0, h = o.hue; box(F, 0, y, 0, .62, .7, .4, hsl(h, 45, 72), { a: .88 }); box(F, 0, y + .12, -.205, .34, .22, .012, [246, 238, 228]); cyl(F, 0, y + .7, 0, .07, .07, .08, [200, 170, 110], {}, 10); cyl(F, 0, y + .78, 0, .16, .16, .26, [214, 176, 96]); return .9; },
  serum(F, S, o) { const y = o.y0; cyl(F, 0, y, 0, .2, .2, .62, [178, 98, 38], { a: .93 }, 14); cyl(F, 0, y + .16, 0, .206, .206, .24, hsl(o.hue, 20, 92), { bot: false }, 14); cyl(F, 0, y + .62, 0, .2, .08, .08, [150, 80, 30]); cyl(F, 0, y + .7, 0, .09, .09, .14, [24, 24, 26]); cyl(F, 0, y + .84, 0, .08, .05, .22, [34, 34, 38]); return 1.05; },
  bottle(F, S, o) { const y = o.y0; cyl(F, 0, y, 0, .28, .28, .6, hsl(o.hue, 10, 94), {}, 16); cyl(F, 0, y + .14, 0, .285, .285, .3, hsl(o.hue, 60, 45), { bot: false }, 16); cyl(F, 0, y + .6, 0, .28, .2, .06, hsl(o.hue, 10, 90), {}, 16); cyl(F, 0, y + .66, 0, .21, .21, .14, [40, 40, 44], {}, 16); return .8; },
  can(F, S, o) { const y = o.y0; cyl(F, 0, y, 0, .23, .24, .78, hsl(o.hue, 70, 42), {}, 16); cyl(F, 0, y + .25, 0, .245, .245, .22, hsl(o.hue + 40, 80, 60), { bot: false }, 16); cyl(F, 0, y + .78, 0, .24, .2, .05, [200, 204, 210], {}, 16); return .83; },
  jar(F, S, o) { mach(F, 'jar', o.y0, o.e || 0); return .5; },
  lipstick(F, S, o) { const y = o.y0; cyl(F, 0, y, 0, .11, .11, .38, [214, 176, 96], {}, 14); cyl(F, 0, y + .38, 0, .085, .085, .1, [230, 196, 120], {}, 14); cyl(F, 0, y + .48, 0, .072, .035, .2, hsl(o.hue, 70, 38), {}, 14); return .7; },
  sneaker(F, S, o) { mach(F, 'sneaker', o.y0, o.e || 0); return .45; },
  watch(F, S, o) { const y = o.y0 + .55; box(F, 0, o.y0, .02, .3, .4, .07, [40, 40, 44]); box(F, 0, y + .26, .02, .3, .42, .07, [40, 40, 44]); cyl(F, 0, y, -.08, .3, .3, .16, [180, 186, 194], {}, 16, 'z'); cyl(F, 0, y, -.09, .25, .25, .02, hsl(o.hue, 70, 55), { glow: 1 }, 16, 'z'); return .95; },
  phone(F, S, o) { const y = o.y0; box(F, 0, y, 0, .52, 1.05, .06, [28, 28, 32]); face(F, [[-.23, y + .05, -.032], [.23, y + .05, -.032], [.23, y + 1, -.032], [-.23, y + 1, -.032]], hsl(o.hue, 70, 58), [0, y + .5, 0], { glow: 1 }); return 1.05; },
  headphones(F, S, o) { mach(F, 'headphones', o.y0, o.e || 0); return 1.2; },
  ring(F, S, o) { S.push({ p: [0, o.y0, 0], d: SP.ring }); return .6; },
  cup(F, S, o) { const y = o.y0; cyl(F, 0, y, 0, .42, .44, .03, [240, 238, 232], {}, 18); cyl(F, 0, y + .03, 0, .2, .27, .3, [244, 242, 236], { top: [120, 74, 44] }, 16); box(F, .31, y + .1, 0, .1, .16, .05, [240, 238, 232]); if (o.fx !== 'steam') S.push({ p: [0, y + .34, 0], d: SP.steam }); return .35; },
  bowl(F, S, o) { const y = o.y0; cyl(F, 0, y, 0, .3, .6, .32, hsl(o.hue, 25, 80), { top: hsl(o.hue + 10, 60, 50) }, 18); return .35; },
  burger(F, S, o) { mach(F, 'burger', o.y0, o.e || 0); return .7; },
  cake(F, S, o) { const y = o.y0; cyl(F, 0, y, 0, .7, .7, .03, [240, 236, 230], {}, 18); cyl(F, 0, y + .03, 0, .52, .52, .26, [90, 54, 36], {}, 18); cyl(F, 0, y + .29, 0, .53, .53, .05, [236, 220, 200], {}, 18); cyl(F, 0, y + .34, 0, .52, .52, .24, [90, 54, 36], {}, 18); cyl(F, 0, y + .58, 0, .54, .54, .05, [60, 34, 24], {}, 18); return .63; },
  stack(F, S, o) { const y = o.y0; cyl(F, 0, y, 0, .7, .7, .03, [240, 236, 230], {}, 18); for (let i = 0; i < 5; i++) cyl(F, 0, y + .03 + i * .09, 0, .45, .45, .08, [222, 168, 92], {}, 16); cyl(F, 0, y + .48, 0, .46, .46, .02, [150, 80, 20], {}, 16); box(F, 0, y + .5, 0, .16, .07, .16, [250, 230, 150]); return .57; },
  plate(F, S, o) { const y = o.y0; cyl(F, 0, y, 0, .72, .72, .04, [236, 234, 228], {}, 20); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; cyl(F, Math.cos(a) * .38, y + .04, Math.sin(a) * .38, .11, .11, .1, [244, 244, 240], { top: hsl(o.hue + i * 20, 70, 55) }, 10); } return .15; },
  glass(F, S, o) { const y = o.y0; cyl(F, 0, y, 0, .15, .23, .58, [220, 236, 244], { a: .45 }, 14); cyl(F, 0, y + .02, 0, .14, .21, .44, hsl(o.hue, 65, 52), { a: .9 }, 14); box(F, .08, y + .3, 0, .025, .5, .025, [250, 250, 250]); return .6; },
  pizza(F, S, o) { const y = o.y0; cyl(F, 0, y, 0, .7, .7, .05, [214, 160, 92], {}, 20); cyl(F, 0, y + .05, 0, .6, .6, .02, [222, 92, 52], { top: [236, 200, 120] }, 20); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cyl(F, Math.cos(a) * .32, y + .07, Math.sin(a) * .32, .07, .07, .01, [60, 130, 60], {}, 8); } return .08; },
  car(F, S, o) { const y = o.y0, c = hsl(o.hue, 70, 46); box(F, 0, y + .25, 0, 2.2, .42, .95, c); box(F, -.15, y + .67, 0, 1.15, .36, .82, [40, 48, 58]); box(F, -.15, y + 1.03, 0, 1.05, .03, .78, c); for (const x of [-.72, .72]) { cyl(F, x, y + .3, -.55, .3, .3, .16, [22, 22, 24], {}, 10, 'z'); cyl(F, x, y + .3, .39, .3, .3, .16, [22, 22, 24], {}, 10, 'z'); } face(F, [[1.105, y + .45, -.42], [1.105, y + .45, -.2], [1.105, y + .55, -.2], [1.105, y + .55, -.42]], [255, 250, 220], [0, y + .5, 0], { glow: 1 }); face(F, [[1.105, y + .45, .2], [1.105, y + .45, .42], [1.105, y + .55, .42], [1.105, y + .55, .2]], [255, 250, 220], [0, y + .5, 0], { glow: 1 }); face(F, [[-1.105, y + .45, -.42], [-1.105, y + .45, .42], [-1.105, y + .53, .42], [-1.105, y + .53, -.42]], [255, 40, 40], [0, y + .5, 0], { glow: 1 }); return .7; },
  house(F, S, o) {
    const y = o.y0, lit = o.tod === 'golden' || o.tod === 'dusk' || o.tod === 'night', wc = lit ? [255, 200, 130] : [150, 190, 220];
    box(F, -.6, y, 0, 3.4, 2, 2.6, [236, 232, 222]); box(F, 1.6, y, -.2, 1.6, 3.2, 2.2, [64, 64, 70]); box(F, -.6, y + 2, 0, 3.6, .14, 2.8, [50, 50, 56]);
    const g = { glow: lit ? 1 : 0 };
    face(F, [[-2, y + .5, -1.31], [-.9, y + .5, -1.31], [-.9, y + 1.6, -1.31], [-2, y + 1.6, -1.31]], wc, [0, y + 1, 0], g);
    face(F, [[-.4, y, -1.31], [.5, y, -1.31], [.5, y + 1.7, -1.31], [-.4, y + 1.7, -1.31]], lit ? [255, 180, 110] : [110, 80, 60], [0, y + 1, 0], g);
    face(F, [[1.1, y + 1.9, -1.31], [2.1, y + 1.9, -1.31], [2.1, y + 2.9, -1.31], [1.1, y + 2.9, -1.31]], wc, [1.6, y + 1, 0], g);
    flat(F, -2.4, 1, -3.6, -1.9, y + .01, [90, 190, 214], { glow: 1 });
    flat(F, -3.5, 3.5, -4.2, 2.5, y + .005, [196, 190, 180]);
    return 1.6;
  },
  storefront(F, S, o) {
    const y = o.y0, n = o.tod === 'night' || o.tod === 'dusk';
    box(F, 0, y, 1.6, 7.4, 4.4, 3.2, [58, 52, 60]);
    face(F, [[-3.2, y + .4, -.01], [-.9, y + .4, -.01], [-.9, y + 2.7, -.01], [-3.2, y + 2.7, -.01]], [255, 214, 160], [0, y + 2, 1.6], { glow: 1 });
    face(F, [[.9, y + .4, -.01], [3.2, y + .4, -.01], [3.2, y + 2.7, -.01], [.9, y + 2.7, -.01]], [255, 214, 160], [0, y + 2, 1.6], { glow: 1 });
    face(F, [[-.65, y, -.01], [.65, y, -.01], [.65, y + 2.5, -.01], [-.65, y + 2.5, -.01]], [255, 236, 200], [0, y + 2, 1.6], { glow: 1 });
    box(F, 0, y + 3.15, -.12, 3.6, .7, .2, [24, 22, 28]); face(F, [[-1.5, y + 3.3, -.23], [1.5, y + 3.3, -.23], [1.5, y + 3.7, -.23], [-1.5, y + 3.7, -.23]], n ? [255, 110, 90] : [255, 140, 110], [0, y + 3.4, 0], { glow: 1 });
    quad(F, [[-3.6, y + 2.95, 0], [3.6, y + 2.95, 0], [3.6, y + 2.6, -1], [-3.6, y + 2.6, -1]], [180, 60, 54]);
    return 2;
  },
  machine(F, S, o) { mach(F, o.var || 'device', o.y0, o.e || 0); return ({ drone: .4, engine: .9, watch: .3, phone: .2, lens: .8, headphones: 1.2, sneaker: .45, burger: .7, jar: .5 })[o.var] ?? 1; },
  pod(F, S, o) { const y = o.y0; box(F, 0, y, 0, 2.2, .45, .9, [200, 204, 210]); cyl(F, -1.15, y + .85, 0, .52, .52, 2.3, [238, 240, 242], {}, 16, 'x'); face(F, [[-.9, y + 1.32, -.3], [.9, y + 1.32, -.3], [.9, y + 1.32, .3], [-.9, y + 1.32, .3]], [140, 200, 236], [0, y, 0], { glow: 1 }); face(F, [[-1.1, y + .5, -.47], [1.1, y + .5, -.47], [1.1, y + .56, -.47], [-1.1, y + .56, -.47]], [120, 220, 255], [0, y + .5, 0], { glow: 1 }); return 1; },
  tub(F, S, o) { const y = o.y0; box(F, 0, y, 0, 1.9, .82, 1.15, [170, 176, 184]); face(F, [[-.86, y + .8, -.5], [.86, y + .8, -.5], [.86, y + .8, .5], [-.86, y + .8, .5]], [150, 214, 232], [0, y, 0], { glow: 1 }); box(F, 1.25, y, -.2, .5, .3, .5, [150, 156, 164]); return .7; },
  laptop(F, S, o) { const y = o.y0; box(F, 0, y, 0, 1, .04, .7, [180, 184, 190]); quad(F, [[-.5, y + .04, .35], [.5, y + .04, .35], [.5, y + .7, .45], [-.5, y + .7, .45]], [60, 64, 70]); face(F, [[-.45, y + .08, .33], [.45, y + .08, .33], [.45, y + .66, .43], [-.45, y + .66, .43]], hsl(o.hue, 60, 60), [0, y, 1], { glow: 1 }); return .4; },
  box(F, S, o) { const y = o.y0, op = o.open ?? 1; box(F, 0, y, 0, .8, .35, .6, [204, 170, 128]); quad(F, [[-.4, y + .35, .3], [.4, y + .35, .3], [.4, y + .35 + .6 * Math.sin(op * 1.4), .3 - .6 * Math.cos(op * 1.4)], [-.4, y + .35 + .6 * Math.sin(op * 1.4), .3 - .6 * Math.cos(op * 1.4)]], [190, 156, 116]); return .4; },
  person(F, S, o) { S.push(Object.assign({ p: [0, o.y0, 0], d: SP.person }, LOOK[o.look] || LOOK.def, { walk: o.walk, up: o.up, sit: o.sit, back: o.back, jy: o.jy, ph: o.ph || 0 })); return 1; },
  couple(F, S, o) { S.push(Object.assign({ p: [-.4, o.y0, 0], d: SP.person }, LOOK.def), Object.assign({ p: [.4, o.y0, .1], d: SP.person }, LOOK.suit)); return 1; },
  trio(F, S, o) { S.push(Object.assign({ p: [-.8, o.y0, .2], d: SP.person }, LOOK.street), Object.assign({ p: [0, o.y0, 0], d: SP.person }, LOOK.def), Object.assign({ p: [.8, o.y0, .2], d: SP.person }, LOOK.linen)); return 1; }
};
// framing defaults per subject: target height above base, camera distance
const FR = { perfume: [.45, 2.6], serum: [.5, 2.4], bottle: [.4, 2.6], can: [.42, 2.4], jar: [.3, 2.2], lipstick: [.35, 1.8], sneaker: [.25, 2.6], watch: [.55, 2.4], phone: [.52, 2.6], headphones: [.6, 3], ring: [.3, 1.6], cup: [.2, 1.8], bowl: [.2, 2.2], burger: [.4, 2.6], cake: [.35, 2.6], stack: [.3, 2.4], plate: [.08, 2.2], glass: [.3, 2], pizza: [.05, 2.2], car: [.6, 6], house: [1.2, 9], storefront: [2, 10], machine: [.6, 3.2], pod: [.8, 4.2], tub: [.5, 3.6], laptop: [.3, 2.4], box: [.25, 2.2], person: [1.05, 4.2], couple: [1.05, 4.6], trio: [1, 5.2], none: [1.5, 6] };

/* ---------- camera moves ---------- */
const orbit = (a, r, y, o) => look({ x: o.T[0] + Math.sin(a) * r, y, z: o.T[2] - Math.cos(a) * r, f: o.f }, o.T);
const st = (o, extra) => Object.assign({ x: o.T[0], y: o.h, z: o.T[2] - o.D, f: o.f }, extra);
const MV = {
  static: { f: (p, o, t) => look(st(o, { x: o.T[0] + Math.sin(t * .5) * .02 * o.D, roll: o.roll || 0 }), o.T) },
  pushin: { f: (p, o) => look(st(o, { z: o.T[2] - lerp(o.D * 1.55, o.D * .62, p) }), o.T) },
  pullout: { f: (p, o) => look(st(o, { z: o.T[2] - lerp(o.D * .62, o.D * 1.55, p) }), o.T) },
  zoomin: { f: (p, o) => look(st(o, { z: o.T[2] - o.D * 1.3, f: o.f * lerp(.8, 2.2, p) }), o.T) },
  zoomout: { f: (p, o) => look(st(o, { z: o.T[2] - o.D * 1.3, f: o.f * lerp(2.2, .8, p) }), o.T) },
  crash: { f: (p, o, t, u) => look(st(o, { z: o.T[2] - o.D * 1.7, f: o.f * lerp(.75, 3, eo(clamp((u - .42) / .08))) }), o.T), smear: 'z' },
  crashout: { f: (p, o, t, u) => look(st(o, { z: o.T[2] - o.D * 1.7, f: o.f * lerp(3, .75, eo(clamp((u - .42) / .08))) }), o.T), smear: 'z' },
  dollyzoom: { f: (p, o) => { const d0 = o.D * 2, d = lerp(d0, o.D * .55, p); return look(st(o, { z: o.T[2] - d, f: o.f * 1.4 * d / d0 }), o.T); } },
  dollyzoomout: { f: (p, o) => { const d0 = o.D * 2, d = lerp(o.D * .55, d0, p); return look(st(o, { z: o.T[2] - d, f: o.f * 1.4 * d / d0 }), o.T); } },
  orbit: { f: (p, o) => orbit(lerp(-1, 1, p), o.D, o.h, o) },
  orbitL: { f: (p, o) => orbit(lerp(0, 1.6, p), o.D, o.h, o) },
  orbitR: { f: (p, o) => orbit(lerp(0, -1.6, p), o.D, o.h, o) },
  orbit360: { loop: 1, f: (p, o, t, u) => orbit(u * TAU, o.D, o.h + .3, o) },
  arcHigh: { f: (p, o) => orbit(lerp(-1, 1, p), o.D, o.h + Math.sin(p * PI) * 1.5, o) },
  truckL: { f: (p, o) => { const x = lerp(1.6, -1.6, p) * o.D / 3; return look(st(o, { x: o.T[0] + x }), [o.T[0] + x, o.T[1], o.T[2]]); } },
  truckR: { f: (p, o) => { const x = lerp(-1.6, 1.6, p) * o.D / 3; return look(st(o, { x: o.T[0] + x }), [o.T[0] + x, o.T[1], o.T[2]]); } },
  panL: { f: (p, o) => { const c = look(st(o), o.T); c.yaw += lerp(.55, -.55, p); return c; } },
  panR: { f: (p, o) => { const c = look(st(o), o.T); c.yaw += lerp(-.55, .55, p); return c; } },
  tiltUp: { i: 'side', f: (p, o) => { const c = look(st(o), o.T); c.pitch += lerp(-.45, .4, p); return c; } },
  tiltDown: { i: 'side', f: (p, o) => { const c = look(st(o), o.T); c.pitch += lerp(.4, -.45, p); return c; } },
  pedUp: { i: 'side', f: (p, o) => { const y = lerp(.25, o.T[1] * 2 + .4, p); return look(st(o, { y }), [o.T[0], y, o.T[2]]); } },
  pedDown: { i: 'side', f: (p, o) => { const y = lerp(o.T[1] * 2 + .4, .25, p); return look(st(o, { y }), [o.T[0], y, o.T[2]]); } },
  craneUp: { i: 'side', f: (p, o) => look(st(o, { y: lerp(o.T[1] * .6, o.T[1] + o.D * 1.3, p), z: o.T[2] - lerp(o.D, o.D * 1.25, p) }), o.T) },
  craneDown: { i: 'side', f: (p, o) => look(st(o, { y: lerp(o.T[1] + o.D * 1.3, o.T[1] * .6, p), z: o.T[2] - lerp(o.D * 1.25, o.D, p) }), o.T) },
  jib: { f: (p, o) => look(st(o, { x: o.T[0] + lerp(-1.4, 1.4, p) * o.D / 3, y: o.h + Math.sin(p * PI) * o.D * .6 }), o.T) },
  overhead: { i: 'side', f: (p, o, t) => { const c = { x: o.T[0], y: o.T[1] + o.D * 1.2, z: o.T[2] - .01, f: o.f, yaw: Math.sin(t * .3) * .05, pitch: -1.5, roll: 0 }; return c; } },
  topdown: { i: 'side', f: (p, o, t, u) => ({ x: o.T[0], y: o.T[1] + o.D * 1.1, z: o.T[2] - .01, f: o.f, yaw: u * 1.4, pitch: -1.5, roll: 0 }) },
  topRise: { i: 'side', f: (p, o) => ({ x: o.T[0], y: o.T[1] + lerp(o.D * .5, o.D * 2.6, p), z: o.T[2] - .01, f: o.f, yaw: p * .6, pitch: -1.5, roll: 0 }) },
  fpvFly: { f: (p, o) => { const z = o.T[2] - lerp(o.D * 6, o.D * .9, p), y = lerp(o.T[1] + o.D * .9, o.h, sm(p)), x = o.T[0] + Math.sin(p * PI * 2) * o.D * .25 * (1 - p); const c = look({ x, y, z, f: o.f * .85 }, [lerp(x, o.T[0], p * p), lerp(y - .5, o.T[1], p), z + 6]); c.roll = -Math.cos(p * PI * 2) * .3 * (1 - p); return c; } },
  fpvDive: { f: (p, o) => { const y = lerp(o.T[1] + o.D * 3, o.h, ease(p)), z = o.T[2] - lerp(o.D * 1.2, o.D, p); const c = look({ x: o.T[0], y, z, f: o.f * .85 }, [o.T[0], lerp(0, o.T[1], p), lerp(o.T[2] - o.D * .9, o.T[2], p)]); c.roll = Math.sin(p * PI) * .2; return c; } },
  fpvThrough: { f: (p, o) => { const z = o.T[2] - lerp(o.D * 2.2, -o.D * .2, p), y = o.T[1] * .7; const c = look({ x: o.T[0] + Math.sin(p * 5) * .05, y, z, f: o.f * .8 }, [o.T[0], y, z + 5]); c.roll = Math.sin(p * 4) * .08; return c; } },
  fpvSkim: { f: (p, o) => { const z = o.T[2] - lerp(o.D * 5, o.D * .8, p); const c = look({ x: o.T[0] + Math.sin(p * 7) * .3, y: .35, z, f: o.f * .8 }, [o.T[0], .5, z + 5]); c.roll = Math.cos(p * 7) * .18; return c; } },
  fpvOrbit: { f: (p, o, t, u) => { const c = orbit(u * TAU * 1.0, o.D * .9, o.h + Math.sin(u * TAU) * .6, o); c.roll = -.35; c.f = o.f * .85; return c; }, loop: 1 },
  fpvRise: { f: (p, o) => { const c = look({ x: o.T[0], y: lerp(o.h, o.T[1] + o.D * 3, ease(p)), z: o.T[2] - lerp(o.D * .7, o.D * 2.6, p), f: o.f * .85 }, o.T); c.roll = Math.sin(p * PI) * .15; return c; } },
  riseReveal: { i: 'side', fg: 1, f: (p, o) => look(st(o, { y: lerp(.25, o.T[1] + 1.2, p), z: o.T[2] - o.D * 1.1 }), o.T) },
  reveal: { f: (p, o) => look(st(o, { z: o.T[2] - lerp(o.D * .4, o.D * 2.2, p), f: o.f * lerp(1.7, 1, p) }), o.T) },
  descend: { i: 'side', f: (p, o) => look(st(o, { y: lerp(o.T[1] + o.D * 1.5, o.h, p), z: o.T[2] - o.D * 1.3 }), [o.T[0], o.T[1], o.T[2]]) },
  flyover: { i: 'side', f: (p, o) => { const z = o.T[2] - lerp(o.D * 1.4, -o.D * .6, p), y = o.T[1] + o.D * .7; return look({ x: o.T[0] + .2, y, z, f: o.f }, [o.T[0], 0, z + o.D * .8]); } },
  cablecam: { i: 'side', f: (p, o) => { const z = o.T[2] - lerp(o.D * 1.6, -o.D * .3, p), y = o.T[1] + o.D * .45; return look({ x: o.T[0] + 1, y, z, f: o.f }, [o.T[0] + 1, y - 1.4, z + 3]); } },
  spiral: { f: (p, o) => orbit(p * TAU * .8 - 1, lerp(o.D * 1.5, o.D * .7, p), lerp(o.T[1] + o.D, o.h, p), o) },
  track: { mv: 1, f: (p, o) => { o.sx = lerp(-3, 3, p) * o.D / 4; o.walk = 1; o.T = [o.sx, o.T[1], 0]; return look(st(o, { x: o.sx - .2 }), o.T); } },
  lead: { mv: 1, f: (p, o) => { o.sz = lerp(3, -1, p) * o.D / 4; o.walk = 1; o.T = [0, o.T[1], o.sz]; return look(st(o, { z: o.sz - o.D }), o.T); } },
  follow: { mv: 1, f: (p, o) => { o.sz = lerp(-2, 3, p) * o.D / 4; o.walk = 1; o.back = 1; o.ry = PI; o.T = [0, o.T[1], o.sz]; return look(st(o, { z: o.sz - o.D, y: o.h + .2 }), o.T); } },
  sideTrack: { mv: 1, f: (p, o) => { o.sx = lerp(-4, 4, p) * o.D / 4; o.walk = 1; o.T = [o.sx, o.T[1], 0]; return look(st(o, { x: o.sx }), o.T); } },
  whip: { f: (p, o, t, u) => { const c = look(st(o), o.T), q = clamp((u - .45) / .1); c.yaw += lerp(-1.2, 0, ease(q)); return c; }, smear: 'x' },
  whipTilt: { i: 'side', f: (p, o, t, u) => { const c = look(st(o), o.T), q = clamp((u - .45) / .1); c.pitch += lerp(1.1, 0, ease(q)); return c; }, smear: 'y' },
  roll: { f: (p, o) => { const c = look(st(o, { z: o.T[2] - lerp(o.D * 1.3, o.D * .8, p) }), o.T); c.roll = ease(p) * TAU; return c; } },
  dutch: { f: (p, o, t) => { const c = look(st(o), o.T); c.roll = .3 + Math.sin(t * .6) * .02; return c; } },
  handheld: { f: (p, o, t) => { const c = look(st(o, { z: o.T[2] - o.D * .95, x: o.T[0] + nz(t, 1) * .05 }), o.T); c.yaw += nz(t * 1.2, 2) * .025; c.pitch += nz(t * 1.1, 4) * .02; c.roll = nz(t, 6) * .025; return c; } },
  shake: { f: (p, o, t, u) => { const c = look(st(o), o.T), k = u > .45 && u < .7 ? .08 * (1 - (u - .45) / .25) : .004; c.yaw += nz(t * 9, 1) * k; c.pitch += nz(t * 11, 3) * k; c.roll = nz(t * 8, 5) * k; return c; } },
  macro: { f: (p, o) => { o.focus = { z: o.D * .42, r: .35, b: .25 }; return look(st(o, { x: o.T[0] + lerp(-.35, .35, p), z: o.T[2] - o.D * .42, y: o.T[1] + .05, f: o.f * 1.5 }), [o.T[0] + lerp(-.15, .15, p), o.T[1], o.T[2]]); } },
  bullet: { freeze: 1, f: (p, o) => orbit(lerp(-1.4, 1.4, ease(p)), o.D, o.h, o) },
  lazysusan: { spin: 1, f: (p, o) => look(st(o), o.T) },
  drift: { f: (p, o, t, u) => look(st(o, { x: o.T[0] + Math.sin(u * TAU) * .25 * o.D / 3, z: o.T[2] - o.D * (1.05 - Math.sin(u * PI) * .1) }), o.T), loop: 1 },
  rack: { fg: 1, f: (p, o, t, u) => { const n = u < .5; o.focus = n ? { z: o.D * .32, r: .3, b: .22 } : { z: o.D, r: o.D * .3, b: .22 }; return look(st(o, { x: o.T[0] + .35 }), o.T); }, loop: 1 },
  hyperlapse: { f: (p, o, t, u) => { const q = Math.floor(u * 22) / 22; return look(st(o, { z: o.T[2] - lerp(o.D * 3, o.D * .9, q), y: o.h + Math.sin(q * 70) * .04 }), o.T); }, loop: 1, tl: 1 },
  timelapse: { f: (p, o) => look(st(o, { z: o.T[2] - o.D * 1.2 }), o.T), loop: 1, tl: 1 },
  pov: { f: (p, o, t) => { const c = look({ x: o.T[0] + nz(t, 2) * .05, y: o.T[1] + .45 + Math.abs(Math.sin(t * 5)) * .04, z: o.T[2] - lerp(o.D * 1.6, o.D * .9, p), f: o.f * .95 }, [o.T[0], o.T[1] - .2, o.T[2]]); return c; }, hands: 1 },
  steadicam: { mv: 1, f: (p, o, t) => { o.sz = lerp(2, -1, p) * o.D / 4; o.walk = 1; o.T = [0, o.T[1], o.sz]; return look(st(o, { z: o.sz - o.D, x: Math.sin(t * .8) * .1 }), o.T); } },
  snorri: { mv: 1, f: (p, o, t) => { o.sz = lerp(-3, 3, p) * o.D / 3; o.walk = 1; const b = Math.abs(Math.sin(t * 7)) * .06; o.jy = b; o.T = [0, o.T[1] + b, o.sz]; const c = look({ x: 0, y: o.T[1] + .1, z: o.sz - o.D * .35, f: o.f * .7 }, o.T); return c; } },
  carmount: { mv: 1, f: (p, o, t) => { o.sx = lerp(-12, 12, p); o.T = [o.sx, o.T[1], 0]; const c = look({ x: o.sx + 2.2, y: o.T[1] + .25 + nz(t * 3, 1) * .01, z: -1.6, f: o.f * .8 }, [o.sx, o.T[1] - .1, 0]); return c; } },
  carchase: { mv: 1, f: (p, o, t) => { o.sx = lerp(-12, 12, p); o.T = [o.sx, o.T[1], 0]; return look({ x: o.sx - 4.5 + Math.sin(t) * .3, y: o.T[1] + 1.2, z: -2.8, f: o.f }, o.T); } },
  robot: { f: (p, o, t, u) => { const q = clamp((u - .2) / .25), r = clamp((u - .55) / .2), a = lerp(-1.3, .2, eo(q)) + lerp(0, .9, ease(r)); return orbit(a, lerp(o.D * 1.4, o.D * .55, eo(q)), o.h + lerp(.8, 0, eo(q)), o); }, smear: 'x' },
  spin360: { loop: 1, f: (p, o, t, u) => ({ x: 0, y: o.h, z: 0, f: o.f * .8, yaw: u * TAU, pitch: 0, roll: 0 }) },
  counter: { f: (p, o) => { const x = lerp(-1.8, 1.8, p) * o.D / 3; return look(st(o, { x: o.T[0] + x }), o.T); } },
  pushTilt: { i: 'side', f: (p, o) => look(st(o, { z: o.T[2] - lerp(o.D * 1.5, o.D * .8, p), y: lerp(o.h - .4, o.h + .6, p) }), [o.T[0], lerp(o.T[1] - .4, o.T[1] + .5, p), o.T[2]]) },
  pullRise: { i: 'side', f: (p, o) => look(st(o, { z: o.T[2] - lerp(o.D * .8, o.D * 1.9, p), y: lerp(o.h, o.T[1] + o.D * 1.2, p) }), o.T) },
  orbitPush: { f: (p, o) => orbit(lerp(-1.1, .4, p), lerp(o.D * 1.5, o.D * .7, p), o.h, o) },
  craneOrbit: { i: 'side', f: (p, o) => orbit(lerp(-1, 1, p), o.D * 1.1, lerp(o.T[1] * .6, o.T[1] + o.D, p), o) },
  truckPan: { f: (p, o) => { const x = lerp(-1.8, 1.8, p) * o.D / 3; const c = look(st(o, { x: o.T[0] + x }), o.T); return c; } },
  pedTilt: { i: 'side', f: (p, o) => look(st(o, { y: lerp(.3, o.T[1] + 1.6, p) }), o.T) },
  zoomPan: { f: (p, o) => { const c = look(st(o, { z: o.T[2] - o.D * 1.3, f: o.f * lerp(.9, 1.9, p) }), o.T); c.yaw += lerp(-.35, 0, p); return c; } },
  dollyRack: { fg: 1, f: (p, o) => { o.focus = p < .5 ? { z: o.D * .45, r: .3, b: .22 } : { z: o.D * lerp(1.2, .8, p), r: o.D * .3, b: .22 }; return look(st(o, { x: o.T[0] + .35, z: o.T[2] - lerp(o.D * 1.2, o.D * .8, p) }), o.T); } },
  rollPush: { f: (p, o) => { const c = look(st(o, { z: o.T[2] - lerp(o.D * 1.5, o.D * .7, p) }), o.T); c.roll = lerp(-.5, 0, ease(p)); return c; } },
  fpvDiveOrbit: { f: (p, o) => { const c = orbit(lerp(-1.6, .2, p), lerp(o.D * 2, o.D, p), lerp(o.T[1] + o.D * 2.4, o.h, ease(p)), o); c.roll = Math.sin(p * PI) * .3; c.f = o.f * .85; return c; } },
  whipPush: { f: (p, o, t, u) => { const c = look(st(o, { z: o.T[2] - lerp(o.D * 1.4, o.D * .75, ease(clamp((u - .5) / .4))) }), o.T), q = clamp((u - .4) / .1); c.yaw += lerp(-1.2, 0, ease(q)); return c; }, smear: 'x' },
  crashOrbit: { f: (p, o, t, u) => { const c = orbit(lerp(-.6, .6, p), o.D * 1.4, o.h, o); c.f = o.f * lerp(.8, 2.6, eo(clamp((u - .4) / .08))); return c; }, smear: 'z' }
};

/* ---------- effects inside the 3D scene ---------- */
function fx3(fx, F, S, L, o) {
  const y0 = o.y0, tp = o.top, t = o.freeze ? 1.7 : o.t;
  switch (fx) {
    case 'splash': for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + R(i) * .4, q = (t * .4 + R(i * 3)) % 1, r = .2 + q * (.6 + R(i) * .5), y = y0 + tp * .4 + Math.sin(q * PI) * (.6 + R(i + 7) * .6); S.push({ p: [Math.cos(a) * r, y, Math.sin(a) * r], d: SP.drop, r: .03 + R(i) * .03, a: 1 - q * .5 }); } break;
    case 'particles': for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * .7; S.push({ p: [Math.cos(a) * .85 * o.sc, y0 + tp * .5 + Math.sin(i * 1.7 + t) * .2, Math.sin(a) * .85 * o.sc], d: i % 3 ? SP.dot : SP.spark, r: .05, ph: i, col: i % 2 ? hsl(o.hue + 40, 70, 70) : hsl(o.hue - 20, 60, 85) }); } break;
    case 'trails': for (let i = 0; i < 3; i++) { const pts = []; for (let j = 0; j < 36; j++) { const a = j / 36 * TAU * 1.3 + t * 2.2 + i * 2.1; pts.push([Math.cos(a) * .8 * o.sc, y0 + .05 + j / 36 * tp * 1.3, Math.sin(a) * .8 * o.sc]); } L.push({ pts, c: hsl(o.hue + i * 60 + 180, 95, 62), w: .035 * o.sc, glow: 1 }); } break;
    case 'smoke': case 'mist': for (let i = 0; i < 12; i++) { const q = (t * .12 + R(i)) % 1; S.push({ p: [(R(i + 2) - .5) * 2.4 * o.sc, y0 + q * 1.4 * o.sc, (R(i + 5) - .2) * 1.2 * o.sc], d: SP.puff, r: (.3 + q * .4) * o.sc, a: .16 * Math.sin(q * PI) }); } break;
    case 'steam': S.push({ p: [0, y0 + tp, 0], d: SP.steam }); break;
    case 'ingredients': for (let i = 0; i < 12; i++) { const q = (t * .35 + R(i * 4)) % 1, a = R(i) * TAU, r = .5 + R(i + 1) * .5; S.push({ p: [Math.cos(a) * r * o.sc, y0 + tp + (1 - eo(q)) * 1.8, Math.sin(a) * r * o.sc - .2], d: SP.dot, r: .06, col: hsl(o.hue + R(i + 2) * 120, 70, 55) }); } break;
    case 'pour': { const pts = []; for (let j = 0; j <= 14; j++) { const q = j / 14; pts.push([Math.sin(q * 3 + t * 4) * .02, y0 + tp + (1 - q) * 2.2, 0]); } L.push({ pts, c: o.pc || [236, 190, 90], w: .06 }); break; }
    case 'neon': { const pts = []; for (let j = 0; j <= 40; j++) { const a = j / 40 * TAU; pts.push([Math.cos(a) * 1.1 * o.sc, y0 + tp * .55 + Math.sin(a) * 1.1 * o.sc, .9]); } L.push({ pts, c: hsl(o.hue + 180, 95, 60), w: .05, glow: 1 }); break; }
    case 'carlights': for (let i = 0; i < 6; i++) { const pts = [], zz = -1.4 + i * .55; for (let j = 0; j < 2; j++) pts.push([lerp(-60, 60, j), .45 + (i % 2) * .1, zz]); L.push({ pts, c: i < 3 ? [255, 240, 210] : [255, 60, 50], w: .05, glow: 1 }); } break;
    case 'echo': o.echo = 1; break;
  }
}
function postFx(c, fx, o, sc) {
  const t = o.t;
  c.save();
  switch (fx) {
    case 'sweep': { const x = lerp(-90, W + 90, (t * .3) % 1), g = c.createLinearGradient(x - 40, 0, x + 40, 30); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(0, 0, W, H); break; }
    case 'rain': c.strokeStyle = 'rgba(200,220,255,.45)'; c.lineWidth = .8; c.beginPath(); for (let i = 0; i < 70; i++) { const x = (R(i) * W * 1.2 + t * 30) % (W * 1.2) - 20, y = (R(i + 1) * H + t * 380 * (.8 + R(i) * .4)) % (H + 20) - 10; c.moveTo(x, y); c.lineTo(x - 2, y + 9); } c.stroke(); break;
    case 'snow': c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 60; i++) { const x = (R(i) * W + Math.sin(t + i) * 8 + W) % W, y = (R(i + 1) * H + t * 25 * (.6 + R(i))) % H; c.fillRect(x, y, 1.6, 1.6); } break;
    case 'bokeh': c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const x = (R(i) * W + t * 6 * (R(i + 3) - .5)) % W, y = R(i + 1) * H * .7, r = 6 + R(i + 2) * 14; c.fillStyle = css(hsl(20 + R(i) * 60, 90, 60), .12); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } break;
    case 'petals': for (let i = 0; i < 26; i++) { const x = (R(i) * W + Math.sin(t * 1.5 + i) * 14 + t * 14) % W, y = (R(i + 1) * H + t * 30 * (.7 + R(i))) % H; c.fillStyle = css(hsl(340 + R(i) * 20, 70, 78), .9); c.beginPath(); c.ellipse(x, y, 3, 1.6, t * 2 + i, 0, TAU); c.fill(); } break;
    case 'confetti': for (let i = 0; i < 40; i++) { const x = (R(i) * W + Math.sin(t * 2 + i) * 10) % W, y = (R(i + 1) * H + t * 50 * (.7 + R(i))) % H; c.fillStyle = css(hsl(R(i + 4) * 360, 85, 60)); c.save(); c.translate(x, y); c.rotate(t * 3 + i); c.fillRect(-2, -1, 4, 2); c.restore(); } break;
    case 'rays': c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const a = .5 + i * .14 + Math.sin(t * .4 + i) * .02; c.fillStyle = 'rgba(255,236,190,.08)'; c.beginPath(); c.moveTo(W * .12 + i * 20, -10); c.lineTo(W * .12 + i * 20 + Math.cos(a) * 400, Math.sin(a) * 400); c.lineTo(W * .12 + i * 20 + 24 + Math.cos(a) * 400, Math.sin(a) * 400); c.fill(); } break;
    case 'neonglow': c.globalCompositeOperation = 'lighter'; c.fillStyle = css(hsl(o.hue + 180, 90, 50), .1); c.fillRect(0, 0, W, H); break;
    case 'hand': { const q = Math.sin(t * 1.2) * .5 + .5, x = lerp(W + 20, W * .62, q), y = lerp(H + 10, H * .68, q); c.fillStyle = css(LOOK.def.skin); c.beginPath(); c.ellipse(x, y, 22, 14, -.5, 0, TAU); c.fill(); c.fillRect(x - 6, y, 40, 60); c.strokeStyle = css(LOOK.def.skin); c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 14, y - 6); c.lineTo(x - 34, y - 18); c.stroke(); break; }
    case 'grain': for (let i = 0; i < 160; i++) { c.fillStyle = Math.random() > .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.09)'; c.fillRect(Math.random() * W, Math.random() * H, 1.4, 1.4); } break;
    case 'vig': { const g = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, W * .7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); c.fillStyle = g; c.fillRect(0, 0, W, H); break; }
    case 'red': c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(120,10,10,.22)'; c.fillRect(0, 0, W, H); break;
    case 'warm': c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(255,150,60,.5)'; c.fillRect(0, 0, W, H); break;
    case 'cool': c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(60,120,255,.5)'; c.fillRect(0, 0, W, H); break;
    case 'flare': { const x = W * .78, y = H * .2; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const q = i / 4, px = lerp(x, W - x, q * 1.2), py = lerp(y, H - y, q * 1.2); c.fillStyle = css(hsl(30 + i * 50, 90, 60), .12); c.beginPath(); c.arc(px, py, 4 + i * 4, 0, TAU); c.fill(); } c.fillStyle = 'rgba(120,180,255,.35)'; c.fillRect(0, y - .8, W, 1.6); break; }
    case 'letterbox': c.fillStyle = '#000'; c.fillRect(0, 0, W, H * .13); c.fillRect(0, H * .87, W, H * .13); break;
    case 'fish': { c.fillStyle = '#000'; c.beginPath(); c.rect(0, 0, W, H); c.ellipse(W / 2, H / 2, W * .48, H * .62, 0, 0, TAU); c.fill('evenodd'); break; }
    case 'water': c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(80,170,190,.75)'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(200,255,255,.12)'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { c.beginPath(); for (let x = 0; x <= W; x += 12) { const y = 20 + i * 28 + Math.sin(x * .05 + t * 2 + i) * 4; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } break;
  }
  c.restore();
}

/* ---------- blur buffer (downscale/upscale, works everywhere) ---------- */
let BL = null;
function blurCtx(b) { if (!BL) { BL = document.createElement('canvas').getContext('2d'); } const w = Math.round(W * b), h = Math.round(H * b); if (BL.canvas.width !== w || BL.canvas.height !== h) { BL.canvas.width = w; BL.canvas.height = h; } BL.setTransform(1, 0, 0, 1, 0, 0); BL.clearRect(0, 0, w, h); BL.setTransform(b, 0, 0, b, 0, 0); BL.imageSmoothingEnabled = true; return BL; }

/* ---------- renderer ---------- */
function bgDraw(c, k, sc) {
  const hz = H / 2 + Math.tan(clamp(k.pitch, -1.5, 1.5)) * k.F, y = clamp(hz, -3 * H, 4 * H);
  let g = c.createLinearGradient(0, y - H * 1.1, 0, y); g.addColorStop(0, css(sc.sky[0])); g.addColorStop(1, css(sc.sky[1])); c.fillStyle = g; c.fillRect(-W, -4 * H, 3 * W, y + 4 * H + 1);
  g = c.createLinearGradient(0, y, 0, y + H * .9); g.addColorStop(0, css(sc.gnd[0])); g.addColorStop(1, css(sc.gnd[1])); c.fillStyle = g; c.fillRect(-W, y, 3 * W, 6 * H);
}
function seg3(c, k, a, b) {
  if (a[2] < NEAR && b[2] < NEAR) return false;
  if (a[2] < NEAR) { const t = (NEAR - a[2]) / (b[2] - a[2]); a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]; }
  else if (b[2] < NEAR) { const t = (NEAR - b[2]) / (a[2] - b[2]); b = [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t, NEAR]; }
  const p = pj(k, a), q = pj(k, b); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); return true;
}
function gridDraw(c, k, G) {
  c.strokeStyle = css(G.c || [255, 255, 255], G.a); c.lineWidth = .6; c.beginPath();
  for (let x = G.x[0]; x <= G.x[1]; x += G.st) seg3(c, k, tr(k, x, 0, G.z[0]), tr(k, x, 0, G.z[1]));
  for (let z = G.z[0]; z <= G.z[1]; z += G.st) seg3(c, k, tr(k, G.x[0], 0, z), tr(k, G.x[1], 0, z));
  c.stroke();
}
function dFace(c, it, sc) {
  const f = it.f; let col;
  if (f.glow) col = f.c; else { let l = f.n[0] * LT[0] + f.n[1] * LT[1] + f.n[2] * LT[2]; if (f.two) l = Math.abs(l); col = mul(f.c, (sc.amb || .45) + .62 * Math.max(0, l)); }
  if (sc.fog && !f.glow) { const t = clamp((it.z - sc.fogD[0]) / (sc.fogD[1] - sc.fogD[0])); if (t > 0) col = mix(col, sc.fog, t * .9); }
  const s = it.s; c.beginPath(); c.moveTo(s[0][0], s[0][1]); for (let i = 1; i < s.length; i++) c.lineTo(s[i][0], s[i][1]); c.closePath();
  const fs = css(col, f.a ?? 1); c.fillStyle = fs; c.fill(); if (!f.a) { c.strokeStyle = fs; c.lineWidth = .5; c.stroke(); }
}
function dItem(c, it, sc, k) {
  if (it.f) return dFace(c, it, sc);
  if (it.seg) { const l = it.l; c.save(); if (l.glow) c.globalCompositeOperation = 'lighter'; c.strokeStyle = css(l.c, l.glow ? .85 : 1); c.lineCap = 'round'; c.lineWidth = Math.max(.7, l.w * it.k); c.beginPath(); c.moveTo(it.a[0], it.a[1]); c.lineTo(it.b[0], it.b[1]); c.stroke(); c.restore(); return; }
  const fg = sc.fog ? clamp((it.z - sc.fogD[0]) / (sc.fogD[1] - sc.fogD[0])) * .9 : 0;
  it.sp.d(c, it.x, it.y, it.k, it.sp, fg, sc, k);
}
function render(c, cam, sc) {
  const k = camK(cam), D = [], FL = [];
  for (const f of sc.F) {
    if (!f.two && !f.flat && f.n[0] * (f.cen[0] - k.x) + f.n[1] * (f.cen[1] - k.y) + f.n[2] * (f.cen[2] - k.z) > 0) continue;
    let ps = f.pts.map(p => tr(k, p[0], p[1], p[2])), mn = 1e9;
    for (const p of ps) if (p[2] < mn) mn = p[2];
    if (mn < NEAR) { ps = clipN(ps); if (ps.length < 3) continue; }
    let z = 0; for (const p of ps) z += p[2]; z /= ps.length;
    (f.flat ? FL : D).push({ z, f, s: ps.map(p => pj(k, p)) });
  }
  for (const s of sc.S) { const p = tr(k, s.p[0], s.p[1], s.p[2]); if (p[2] < .25) continue; const q = pj(k, p); D.push({ z: p[2] + (s.zb || 0), sp: s, x: q[0], y: q[1], k: k.F / p[2] }); }
  for (const l of sc.L) for (let i = 0; i < l.pts.length - 1; i++) { const a = tr(k, ...l.pts[i]), b = tr(k, ...l.pts[i + 1]); if (a[2] < NEAR || b[2] < NEAR) continue; D.push({ z: (a[2] + b[2]) / 2, seg: 1, l, a: pj(k, a), b: pj(k, b), k: k.F / ((a[2] + b[2]) / 2) }); }
  D.sort((a, b) => b.z - a.z);
  const pre = cc => { cc.save(); if (k.roll) { cc.translate(W / 2, H / 2); cc.rotate(k.roll); const z = 1 + Math.abs(Math.sin(k.roll)) * .75; cc.scale(z, z); cc.translate(-W / 2, -H / 2); } };
  const base = cc => { if (!sc.sky) return; bgDraw(cc, k, sc); if (sc.grid) gridDraw(cc, k, sc.grid); for (const it of FL) dFace(cc, it, sc); };
  const fo = sc.focus;
  if (!fo) { pre(c); base(c); for (const it of D) dItem(c, it, sc, k); c.restore(); return k; }
  const far = [], mid = [], near = [];
  for (const it of D) (it.z > fo.z + fo.r ? far : it.z < fo.z - fo.r ? near : mid).push(it);
  let b = blurCtx(fo.b || .22); pre(b); base(b); for (const it of far) dItem(b, it, sc, k); b.restore();
  c.drawImage(b.canvas, 0, 0, W, H);
  pre(c); for (const it of mid) dItem(c, it, sc, k); c.restore();
  if (near.length) { b = blurCtx(fo.b || .22); pre(b); for (const it of near) dItem(b, it, sc, k); b.restore(); c.drawImage(b.canvas, 0, 0, W, H); }
  return k;
}

/* ---------- scene from a spec ---------- */
function prog(mv, u, hold) { return mv.loop ? u : ease(clamp((u - (hold ? .1 : 0)) / (hold ? .72 : 1))); }
function setup(sp, tt) {
  const w = world(sp.w || 'studio', sp), s = sp.s || 'none', fr = FR[s] || FR.none, y0 = sp.y0 ?? w.y0;
  const o = Object.assign({}, w, { t: tt, hue: sp.hue ?? 30, tod: sp.tod, y0, sx: 0, sz: 0, ry: 0, e: 0, sc: sp.sc || 1, look: sp.look, var: sp.var, fx: sp.fx, f: sp.f || 1.15, roll: sp.roll || 0, up: sp.up, sit: sp.sit, pc: sp.pc, posx: sp.posx, walk: sp.walk, jy: sp.jy });
  o.top = (sp.top || 0) + .5;
  o.T = [0, y0 + (sp.ty ?? fr[0]), 0]; o.D = sp.D || fr[1]; o.h = sp.h ?? (o.T[1] + (sp.dh ?? .2));
  return o;
}
function build(sp, o) {
  const F = o.F.slice(), S = o.S.slice(), L = [], s = sp.s || 'none';
  const lev = sp.fx === 'levitate' ? .22 + Math.sin(o.t * 1.6) * .06 : 0;
  let dy = lev;
  if (sp.fx === 'drop') { const q = (o.t * .3) % 1; dy = q < .4 ? (1 - ei(q / .4)) * 2.6 : Math.abs(Math.sin((q - .4) * 9)) * .12 * (1 - (q - .4) / .6); }
  const ex = sp.ex || (sp.fx === 'explode' ? 'cycle' : null);
  if (ex) { const u = o.u; o.e = ex === 'cycle' ? sm(.5 - .5 * Math.cos(u * TAU)) : ex === 'hold' ? .9 + Math.sin(o.t) * .08 : ex === 'assemble' ? 1 - ease(clamp((u - .1) / .7)) : ex === 'beat' ? Math.abs(Math.sin(u * PI * 4)) ** 4 * .8 : 0; o.e *= sp.es || 1; }
  let ry = o.ry + (sp.ry || 0);
  if (o.spin || sp.fx === 'spin') ry += o.t * .9;
  const i0 = F.length, j0 = S.length;
  const top = (SUB[s] || SUB.none)(F, S, Object.assign({}, o, { y0: o.y0 })) || 1;
  o.top = top;
  let sx = sp.sqx || 1, sy = sp.sqy || 1;
  if (sp.fx === 'squish') { const q = Math.abs(Math.sin(o.t * 1.4)); sy = 1 - q * .55; sx = 1 + q * .35; }
  if (sp.fx === 'inflate') { const q = sm(.5 - .5 * Math.cos(o.u * TAU)); sx = sy = 1 + q * .6; }
  if (sp.fx === 'melt') { const q = sm(clamp(o.u * 1.4)); sy = 1 - q * .8; sx = 1 + q * .7; }
  if (ry || o.sx || o.sz || dy || sx !== 1 || sy !== 1) {
    xf(F, i0, ry, o.sx, dy, o.sz, sx, sy, o.y0);
    for (let j = j0; j < S.length; j++) { const p = S[j].p; S[j] = Object.assign({}, S[j], { p: [p[0] + o.sx, p[1] + dy, p[2] + o.sz], walk: o.walk || S[j].walk, back: o.back || S[j].back, jy: o.jy || S[j].jy, ry }); }
  } else if (o.walk || o.back || o.jy) for (let j = j0; j < S.length; j++) S[j] = Object.assign({}, S[j], { walk: o.walk, back: o.back, jy: o.jy });
  if (o.echo) for (let e = 1; e <= 3; e++) { const k0 = F.length; (SUB[s] || SUB.none)(F, S, Object.assign({}, o, { y0: o.y0 })); xf(F, k0, ry - e * .5, o.sx - e * .5, dy, o.sz + e * .2); for (let i = k0; i < F.length; i++) F[i].a = .5 - e * .12; }
  if (lev || sp.fx === 'drop') S.push({ p: [o.sx, o.y0 + .002, o.sz], d: SP.shadow, r: .45 * o.sc, a: .3 - dy * .08 });
  if (sp.fg || (MV[sp.m] || {}).fg) S.push({ p: [o.T[0] - .55, 0, o.T[2] - o.D * .68], d: SP.plant });
  if (sp.extra === 'couple') S.push(Object.assign({ p: [.9, o.y0, 1.5], d: SP.person }, LOOK.suit));
  if (sp.extra === 'ots') S.push(Object.assign({ p: [-.45, o.y0, -o.D * .55], d: SP.person, back: 1 }, LOOK.coat));
  if (sp.extra === 'trees') for (let i = 0; i < 4; i++) S.push({ p: [-2.5 + i * 1.6, 0, -1.6 - (i % 2)], d: SP.tree, pine: 1 });
  if (sp.fx) fx3(sp.fx, F, S, L, o);
  if (sp.fx2) fx3(sp.fx2, F, S, L, o);
  return { F, S, L, sky: o.sky, gnd: o.gnd, fog: o.fog, fogD: o.fogD, grid: o.grid, night: o.night, amb: o.amb, focus: o.focus };
}
function scene3d(c, sp, tt, stt, clip) {
  const dur = sp.d || 5, u = ((tt + (sp.ph || 0)) % dur) / dur;
  const mv = MV[sp.m || 'static'] || MV.static;
  const p = clip ? .5 - .5 * Math.cos(u * TAU) : prog(mv, u, !sp.nohold);
  const o = setup(sp, tt); o.u = u; o.p = p;
  if (mv.freeze) o.freeze = 1;
  if (mv.spin) o.spin = 1;
  if (sp.focus) o.focus = sp.focus;
  if (mv.tl) { const q = u; o.sky = [mix(o.sky[0], [20, 24, 60], Math.sin(q * PI) * .8), mix(o.sky[1], [255, 140, 90], Math.sin(q * PI) * .7)]; }
  const cam = mv.f(p, o, tt, u);
  if ((sp.w || 'studio') === 'room') { if (cam.y > 3.0) { cam.y = 3.0; cam.pitch = clamp(cam.pitch, -.45, .45); } cam.x = clamp(cam.x, -5.6, 5.6); }
  const sc = build(sp, o);
  render(c, cam, sc);
  if (mv.smear) { // motion smear for whips / crash zooms
    const q = Math.abs(clamp((u - .4) / .2) - .5) < .5 ? Math.sin(clamp((u - .4) / .2) * PI) : 0;
    if (q > .05) { c.save(); c.globalAlpha = .28; const cv = c.canvas, s = cv.width / W; for (let i = 1; i < 5; i++) { if (mv.smear === 'z') { const z = 1 + i * .04 * q; c.drawImage(cv, W / 2 - W * z / 2, H / 2 - H * z / 2, W * z, H * z); } else if (mv.smear === 'y') c.drawImage(cv, 0, i * 7 * q, W, H); else c.drawImage(cv, i * 9 * q, 0, W, H); } c.restore(); }
  }
  if (sp.post) for (const pf of [].concat(sp.post)) postFx(c, pf, o, sc);
  if (['rain', 'snow', 'bokeh', 'petals', 'confetti', 'rays', 'sweep', 'hand', 'grain'].includes(sp.fx)) postFx(c, sp.fx, o, sc);
  if (mv.hands) { c.fillStyle = css(LOOK.def.skin); c.beginPath(); c.ellipse(W * .2, H + 4, 26, 30, .3, 0, TAU); c.ellipse(W * .8, H + 4, 26, 30, -.3, 0, TAU); c.fill(); }
  if (!clip && !mv.loop && !sp.noseam) { const a = u < .04 ? 1 - u / .04 : u > .96 ? (u - .96) / .04 : 0; if (a > 0) { c.fillStyle = `rgba(0,0,0,${a})`; c.fillRect(0, 0, W, H); } }
  if (stt) { stt.o = o; stt.u = u; }
  return cam;
}

/* ---------- inset diagrams for the camera tab ---------- */
function inset(c, sp, stt, cam) {
  const mv = MV[sp.m || 'static'] || MV.static, mode = sp.inset || mv.i || 'top';
  if (!stt.path) {
    const pts = [];
    for (let i = 0; i <= 28; i++) { const o = setup(sp, 0); const u = i / 28; const cm = mv.f(mv.loop ? u : i / 28, o, u * (sp.d || 5), u); pts.push([cm.x, cm.y, cm.z, o.sx || 0, o.sz || 0]); }
    stt.path = pts;
  }
  const o = stt.o, P = stt.path, bw = 82, bh = 60, bx = W - bw - 6, by = H - bh - 6;
  c.save();
  c.fillStyle = 'rgba(12,10,16,.78)'; c.beginPath(); c.roundRect ? c.roundRect(bx, by, bw, bh, 6) : c.rect(bx, by, bw, bh); c.fill();
  c.fillStyle = 'rgba(255,255,255,.6)'; c.font = `600 8px ${FONT}`; c.fillText(mode === 'size' ? 'framing' : mode === 'side' ? 'side view' : 'top view', bx + 5, by + 10);
  c.beginPath(); c.rect(bx, by, bw, bh); c.clip();
  if (mode === 'size') {
    const D = o.D, f = cam.f, half = D * .5 / f, ty = o.T[1], sc = (bh - 16) / 2.1, gx = bx + bw / 2, gy = by + bh - 4;
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(gx, gy - 1.63 * sc, .13 * sc, 0, TAU); c.fill(); c.fillRect(gx - .2 * sc, gy - 1.46 * sc, .4 * sc, .6 * sc); c.fillRect(gx - .15 * sc, gy - .9 * sc, .3 * sc, .9 * sc);
    const y1 = Math.max(by + 12, gy - (ty + half) * sc), y2 = Math.min(by + bh - 2, gy - (ty - half) * sc);
    c.strokeStyle = '#ff6a4d'; c.lineWidth = 1.4; c.strokeRect(gx - 24, y1, 48, Math.max(2, y2 - y1));
    c.restore(); return;
  }
  const xs = [], ys = [];
  for (const p of P) { xs.push(mode === 'side' ? p[2] : p[0], o.T[mode === 'side' ? 2 : 0]); ys.push(mode === 'side' ? p[1] : p[2], mode === 'side' ? 0 : o.T[2]); }
  xs.push(cam.x, cam.z); ys.push(cam.y, cam.z);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const span = Math.max(x1 - x0, y1 - y0, 2.5) * 1.25, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, s = Math.min(bw, bh - 12) / span;
  const X = v => bx + bw / 2 + (v - cx) * s, Y = v => by + 12 + (bh - 12) / 2 - (v - cy) * s;
  if (mode === 'side') { c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(bx, Y(0)); c.lineTo(bx + bw, Y(0)); c.stroke(); }
  const sxp = mode === 'side' ? o.T[2] + (o.sz || 0) : o.T[0], syp = mode === 'side' ? o.T[1] : o.T[2];
  c.fillStyle = '#8fe3cf'; c.beginPath(); c.arc(X(mode === 'side' ? (o.sz || 0) : (o.sx || 0)), Y(mode === 'side' ? o.T[1] * .6 : (o.sz || 0)), 3.2, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.setLineDash([2, 2]); c.beginPath(); P.forEach((p, i) => { const a = X(mode === 'side' ? p[2] : p[0]), b = Y(mode === 'side' ? p[1] : p[2]); i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke(); c.setLineDash([]);
  const px = X(mode === 'side' ? cam.z : cam.x), py = Y(mode === 'side' ? cam.y : cam.z);
  const dir = mode === 'side' ? -cam.pitch : PI / 2 - cam.yaw - PI, fov = Math.atan(mode === 'side' ? .5 / cam.f : (W / H) * .5 / cam.f);
  const ang = mode === 'side' ? -cam.pitch : -(PI / 2 - cam.yaw);
  const a0 = (mode === 'side' ? 0 : 0) + ang - fov, a1 = ang + fov, L = 26;
  c.fillStyle = 'rgba(255,106,77,.22)'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a0) * L, py + Math.sin(a0) * L); c.lineTo(px + Math.cos(a1) * L, py + Math.sin(a1) * L); c.fill();
  c.fillStyle = '#ff6a4d'; c.beginPath(); c.arc(px, py, 3, 0, TAU); c.fill();
  c.restore(); void dir; void sxp; void syp;
}

/* ---------- public draw ---------- */
const KIND = {};
function draw(c, sp, tt, stt) {
  NOW = tt;
  const k = sp.k || 'scene';
  if (k === 'scene') { const cam = scene3d(c, sp, tt, stt); if (sp.inset || sp.cam) inset(c, sp, stt, cam); return; }
  (KIND[k] || KIND.scene)(c, sp, tt, stt);
}
return { W, H, TAU, PI, draw, KIND, _: { clamp, lerp, ease, eo, ei, sm, R, hsl, css, mix, mul, nz, FONT, scene3d, SP, LOOK, MV, SUB, camK, tr, pj, postFx, setNow: t => { NOW = t; } } };
})();
