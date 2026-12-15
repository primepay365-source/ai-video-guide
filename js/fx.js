/* AI video guide: 2D renderers for editing demos (transitions, speed, keyframes, text, pacing, sound, grade, VFX),
   Claude document previews and composition guides. Clips are rendered by the 3D engine into shared buffers. */
(() => {
'use strict';
const { W, H, TAU, PI, KIND } = VG, { clamp, lerp, ease, eo, ei, sm, R, hsl, css, mix, nz, FONT, scene3d, MV, SUB, LOOK, SP, camK, tr, pj, postFx } = VG._;

/* ---------- clips ---------- */
const CL = {
  A: { w: 'studio', s: 'perfume', m: 'orbit', hue: 18, d: 9 },
  B: { w: 'city', tod: 'night', s: 'storefront', m: 'pushin', d: 9 },
  C: { w: 'nature', tod: 'golden', s: 'person', look: 'linen', m: 'drift', d: 10, D: 5 },
  D: { w: 'table', s: 'bowl', m: 'topdown', hue: 28, d: 12, D: 1.8 },
  E: { w: 'studio', s: 'person', look: 'sport', hue: 200, m: 'static', D: 3.4, ty: 1.1 },
  F: { w: 'road', s: 'car', hue: 0, m: 'carchase', d: 8 },
  G: { w: 'void', s: 'machine', var: 'device', m: 'orbit', hue: 210, d: 9 },
  H: { w: 'room', var: 'light', s: 'person', look: 'def', m: 'drift', d: 10, D: 5 },
  K: { w: 'studio', s: 'person', look: 'sport', hue: 125, m: 'static', D: 3.4, ty: 1.1 },
  P: { w: 'clear', s: 'person', look: 'sport', m: 'static', D: 3.4, ty: 1.1 },
  M: { w: 'clear', s: 'person', look: 'sport', m: 'sideTrack', D: 4.2, ty: 1.1, d: 5 },
  N: { w: 'studio', s: 'phone', hue: 260, m: 'static', D: 2.1, dark: 1 },
  S: { w: 'nature', tod: 'golden', s: 'none', m: 'static', D: 8, ty: 3 },
  L: { w: 'city', tod: 'dusk', s: 'person', look: 'coat', m: 'track', d: 8, D: 5 }
};
const BUF = [];
function buf(i, c) { const s = c.getTransform().a, pw = Math.round(W * s), ph = Math.round(H * s); let b = BUF[i]; if (!b) { b = document.createElement('canvas').getContext('2d'); BUF[i] = b; } if (b.canvas.width !== pw || b.canvas.height !== ph) { b.canvas.width = pw; b.canvas.height = ph; } b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, pw, ph); b.setTransform(s, 0, 0, s, 0, 0); return b; }
const lastCam = {};
function clip(i, id, tt, c, over) { const b = buf(i, c); const sp = over ? Object.assign({}, CL[id], over) : CL[id]; lastCam[i] = scene3d(b, sp, tt, null, true); VG._.setNow(tt); return b.canvas; }
const img = (c, cv, x = 0, y = 0, w = W, h = H) => c.drawImage(cv, x, y, w, h);
const part = (c, cv, sx, sy, sw, sh, dx, dy, dw, dh) => { const k = cv.width / W; c.drawImage(cv, sx * k, sy * k, Math.max(1, sw * k), Math.max(1, sh * k), dx, dy, dw, dh); };
const loopU = (sp, tt, d = 4.5) => (((tt + (sp.ph || 0)) % (sp.d || d)) / (sp.d || d));
function tag(c, t, x, y, al = 'left') { c.save(); c.font = `600 9px ${FONT}`; const w = c.measureText(t).width + 10; const X = al === 'right' ? x - w : x; c.fillStyle = 'rgba(10,8,14,.72)'; c.beginPath(); c.roundRect ? c.roundRect(X, y, w, 15, 7) : c.rect(X, y, w, 15); c.fill(); c.fillStyle = '#fff'; c.fillText(t, X + 5, y + 10.5); c.restore(); }
function bar(c, u, a, b) { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, H - 3, W, 3); c.fillStyle = 'rgba(255,106,77,.9)'; c.fillRect(a * W, H - 3, (b - a) * W, 3); c.fillStyle = '#fff'; c.fillRect(u * W - 1, H - 5, 2, 5); }
function tint(cv, col, comp = 'multiply') { const b = buf(5, { getTransform: () => ({ a: cv.width / W }) }); b.drawImage(cv, 0, 0, W, H); b.globalCompositeOperation = comp; b.fillStyle = col; b.fillRect(0, 0, W, H); b.globalCompositeOperation = 'destination-in'; b.drawImage(cv, 0, 0, W, H); b.globalCompositeOperation = 'source-over'; return b.canvas; }
function rgbSplit(c, cv, d) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); const r = tint(cv, '#ff0000'); c.save(); c.globalCompositeOperation = 'lighter'; img(c, r, d, 0); const g = tint(cv, '#00ffff'); img(c, g, -d, 0); c.restore(); }
function small(cv, f) { const b = buf(6, { getTransform: () => ({ a: f }) }); b.imageSmoothingEnabled = true; b.drawImage(cv, 0, 0, W, H); return b.canvas; }
function pixel(c, cv, f) { const s = small(cv, f); c.save(); c.imageSmoothingEnabled = false; img(c, s); c.restore(); }
function blur(c, cv, f) { const s = small(cv, f); c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; img(c, s); c.restore(); }
function star(c, x, y, r, n = 5) { c.moveTo(x, y - r); for (let i = 1; i < n * 2; i++) { const a = -PI / 2 + i * PI / n, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
function heart(c, x, y, r) { c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .6, y - r * 1.3, x, y - r * .4); c.bezierCurveTo(x + r * .6, y - r * 1.3, x + r * 1.6, y - r * .2, x, y + r * .9); }
const backOut = t => { const s = 1.70158; return 1 + (s + 1) * ((t - 1) ** 3) + s * ((t - 1) ** 2); };
const elastic = t => t <= 0 ? 0 : t >= 1 ? 1 : (2 ** (-10 * t)) * Math.sin((t * 10 - .75) * (TAU / 3)) + 1;
const bounceE = t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) { t -= 1.5 / d; return n * t * t + .75; } if (t < 2.5 / d) { t -= 2.25 / d; return n * t * t + .9375; } t -= 2.625 / d; return n * t * t + .984375; };

/* ---------- transitions ---------- */
const DV = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] };
function clipRun(c, fn, draw) { c.save(); c.beginPath(); fn(); c.clip(); draw(); c.restore(); }
const T = {
  cut: (c, a, b, q) => img(c, q < .5 ? a : b),
  fade: (c, a, b, q) => { img(c, a); c.globalAlpha = sm(q); img(c, b); c.globalAlpha = 1; },
  black: (c, a, b, q) => { img(c, q < .5 ? a : b); c.fillStyle = `rgba(0,0,0,${1 - Math.abs(q * 2 - 1)})`; c.fillRect(0, 0, W, H); },
  white: (c, a, b, q) => { img(c, q < .5 ? a : b); c.fillStyle = `rgba(255,255,255,${1 - Math.abs(q * 2 - 1)})`; c.fillRect(0, 0, W, H); },
  additive: (c, a, b, q) => { c.globalAlpha = 1 - q * .5; img(c, a); c.globalAlpha = q; c.globalCompositeOperation = 'lighter'; img(c, b); c.globalCompositeOperation = 'source-over'; c.globalAlpha = clamp(q * 2 - 1); img(c, b); c.globalAlpha = 1; },
  luma: (c, a, b, q) => { img(c, a); c.globalAlpha = clamp(q * 1.6); c.globalCompositeOperation = 'screen'; img(c, b); c.globalCompositeOperation = 'source-over'; c.globalAlpha = clamp(q * 2 - 1); img(c, b); c.globalAlpha = 1; },
  film: (c, a, b, q) => { T.fade(c, a, b, q); c.fillStyle = `rgba(255,230,200,${Math.sin(q * PI) * .18 * (.6 + Math.random() * .4)})`; c.fillRect(0, 0, W, H); postFx(c, 'grain', { t: 0 }); },
  wipe: (c, a, b, q, d = 'r') => { img(c, a); const [dx, dy] = DV[d]; clipRun(c, () => dx > 0 ? c.rect(0, 0, W * q, H) : dx < 0 ? c.rect(W * (1 - q), 0, W * q, H) : dy > 0 ? c.rect(0, 0, W, H * q) : c.rect(0, H * (1 - q), W, H * q), () => img(c, b)); c.fillStyle = 'rgba(255,255,255,.85)'; if (dx) c.fillRect(dx > 0 ? W * q - 1 : W * (1 - q) - 1, 0, 2, H); else c.fillRect(0, dy > 0 ? H * q - 1 : H * (1 - q) - 1, W, 2); },
  diag: (c, a, b, q) => { img(c, a); const x = lerp(-H, W, q); clipRun(c, () => { c.moveTo(-10, -10); c.lineTo(x + H, -10); c.lineTo(x, H + 10); c.lineTo(-10, H + 10); }, () => img(c, b)); },
  clock: (c, a, b, q) => { img(c, a); clipRun(c, () => { c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, 400, -PI / 2, -PI / 2 + q * TAU); }, () => img(c, b)); },
  iris: (c, a, b, q, d) => { if (d === 'out') { img(c, b); clipRun(c, () => c.arc(W / 2, H / 2, (1 - q) * 180, 0, TAU), () => img(c, a)); } else { img(c, a); clipRun(c, () => c.arc(W / 2, H / 2, q * 180, 0, TAU), () => img(c, b)); } },
  barn: (c, a, b, q, d) => { img(c, a); clipRun(c, () => d === 'v' ? c.rect(0, H / 2 - H / 2 * q, W, H * q) : c.rect(W / 2 - W / 2 * q, 0, W * q, H), () => img(c, b)); },
  blinds: (c, a, b, q) => { img(c, a); clipRun(c, () => { for (let i = 0; i < 8; i++) c.rect(i * W / 8, 0, W / 8 * sm(q), H); }, () => img(c, b)); },
  checker: (c, a, b, q) => { img(c, a); clipRun(c, () => { for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const k = clamp(q * 2 - R(i * 5 + j)), w = W / 8, h = H / 5; c.rect(i * w + w / 2 * (1 - k), j * h + h / 2 * (1 - k), w * k, h * k); } }, () => img(c, b)); },
  shape: (c, a, b, q, d) => { img(c, a); clipRun(c, () => d === 'heart' ? heart(c, W / 2, H / 2, ei(q) * 260) : star(c, W / 2, H / 2, ei(q) * 330), () => img(c, b)); },
  slide: (c, a, b, q, d = 'l') => { const [dx, dy] = DV[d], e = eo(q); img(c, a); img(c, b, -dx * W * (1 - e), -dy * H * (1 - e)); },
  push: (c, a, b, q, d = 'l') => { const [dx, dy] = DV[d], e = ease(q); img(c, a, dx * W * e, dy * H * e); img(c, b, dx * W * (e - 1), dy * H * (e - 1)); },
  bounce: (c, a, b, q, d = 'u') => { const [dx, dy] = DV[d], e = backOut(clamp(q)); img(c, a); img(c, b, -dx * W * (1 - e), -dy * H * (1 - e)); },
  zoom: (c, a, b, q, d) => {
    if (d === 'out') { const s1 = lerp(1, .2, ei(q)); img(c, b, W / 2 - W * lerp(2, 1, eo(q)) / 2, H / 2 - H * lerp(2, 1, eo(q)) / 2, W * lerp(2, 1, eo(q)), H * lerp(2, 1, eo(q))); c.globalAlpha = 1 - clamp(q * 2 - .8); img(c, a, W / 2 - W * s1 / 2, H / 2 - H * s1 / 2, W * s1, H * s1); c.globalAlpha = 1; return; }
    const cv = q < .5 ? a : b, s = q < .5 ? 1 + ei(q * 2) * 2.5 : 1 + (1 - eo((q - .5) * 2)) * 2.5;
    img(c, cv, W / 2 - W * s / 2, H / 2 - H * s / 2, W * s, H * s);
    c.globalAlpha = .22; for (let i = 1; i < 5; i++) { const z = s * (1 + i * .06 * Math.sin(q * PI)); img(c, cv, W / 2 - W * z / 2, H / 2 - H * z / 2, W * z, H * z); } c.globalAlpha = 1;
  },
  through: (c, a, b, q) => { const cv = q < .5 ? a : b, s = q < .5 ? 1 + ei(q * 2) * 6 : 1 + (1 - eo((q - .5) * 2)) * 6; img(c, cv, W / 2 - W * s / 2, H / 2 - H * s / 2, W * s, H * s); c.fillStyle = `rgba(0,0,0,${1 - Math.abs(q * 2 - 1) ** .6})`; c.fillRect(0, 0, W, H); },
  spinzoom: (c, a, b, q) => { const cv = q < .5 ? a : b, k = q < .5 ? ei(q * 2) : 1 - eo((q - .5) * 2); c.save(); c.translate(W / 2, H / 2); c.rotate(k * PI * (q < .5 ? 1 : -1)); c.scale(1 + k * 2, 1 + k * 2); img(c, cv, -W / 2, -H / 2); c.restore(); },
  whip: (c, a, b, q, d = 'l') => { const [dx, dy] = DV[d], e = ease(q), off = e * (dx ? W : H); c.save(); for (let i = 0; i < 6; i++) { c.globalAlpha = i ? .22 : 1; const o2 = off + i * 10 * Math.sin(q * PI) * (dx ? 1 : 0), o3 = off + i * 10 * Math.sin(q * PI) * (dy ? 1 : 0); img(c, a, dx * (dx ? o2 : 0), dy * (dy ? o3 : 0)); img(c, b, dx * ((dx ? o2 : 0) - W), dy * ((dy ? o3 : 0) - H)); } c.restore(); },
  spin: (c, a, b, q, d) => { const s = d === 'ccw' ? -1 : 1, cv = q < .5 ? a : b, ang = q < .5 ? ei(q * 2) * PI : -(1 - eo((q - .5) * 2)) * PI; c.save(); c.translate(W / 2, H / 2); c.rotate(ang * s); const z = 1 + Math.abs(ang) * .35; c.scale(z, z); img(c, cv, -W / 2, -H / 2); c.globalAlpha = .2; for (let i = 1; i < 4; i++) { c.rotate(-.06 * s * Math.sin(q * PI)); img(c, cv, -W / 2, -H / 2); } c.restore(); },
  roll: (c, a, b, q) => { const cv = q < .5 ? a : b, ang = (q < .5 ? ei(q * 2) : -(1 - eo((q - .5) * 2))) * PI / 2; c.save(); c.translate(W / 2, H / 2); c.rotate(ang); c.scale(1.9, 1.9); img(c, cv, -W / 2, -H / 2); c.restore(); },
  glitch: (c, a, b, q) => { img(c, q < .5 ? a : b); const k = Math.sin(q * PI); for (let i = 0; i < 9; i++) { const y = R(i + Math.floor(q * 20)) * H, h = 4 + R(i * 3) * 16, cv = R(i + 9 + Math.floor(q * 30)) > .5 ? a : b; part(c, cv, 0, y, W, h, (R(i * 7 + Math.floor(q * 40)) - .5) * 40 * k, y, W, h); } c.fillStyle = `rgba(255,0,90,${.12 * k})`; c.fillRect(0, R(Math.floor(q * 30)) * H, W, 6); },
  rgb: (c, a, b, q) => { const cv = q < .5 ? a : b, d = Math.sin(q * PI) * 10; if (d < .5) img(c, cv); else rgbSplit(c, cv, d); },
  pixel: (c, a, b, q) => { const cv = q < .5 ? a : b, k = Math.sin(q * PI); if (k < .05) img(c, cv); else pixel(c, cv, lerp(1, .04, k)); },
  blur: (c, a, b, q) => { const cv = q < .5 ? a : b, k = Math.sin(q * PI); if (k < .05) img(c, cv); else blur(c, cv, lerp(1, .06, k)); },
  ripple: (c, a, b, q) => { const k = Math.sin(q * PI); for (let y = 0; y < H; y += 4) { const off = Math.sin(y * .12 + q * 20) * 14 * k; part(c, a, 0, y, W, 4, off, y, W, 4); } c.globalAlpha = sm(q); for (let y = 0; y < H; y += 4) { const off = Math.sin(y * .12 + q * 20) * 14 * k; part(c, b, 0, y, W, 4, off, y, W, 4); } c.globalAlpha = 1; },
  stretch: (c, a, b, q, d) => { const cv = q < .5 ? a : b, k = q < .5 ? ei(q * 2) : 1 - eo((q - .5) * 2), s = 1 + k * 6; if (d === 'v') img(c, cv, 0, H / 2 - H * s / 2, W, H * s); else img(c, cv, W / 2 - W * s / 2, 0, W * s, H); },
  shake: (c, a, b, q) => { const k = Math.sin(q * PI) * 14; img(c, q < .5 ? a : b, nz(q * 40, 1) * k, nz(q * 44, 2) * k, W, H); },
  flash: (c, a, b, q) => { img(c, q < .5 ? a : b); c.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - Math.abs(q - .5) * 5)})`; c.fillRect(0, 0, W, H); },
  burn: (c, a, b, q) => { img(c, q < .6 ? a : b); const k = Math.sin(q * PI); c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const x = W * (.2 + i * .3), y = H * (.3 + R(i) * .4), r = k * (80 + i * 30), g = c.createRadialGradient(x, y, 0, x, y, r + 1); g.addColorStop(0, `rgba(255,240,200,${k})`); g.addColorStop(.4, `rgba(255,120,30,${k * .8})`); g.addColorStop(1, 'rgba(120,20,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); } c.restore(); },
  leak: (c, a, b, q) => { T.fade(c, a, b, q); const k = Math.sin(q * PI); c.save(); c.globalCompositeOperation = 'screen'; const g = c.createLinearGradient(lerp(-W, W, q), 0, lerp(0, W * 2, q), H); g.addColorStop(0, 'rgba(255,90,40,0)'); g.addColorStop(.5, `rgba(255,150,70,${.85 * k})`); g.addColorStop(1, 'rgba(255,60,120,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); },
  flare: (c, a, b, q) => { img(c, q < .5 ? a : b); const x = lerp(-40, W + 40, q), k = Math.sin(q * PI); c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, H * .4, 0, x, H * .4, 120); g.addColorStop(0, `rgba(255,255,240,${k})`); g.addColorStop(.3, `rgba(140,190,255,${k * .4})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = `rgba(150,200,255,${k * .7})`; c.fillRect(0, H * .4 - 1, W, 2); c.restore(); },
  ink: (c, a, b, q) => { img(c, a); clipRun(c, () => { for (let i = 0; i < 9; i++) { const r = ei(clamp(q * 1.6 - R(i) * .6)) * (90 + R(i + 1) * 60); c.moveTo(W * R(i + 2) + r, H * R(i + 3)); c.arc(W * R(i + 2), H * R(i + 3), r, 0, TAU); } }, () => img(c, b)); },
  brush: (c, a, b, q) => { img(c, a); clipRun(c, () => { const x = lerp(-30, W + 60, ease(q)); c.moveTo(-10, -10); for (let y = -10; y <= H + 10; y += 8) c.lineTo(x + Math.sin(y * .25) * 14 + R(y) * 10, y); c.lineTo(-10, H + 10); }, () => img(c, b)); },
  smoke: (c, a, b, q) => { T.fade(c, a, b, q); const k = Math.sin(q * PI); for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(230,230,236,${k * .25})`; c.beginPath(); c.arc(W * R(i) + q * 40, H * R(i + 3) - q * 30, 30 + R(i + 1) * 40, 0, TAU); c.fill(); } },
  textmask: (c, a, b, q) => { img(c, a); c.save(); const s = lerp(1, 18, ei(q)); c.translate(W / 2, H / 2); c.scale(s, s); c.font = `900 46px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.beginPath(); c.rect(-W, -H, 0, 0); const m = buf(7, { getTransform: () => ({ a: a.width / W }) }); c.restore(); m.save(); m.translate(W / 2, H / 2); m.scale(s, s); m.font = `900 46px ${FONT}`; m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillStyle = '#fff'; m.fillText('NEW', 0, 2); m.restore(); m.globalCompositeOperation = 'source-in'; m.drawImage(b, 0, 0, W, H); m.globalCompositeOperation = 'source-over'; if (q > .85) { c.globalAlpha = (q - .85) / .15; img(c, b); c.globalAlpha = 1; } img(c, m.canvas); },
  cube: (c, a, b, q, d = 'l') => { const e = ease(q), wa = W * (1 - e), wb = W * e; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); img(c, a, 0, H * e * .06, wa, H * (1 - e * .12)); c.fillStyle = `rgba(0,0,0,${e * .6})`; c.fillRect(0, 0, wa, H); img(c, b, wa, H * (1 - e) * .06, wb, H * (1 - (1 - e) * .12)); c.fillStyle = `rgba(0,0,0,${(1 - e) * .6})`; c.fillRect(wa, 0, wb, H); },
  flip: (c, a, b, q) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); const k = q < .5 ? 1 - ease(q * 2) : ease((q - .5) * 2); img(c, q < .5 ? a : b, W / 2 - W * k / 2, 0, W * k, H); },
  fold: (c, a, b, q) => { img(c, b); const k = 1 - ease(q); img(c, a, 0, 0, W, H * k); c.fillStyle = `rgba(0,0,0,${q * .5})`; c.fillRect(0, 0, W, H * k); },
  split: (c, a, b, q) => { img(c, b); const e = ease(q) * H / 2; part(c, a, 0, 0, W, H / 2, 0, -e, W, H / 2); part(c, a, 0, H / 2, W, H / 2, 0, H / 2 + e, W, H / 2); },
  mirror: (c, a, b, q) => { const cv = q < .5 ? a : b, k = Math.sin(q * PI); img(c, cv); if (k > .05) { c.save(); c.globalAlpha = k; c.translate(W, 0); c.scale(-1, 1); part(c, cv, 0, 0, W / 2, H, 0, 0, W / 2, H); c.restore(); } },
  kaleido: (c, a, b, q) => { const cv = q < .5 ? a : b, k = Math.sin(q * PI); img(c, cv); if (k < .05) return; c.save(); c.globalAlpha = k; c.translate(W / 2, H / 2); for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6 + q * 2); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 200, 0, TAU / 6); c.clip(); img(c, cv, -W / 2, -H / 2); c.restore(); } c.restore(); },
  morph: (c, a, b, q) => { const k = Math.sin(q * PI); for (let y = 0; y < H; y += 5) { const off = Math.sin(y * .08 + q * 8) * 8 * k; part(c, a, 0, y, W, 5, off, y, W, 5); } c.globalAlpha = sm(q); for (let y = 0; y < H; y += 5) { const off = Math.sin(y * .08 + q * 8 + 1) * 8 * k; part(c, b, 0, y, W, 5, -off, y, W, 5); } c.globalAlpha = 1; },
  tile: (c, a, b, q) => { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const k = clamp(q * 1.8 - (i + j) * .08), w = W / 6, h = H / 4, sx = Math.abs(Math.cos(k * PI)), cv = k < .5 ? a : b; part(c, cv, i * w, j * h, w, h, i * w + w * (1 - sx) / 2, j * h, w * sx, h); } },
  zoomblur: (c, a, b, q) => { const cv = q < .5 ? a : b, k = Math.sin(q * PI); img(c, cv); c.globalAlpha = .2; for (let i = 1; i < 7; i++) { const z = 1 + i * .07 * k; img(c, cv, W / 2 - W * z / 2, H / 2 - H * z / 2, W * z, H * z); } c.globalAlpha = 1; },
  warp: (c, a, b, q) => { const cv = q < .5 ? a : b, k = Math.sin(q * PI); for (let x = 0; x < W; x += 4) { const s = 1 + Math.sin(x * .05 + q * 10) * .3 * k; part(c, cv, x, 0, 4, H, x, H / 2 - H * s / 2, 4, H * s); } },
  invisible: (c, a, b, q) => { const e = ease(q), x = lerp(W + 40, -W - 40, e); img(c, q < .5 ? a : b); c.fillStyle = '#0b0a0d'; c.fillRect(x, 0, W, H); },
  match: (c, a, b, q) => { img(c, q < .5 ? a : b); c.strokeStyle = 'rgba(255,255,255,.7)'; c.setLineDash([4, 3]); c.lineWidth = 1.5; c.beginPath(); c.arc(W / 2, H / 2, 42, 0, TAU); c.stroke(); c.setLineDash([]); }
};
const SEQ = {
  jump: (c, sp, tt, u) => { const k = Math.floor(u * 4); img(c, clip(0, 'E', tt + k * 2.3, c, { m: 'handheld' }), k % 2 ? -14 : 0, k % 2 ? -10 : 0, W * (k % 2 ? 1.12 : 1), H * (k % 2 ? 1.12 : 1)); return [.25, .5, .75]; },
  cutaway: (c, sp, tt, u) => { img(c, clip(0, u > .38 && u < .62 ? 'D' : 'H', tt, c)); return [.38, .62]; },
  cross: (c, sp, tt, u) => { const k = Math.floor(u * 6); img(c, clip(0, k % 2 ? 'F' : 'L', tt, c)); return [1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6]; },
  smash: (c, sp, tt, u) => { if (u < .5) img(c, clip(0, 'H', tt, c)); else { const k = Math.max(0, 1 - (u - .5) * 6); img(c, clip(0, 'F', tt, c), nz(tt * 30, 1) * 10 * k, nz(tt * 33, 2) * 10 * k); c.fillStyle = `rgba(255,255,255,${k})`; c.fillRect(0, 0, W, H); } return [.5]; },
  action: (c, sp, tt, u) => { if (u < .5) img(c, clip(0, 'L', tt, c)); else img(c, clip(0, 'L', tt, c, { D: 1.6, ty: 1.4 })); return [.5]; },
  jcut: (c, sp, tt, u) => { img(c, clip(0, u < .55 ? 'H' : 'C', tt, c)); return [.55]; },
  lcut: (c, sp, tt, u) => { img(c, clip(0, u < .45 ? 'H' : 'C', tt, c)); return [.45]; }
};
function strip(c, u, cuts, sp) {
  const y = H - 30; c.fillStyle = 'rgba(8,6,12,.82)'; c.fillRect(0, y, W, 30);
  const cols = ['#ff6a4d', '#8fe3cf', '#c9a8ff', '#ffd27a', '#7fb3ff', '#ff9ac2'];
  const pts = [0, ...cuts, 1];
  for (let i = 0; i < pts.length - 1; i++) { c.fillStyle = cols[i % cols.length]; c.fillRect(pts[i] * W + 1, y + 4, (pts[i + 1] - pts[i]) * W - 2, 10); }
  let ap = pts; if (sp.id === 'jcut') ap = [0, .38, 1]; if (sp.id === 'lcut') ap = [0, .62, 1];
  for (let i = 0; i < ap.length - 1; i++) { c.fillStyle = css(mix([40, 40, 50], [255, 255, 255], .25)); c.fillRect(ap[i] * W + 1, y + 17, (ap[i + 1] - ap[i]) * W - 2, 9); c.strokeStyle = cols[i % cols.length]; c.beginPath(); for (let x = ap[i] * W + 2; x < ap[i + 1] * W - 2; x += 2) { const h = 1 + Math.abs(Math.sin(x * .7 + i)) * 3.5; c.moveTo(x, y + 21.5 - h); c.lineTo(x, y + 21.5 + h); } c.stroke(); }
  c.fillStyle = '#fff'; c.fillRect(u * W - 1, y, 2, 30);
}
KIND.tr = (c, sp, tt) => {
  const u = loopU(sp, tt), len = sp.len || .26, a0 = .37, q = clamp((u - a0) / len);
  if (SEQ[sp.id]) { const cuts = SEQ[sp.id](c, sp, tt, u); strip(c, u, cuts, sp); return; }
  const ida = sp.a || 'A', idb = sp.b || 'B';
  if (q <= 0) img(c, clip(0, ida, tt, c));
  else if (q >= 1) img(c, clip(1, idb, tt, c));
  else { const a = clip(0, ida, tt, c), b = clip(1, idb, tt, c); c.save(); (T[sp.id] || T.fade)(c, a, b, q, sp.dir, u, tt); c.restore(); }
  if (sp.id === 'cut' || sp.tl) strip(c, u, [a0 + len / 2], sp); else bar(c, u, a0, a0 + len);
};

/* ---------- speed ramps ---------- */
const CV = {
  normal: u => 1, slow: u => .45, slow25: u => .25, fast: u => 2.2, rampin: u => lerp(2.2, .25, sm(clamp((u - .3) / .3))), rampout: u => lerp(.25, 2.2, sm(clamp((u - .4) / .3))),
  hero: u => lerp(lerp(2.4, .12, sm(clamp((u - .28) / .12))), 2.4, sm(clamp((u - .62) / .12))), montage: u => 1.25 + Math.sin(u * TAU * 3) * 1.05, bullet: u => u > .38 && u < .72 ? .04 : 2.3,
  jumper: u => lerp(.25, 2.6, Math.sin(u * PI)), flashin: u => lerp(4, .8, sm(clamp(u / .35))), flashout: u => lerp(.8, 4, sm(clamp((u - .6) / .35))),
  reverse: u => -1.2, freeze: u => u > .42 && u < .7 ? 0 : 1.6, boomerang: u => u < .5 ? 1.8 : -1.8, stutter: u => (u * 10) % 1 < .5 ? 2 : 0,
  beat: u => .5 + ((u * 8) % 1 < .22 ? 2.6 : 0), smooth: u => .3, blend: u => .3, hyper: u => 3.2, timelapse: u => 3.6, ramp2beat: u => lerp(.3, 3, ((u * 4) % 1) ** 3)
};
function integ(fn) { const a = [0]; let s = 0; for (let i = 1; i <= 200; i++) { s += fn((i - .5) / 200) / 200; a.push(s); } return a; }
const ITG = {};
KIND.speed = (c, sp, tt, stt) => {
  const u = loopU(sp, tt, 5), fn = CV[sp.id] || CV.normal, tb = ITG[sp.id] || (ITG[sp.id] = integ(fn)), d = tb[Math.round(u * 200)];
  if (sp.subj === 'jump') {
    const ph = sp.id === 'stutter' ? Math.floor(d * 8) / 8 : d, jy = Math.abs(Math.sin(ph * PI * 2)) * .9;
    scene3d(c, { w: 'studio', hue: 280, s: 'person', look: 'sport', m: 'static', D: 4.6, ty: 1.2, jy, noseam: 1, nohold: 1 }, tt, null, true);
  } else if (sp.subj === 'city') {
    scene3d(c, { w: 'city', tod: 'dusk', s: 'none', m: 'speedFwd', posx: -50 + (d * 30) % 60, noseam: 1 }, tt, null, true);
  } else {
    const x = -28 + d * 26;
    scene3d(c, { w: 'road', tod: sp.tod, s: 'car', hue: sp.hue ?? 350, m: 'speedTrack', posx: x, noseam: 1, D: 6 }, tt, null, true);
    const v = Math.abs(fn(u));
    if (v > 1.5 || sp.id === 'blend') { c.save(); c.globalAlpha = sp.id === 'blend' ? .3 : .16; const cv = c.canvas; for (let i = 1; i < 4; i++) c.drawImage(cv, (sp.id === 'blend' ? -10 : -6) * i * (sp.id === 'blend' ? 1 : v / 2), 0, W, H); c.restore(); }
  }
  const y = H - 34; c.fillStyle = 'rgba(8,6,12,.8)'; c.fillRect(0, y, W, 34);
  const lo = -2, hi = 4, Y = v => y + 30 - (clamp(v, lo, hi) - lo) / (hi - lo) * 26;
  c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(0, Y(1)); c.lineTo(W, Y(1)); c.stroke();
  c.strokeStyle = '#ff6a4d'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i <= 96; i++) { const x = i / 96 * W, v = fn(i / 96); i ? c.lineTo(x, Y(v)) : c.moveTo(x, Y(v)); } c.stroke(); c.lineWidth = 1;
  c.fillStyle = '#fff'; c.beginPath(); c.arc(u * W, Y(fn(u)), 3, 0, TAU); c.fill();
  c.font = `600 9px ${FONT}`; c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText(`${fn(u).toFixed(2)}x`, 6, y + 10);
};
MV.speedFwd = { f: (p, o, t) => ({ x: Math.sin(t * 3) * .05, y: 1.7, z: o.posx || 0, yaw: 0, pitch: 0, roll: 0, f: o.f * .9 }) };
MV.compose = { f: (p, o) => { o.sx = o.posx || 0; return { x: 0, y: o.h, z: -o.D, yaw: 0, pitch: Math.atan2(o.T[1] - o.h, o.D), roll: 0, f: o.f }; } };
MV.speedTrack = { f: (p, o) => { o.sx = o.posx || 0; o.T = [o.sx, o.T[1], 0]; return { x: o.sx - .3, y: o.T[1] + .5, z: -o.D, yaw: .05, pitch: -.08, roll: 0, f: o.f }; } };

/* ---------- keyframes ---------- */
const EZ = { linear: t => t, ease, out: eo, in: ei, back: backOut, elastic, bounce: bounceE, hold: t => t < 1 ? 0 : 1 };
const KF = {
  kenburns: { g: 's', f: (u) => { const q = clamp(u); return { s: lerp(1, 1.35, q), x: lerp(0, -22, q), y: lerp(0, -8, q) }; }, keys: [0, 1], e: 'linear' },
  punch: { g: 's', f: (u, e) => ({ s: u < .45 ? 1 : 1.3 }), keys: [.45], e: 'hold' },
  zoomslow: { g: 's', f: (u, e) => ({ s: lerp(1, 1.25, e(clamp((u - .1) / .8))) }), keys: [.1, .9], e: 'linear' },
  zoomout: { g: 's', f: (u, e) => ({ s: lerp(1.5, 1, e(clamp((u - .15) / .6))) }), keys: [.15, .75], e: 'out' },
  pan: { g: 'x', f: (u, e) => ({ s: 1.4, x: lerp(40, -40, e(clamp((u - .1) / .8))) }), keys: [.1, .9], e: 'ease' },
  rotatein: { g: 'r', f: (u, e) => ({ r: lerp(-.6, 0, e(clamp((u - .15) / .45))), s: lerp(.5, 1, e(clamp((u - .15) / .45))) }), keys: [.15, .6], e: 'out' },
  pop: { g: 's', f: (u, e) => ({ s: lerp(0, 1, e(clamp((u - .15) / .3))) }), keys: [.15, .45], e: 'back' },
  slidein: { g: 'x', f: (u, e) => ({ x: lerp(-W, 0, e(clamp((u - .15) / .35))) }), keys: [.15, .5], e: 'out' },
  slideout: { g: 'x', f: (u, e) => ({ x: lerp(0, W, e(clamp((u - .45) / .35))) }), keys: [.45, .8], e: 'in' },
  bounce: { g: 'y', f: (u, e) => ({ y: lerp(-H, 0, e(clamp((u - .15) / .5))) }), keys: [.15, .65], e: 'bounce' },
  elastic: { g: 's', f: (u, e) => ({ s: lerp(.3, 1, e(clamp((u - .15) / .55))) }), keys: [.15, .7], e: 'elastic' },
  wiggle: { g: 'x', f: (u) => ({ x: nz(u * 30, 1) * 8, y: nz(u * 27, 3) * 5, r: nz(u * 20, 5) * .03, s: 1.08 }), keys: [], e: 'linear' },
  shake: { g: 'x', f: (u) => { const k = u > .4 && u < .6 ? 1 - (u - .4) / .2 : 0; return { x: nz(u * 90, 1) * 14 * k, y: nz(u * 80, 2) * 10 * k, s: 1.1 }; }, keys: [.4, .6], e: 'linear' },
  beat: { g: 's', f: (u) => ({ s: 1 + Math.max(0, 1 - ((u * 4) % 1) * 5) * .12 }), keys: [0, .25, .5, .75], e: 'out' },
  opacity: { g: 'a', f: (u, e) => ({ a: u < .5 ? e(clamp((u - .1) / .3)) : 1 - e(clamp((u - .6) / .3)) }), keys: [.1, .4, .6, .9], e: 'ease' },
  crop: { g: 'c', f: (u, e) => ({ c: e(clamp((u - .15) / .5)) }), keys: [.15, .65], e: 'ease' },
  pip: { g: 's', f: (u, e) => { const q = e(clamp((u - .2) / .35)); return { s: lerp(1, .38, q), x: lerp(0, 72, q), y: lerp(0, -42, q), b: q }; }, keys: [.2, .55], e: 'ease' },
  tilt3d: { g: 'r', f: (u, e) => ({ sx: Math.cos(lerp(1.2, 0, e(clamp((u - .15) / .5)))), s: .9 }), keys: [.15, .65], e: 'out' },
  reframe: { g: 'x', f: (u, e) => ({ v: 1, x: lerp(-60, 60, e(clamp((u - .1) / .8))) }), keys: [.1, .9], e: 'ease' },
  detail: { g: 's', f: (u, e) => { const q = u < .5 ? e(clamp((u - .1) / .3)) : 1 - e(clamp((u - .6) / .3)); return { s: lerp(1, 2.2, q), x: lerp(0, -30, q), y: lerp(0, 20, q) }; }, keys: [.1, .4, .6, .9], e: 'ease' },
  spin: { g: 'r', f: (u, e) => ({ r: lerp(0, TAU, e(clamp((u - .2) / .5))), s: .8 }), keys: [.2, .7], e: 'ease' },
  flip: { g: 'r', f: (u, e) => ({ sx: u < .5 ? 1 : -1 * lerp(-1, 1, 1) }), keys: [.5], e: 'hold' },
  linease: { g: 'x', cmp: 1, f: (u, e) => ({ x: lerp(-80, 80, e(clamp((u - .1) / .7))) }), keys: [.1, .8], e: 'ease' },
  anchor: { g: 's', f: (u, e) => { const q = e(clamp((u - .15) / .5)); return { s: lerp(1, 2.4, q), ax: 60, ay: -40 }; }, keys: [.15, .65], e: 'ease' },
  hold: { g: 'x', f: (u, e) => ({ x: [-60, 0, 60][Math.min(2, Math.floor(u * 3))] }), keys: [.33, .66], e: 'hold' },
  bezier: { g: 's', f: (u, e) => ({ s: lerp(1, 1.6, EZ.back(clamp((u - .1) / .6))) }), keys: [.1, .7], e: 'back' }
};
KIND.kf = (c, sp, tt) => {
  const u = loopU(sp, tt, 4), K = KF[sp.id] || KF.kenburns, E = EZ[sp.e || K.e] || ease, v = K.f(u, E);
  c.fillStyle = '#141118'; c.fillRect(0, 0, W, H);
  const cv = clip(0, sp.a || 'C', tt, c);
  const fw = W * .62, fh = H * .62, fx = (W - fw) / 2, fy = 10;
  if (v.b !== undefined || sp.id === 'pip') { img(c, clip(1, 'B', tt, c), fx, fy, fw, fh); }
  c.save(); c.beginPath(); c.rect(fx, fy, fw, fh); c.clip();
  if (!v.v) {
    c.translate(fx + fw / 2 + (v.x || 0) * fw / W, fy + fh / 2 + (v.y || 0) * fh / H);
    if (v.ax) { c.translate(v.ax * fw / W, v.ay * fh / H); }
    c.rotate(v.r || 0); c.scale((v.s ?? 1) * (v.sx ?? 1), v.s ?? 1);
    if (v.ax) c.translate(-v.ax * fw / W, -v.ay * fh / H);
    c.globalAlpha = v.a ?? 1;
    if (v.c !== undefined) { c.beginPath(); c.rect(-fw / 2 + fw * .25 * (1 - v.c), -fh / 2, fw * (.5 + .5 * v.c), fh); c.clip(); }
    img(c, cv, -fw / 2, -fh / 2, fw, fh);
    if (v.b !== undefined) { c.strokeStyle = '#fff'; c.lineWidth = 2 / (v.s || 1); c.strokeRect(-fw / 2, -fh / 2, fw, fh); }
  } else { img(c, cv, fx - fw * .4, fy, fw * 1.8, fh); }
  c.restore();
  if (v.v) { const vw = fh * 9 / 16, vx = fx + fw / 2 - vw / 2 + v.x * .5; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(fx, fy, vx - fx, fh); c.fillRect(vx + vw, fy, fx + fw - vx - vw, fh); c.strokeStyle = '#ff6a4d'; c.lineWidth = 2; c.strokeRect(vx, fy, vw, fh); }
  c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1; c.strokeRect(fx, fy, fw, fh);
  // graph
  const gy = fy + fh + 8, gh = H - gy - 6;
  c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(8, gy, W - 16, gh);
  const vals = []; let mn = 1e9, mx = -1e9; for (let i = 0; i <= 80; i++) { const r = K.f(i / 80, E), val = K.g === 'c' ? r.c ?? 0 : r[K.g] ?? (K.g === 's' ? 1 : K.g === 'a' ? 1 : 0); vals.push(val); mn = Math.min(mn, val); mx = Math.max(mx, val); }
  if (mx - mn < 1e-3) { mx += .5; mn -= .5; }
  const Y = val => gy + gh - 4 - (val - mn) / (mx - mn) * (gh - 8);
  if (K.cmp) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.setLineDash([3, 3]); c.beginPath(); for (let i = 0; i <= 80; i++) { const r = K.f(i / 80, EZ.linear); const x = 8 + i / 80 * (W - 16); i ? c.lineTo(x, Y(r.x)) : c.moveTo(x, Y(r.x)); } c.stroke(); c.setLineDash([]); }
  c.strokeStyle = '#8fe3cf'; c.lineWidth = 1.6; c.beginPath(); vals.forEach((val, i) => { const x = 8 + i / 80 * (W - 16); i ? c.lineTo(x, Y(val)) : c.moveTo(x, Y(val)); }); c.stroke(); c.lineWidth = 1;
  c.fillStyle = '#ff6a4d'; for (const kk of K.keys) { const x = 8 + kk * (W - 16), y = Y(vals[Math.round(kk * 80)]); c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x + 4, y); c.lineTo(x, y + 4); c.lineTo(x - 4, y); c.fill(); }
  c.fillStyle = '#fff'; c.fillRect(8 + u * (W - 16) - 1, gy, 2, gh);
  c.font = `600 9px ${FONT}`; c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText({ s: 'scale', x: 'position', y: 'position', r: 'rotation', a: 'opacity', c: 'crop' }[K.g] || '', 12, gy + 10);
};

/* ---------- text animation ---------- */
function tline(c, t, x, y, size, col = '#fff', w = 800) { c.font = `${w} ${size}px ${FONT}`; c.fillStyle = col; c.fillText(t, x, y); }
KIND.txt = (c, sp, tt) => {
  const u = loopU(sp, tt, 4), q = clamp((u - .08) / .5), out = clamp((u - .85) / .12);
  img(c, clip(0, sp.a || 'C', tt, c)); c.fillStyle = 'rgba(10,8,14,.45)'; c.fillRect(0, 0, W, H);
  const txt = sp.t || 'NEW DROP', S = sp.size || 30;
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${S}px ${FONT}`;
  const tw = c.measureText(txt).width, x0 = W / 2 - tw / 2, cx = W / 2, cy = H / 2;
  c.globalAlpha = 1 - out;
  const letters = (fn) => { c.textAlign = 'left'; let x = x0; for (let i = 0; i < txt.length; i++) { const ch = txt[i], w = c.measureText(ch).width; fn(ch, x, i, w); x += w; } };
  switch (sp.id) {
    case 'type': { const n = Math.floor(q * txt.length * 1.2); c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText(txt.slice(0, n), x0, cy); if ((tt * 2) % 1 < .5) c.fillRect(x0 + c.measureText(txt.slice(0, n)).width + 2, cy - S * .4, 2, S * .8); break; }
    case 'pop': { const s = backOut(q); c.translate(cx, cy); c.scale(s, s); tline(c, txt, 0, 0, S); break; }
    case 'slideup': { const e = eo(q); c.globalAlpha *= e; tline(c, txt, cx, cy + (1 - e) * 30, S); break; }
    case 'fade': c.globalAlpha *= sm(q); tline(c, txt, cx, cy, S); break;
    case 'blurin': { const k = 1 - sm(q); for (let i = 0; i < 5; i++) { c.globalAlpha = (1 - out) * (k > .02 ? .25 : 1); tline(c, txt, cx + (i - 2) * 6 * k, cy, S); } break; }
    case 'word': { const ws = txt.split(' '), n = q * ws.length * 1.3; let x = x0; c.textAlign = 'left'; ws.forEach((w, i) => { const k = clamp(n - i); c.globalAlpha = (1 - out) * k; c.fillStyle = '#fff'; c.fillText(w, x, cy + (1 - eo(k)) * 14); x += c.measureText(w + ' ').width; }); break; }
    case 'letter': letters((ch, x, i) => { const k = clamp(q * 1.6 * txt.length / 4 - i * .25); c.globalAlpha = (1 - out) * k; c.fillStyle = '#fff'; c.fillText(ch, x, cy - (1 - eo(k)) * 26); }); break;
    case 'wave': letters((ch, x, i) => { c.fillStyle = '#fff'; c.fillText(ch, x, cy + Math.sin(tt * 5 - i * .6) * 7); }); break;
    case 'bounce': letters((ch, x, i) => { const k = clamp(q * 2 - i * .07); c.fillStyle = '#fff'; c.fillText(ch, x, cy - (1 - bounceE(k)) * 60); }); break;
    case 'glitch': { const k = q < 1 ? 1 : (R(Math.floor(tt * 12)) > .8 ? 1 : 0); c.globalCompositeOperation = 'lighter'; tline(c, txt, cx - 3 * k, cy, S, 'rgba(255,0,80,.8)'); tline(c, txt, cx + 3 * k, cy, S, 'rgba(0,220,255,.8)'); c.globalCompositeOperation = 'source-over'; if (k) { c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(cx - tw / 2, cy + R(Math.floor(tt * 20)) * 20 - 10, tw * R(Math.floor(tt * 15)), 2); } break; }
    case 'track': { const sp2 = lerp(-2, 8, eo(q)); c.globalAlpha *= sm(q); c.textAlign = 'left'; c.font = `700 ${S * .7}px ${FONT}`; let w = 0; for (const ch of txt) w += c.measureText(ch).width + sp2; let x = cx - w / 2; for (const ch of txt) { c.fillStyle = '#fff'; c.fillText(ch, x, cy); x += c.measureText(ch).width + sp2; } break; }
    case 'mask': { c.beginPath(); c.rect(0, cy - S * .6, W, S * 1.2); c.clip(); tline(c, txt, cx, cy + (1 - eo(q)) * S * 1.2, S); break; }
    case 'highlight': { c.fillStyle = '#ff6a4d'; c.fillRect(x0 - 6, cy - S * .55, (tw + 12) * eo(q), S * 1.1); tline(c, txt, cx, cy, S); break; }
    case 'underline': { tline(c, txt, cx, cy, S); c.fillStyle = '#8fe3cf'; c.fillRect(x0, cy + S * .5, tw * eo(q), 4); break; }
    case 'box': { tline(c, txt, cx, cy, S); c.strokeStyle = '#fff'; c.lineWidth = 2; const p = 2 * (tw + 24 + S * 1.4), L = p * eo(q); c.setLineDash([L, p]); c.strokeRect(x0 - 12, cy - S * .7, tw + 24, S * 1.4); c.setLineDash([]); break; }
    case 'kinetic': { const ws = txt.split(' ').concat(['NOW']), i = Math.floor(u * 8) % ws.length, k = (u * 8) % 1; c.translate(cx, cy); const s = 1 + (1 - eo(clamp(k * 3))) * .8; c.scale(s, s); tline(c, ws[i], 0, 0, S * 1.5); break; }
    case 'counter': { const n = Math.round(eo(q) * 10000); tline(c, n.toLocaleString('en-US'), cx, cy - 6, S * 1.2); tline(c, 'followers', cx, cy + S * .8, 12, 'rgba(255,255,255,.8)', 600); break; }
    case 'split': { const e = eo(q); c.save(); c.beginPath(); c.rect(0, 0, W, cy); c.clip(); tline(c, txt, cx - (1 - e) * W, cy, S); c.restore(); c.beginPath(); c.rect(0, cy, W, H); c.clip(); tline(c, txt, cx + (1 - e) * W, cy, S); break; }
    case 'stroke': { c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.strokeText(txt, cx, cy); c.globalAlpha *= clamp(q * 2 - 1); tline(c, txt, cx, cy, S); break; }
    case 'neon': { const fl = q < 1 && R(Math.floor(tt * 14)) > .5 ? .2 : 1; c.globalAlpha *= fl; c.shadowColor = '#ff4fa3'; c.shadowBlur = 14; tline(c, txt, cx, cy, S, '#ffd1ea'); break; }
    case 'shake': tline(c, txt, cx + nz(tt * 20, 1) * 3, cy + nz(tt * 22, 2) * 3, S); break;
    case 'zoomthru': { const s = lerp(.4, 6, ei(clamp(u / .9))); c.translate(cx, cy); c.scale(s, s); c.globalAlpha = 1 - clamp((s - 3) / 3); tline(c, txt, 0, 0, S); break; }
    case 'rotatein': { c.translate(cx, cy); c.rotate((1 - eo(q)) * -PI / 3); c.globalAlpha *= eo(q); tline(c, txt, 0, 0, S); break; }
    case 'flip3d': { c.translate(cx, cy); c.scale(1, Math.cos((1 - eo(q)) * PI / 2)); tline(c, txt, 0, 0, S); break; }
    case 'stagger': { ['GLOW', 'FROM', 'WITHIN'].forEach((w, i) => { const k = eo(clamp(q * 2 - i * .3)); c.globalAlpha = (1 - out) * k; tline(c, w, cx - (1 - k) * 40, cy - 30 + i * 28, S * .8); }); break; }
    case 'karaoke': { const ws = ['your', 'skin', 'will', 'thank', 'you'], n = u * 6; c.font = `800 18px ${FONT}`; c.textAlign = 'left'; let w = 0; ws.forEach(s => w += c.measureText(s + ' ').width); let x = cx - w / 2; ws.forEach((s, i) => { c.fillStyle = i < n ? '#ffd27a' : '#fff'; c.fillText(s, x, H * .72); x += c.measureText(s + ' ').width; }); break; }
    case 'subtitle': { const ws = ['THIS', 'CHANGED', 'MY', 'MORNINGS'], i = Math.floor(u * 8) % 4, k = (u * 8) % 1; c.translate(cx, H * .7); const s = .8 + backOut(clamp(k * 4)) * .2; c.scale(s, s); c.font = `900 22px ${FONT}`; c.lineWidth = 5; c.strokeStyle = '#000'; c.strokeText(ws[i], 0, 0); c.fillStyle = i === 1 ? '#ffd27a' : '#fff'; c.fillText(ws[i], 0, 0); break; }
    case 'lower': { const e = eo(q); c.textAlign = 'left'; c.fillStyle = '#ff6a4d'; c.fillRect(14, H - 52, 5, 34 * e); c.fillStyle = 'rgba(10,8,14,.75)'; c.fillRect(19, H - 52, 150 * e, 34); c.save(); c.beginPath(); c.rect(19, H - 52, 150 * e, 34); c.clip(); tline(c, 'Dr. Asha Rao', 27, H - 40, 13); tline(c, 'Founder, sample studio', 27, H - 25, 10, 'rgba(255,255,255,.75)', 500); c.restore(); break; }
    case 'cta': { const e = backOut(q); c.translate(cx, cy + 20); c.scale(e, e); c.fillStyle = '#ff6a4d'; c.beginPath(); c.roundRect ? c.roundRect(-70, -16, 140, 32, 16) : c.rect(-70, -16, 140, 32); c.fill(); tline(c, 'Book a visit', 0, 1, 15, '#fff', 700); break; }
    case 'scramble': { const n = Math.floor(q * txt.length); let s = ''; for (let i = 0; i < txt.length; i++) s += i < n || txt[i] === ' ' ? txt[i] : 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'[Math.floor(R(i + Math.floor(tt * 20)) * 34)]; tline(c, s, cx, cy, S); break; }
    case 'handwrite': { c.font = `italic 700 ${S}px Georgia,serif`; c.strokeStyle = '#fff'; c.lineWidth = 1.4; const L = 600; c.setLineDash([L * eo(q), L]); c.strokeText('thank you', cx, cy); c.setLineDash([]); c.globalAlpha *= clamp(q * 2 - 1.2); c.fillStyle = '#fff'; c.fillText('thank you', cx, cy); break; }
    case 'gradient': { const g = c.createLinearGradient(cx - tw, 0, cx + tw, 0), o = (tt * .4) % 1; g.addColorStop(0, '#ff6a4d'); g.addColorStop(clamp(o), '#ffd27a'); g.addColorStop(1, '#8fe3cf'); c.globalAlpha *= sm(q); tline(c, txt, cx, cy, S, g); break; }
    case 'shadow': { const e = eo(q); tline(c, txt, cx + 6 * e, cy + 6 * e, S, 'rgba(255,106,77,.9)'); tline(c, txt, cx, cy, S); break; }
    case 'sweep': { tline(c, txt, cx, cy, S); const x = lerp(x0 - 40, x0 + tw + 40, (tt * .5) % 1); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(x - 20, 0, x + 20, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,220,160,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); break; }
    case 'sticker': { const e = backOut(q); c.translate(cx, cy); c.rotate(-.12); c.scale(e, e); c.fillStyle = '#ffd27a'; c.beginPath(); c.roundRect ? c.roundRect(-60, -18, 120, 36, 8) : c.rect(-60, -18, 120, 36); c.fill(); tline(c, 'NEW!', 0, 1, 20, '#1a1320', 900); break; }
    case 'tracked': { const cv2 = clip(1, 'B', tt, c); img(c, cv2); const k = camK(lastCam[1]), p = tr(k, -2.2, 3.4, -.3); if (p[2] > .1) { const s = pj(k, p), sc = k.F / p[2] * .12; c.font = `800 ${Math.max(8, sc * 10)}px ${FONT}`; c.fillStyle = '#fff'; c.fillText('OPEN', s[0], s[1]); } break; }
    case 'outline': { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeText(txt, cx, cy - 18); c.strokeText(txt, cx, cy + 18); tline(c, txt, cx + Math.sin(tt * 2) * 10, cy, S); break; }
    case 'reveal': { c.beginPath(); c.rect(x0 - 4, cy - S, (tw + 8) * eo(q), S * 2); c.clip(); tline(c, txt, cx, cy, S); c.restore(); c.save(); c.fillStyle = '#fff'; c.fillRect(x0 - 4 + (tw + 8) * eo(q), cy - S * .6, 3, S * 1.2 * (q < 1 ? 1 : 0)); break; }
    default: tline(c, txt, cx, cy, S);
  }
  c.restore();
};

/* ---------- pacing ---------- */
const PC = {
  beat: { cuts: [.125, .25, .375, .5, .625, .75, .875], beats: 8 },
  accel: { cuts: [.3, .5, .62, .72, .8, .86, .91, .95, .98], beats: 8 },
  hold: { cuts: [.55, .65, .75, .85], beats: 8 },
  hook: { cuts: [.08, .4, .7], beats: 4, hook: 1 },
  loop: { cuts: [.3, .6, .9], beats: 4, loop: 1 },
  rule3: { cuts: [.333, .666], beats: 3 },
  montage: { cuts: [.1, .2, .3, .4, .5, .6, .7, .8, .9], beats: 8 },
  breath: { cuts: [.2, .4, .75], beats: 8, gap: [.45, .7] },
  drop: { cuts: [.6, .66, .72, .78, .84, .9, .96], beats: 8, gap: [.5, .6] },
  pattern: { cuts: [.25, .5, .52, .75], beats: 4, flash: .5 },
  cta: { cuts: [.3, .6], beats: 4, cta: 1 },
  bridge: { cuts: [.2, .4, .6, .8], beats: 4 },
  twos: { cuts: [.5], beats: 2 },
  oneShot: { cuts: [], beats: 4 }
};
const CLS = ['A', 'B', 'C', 'D', 'F', 'G', 'H', 'E'];
KIND.pace = (c, sp, tt) => {
  const u = loopU(sp, tt, 6), P = PC[sp.id] || PC.beat, cuts = P.cuts;
  let n = 0; for (const x of cuts) if (u >= x) n++;
  const id = P.loop && n === cuts.length ? CLS[0] : CLS[n % CLS.length];
  img(c, clip(0, id, tt, c));
  if (P.gap && u > P.gap[0] && u < P.gap[1]) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, W, H); }
  const bt = (u * P.beats) % 1; if (bt < .08) { c.fillStyle = `rgba(255,255,255,${.12 * (1 - bt / .08)})`; c.fillRect(0, 0, W, H); }
  if (P.flash && Math.abs(u - P.flash) < .02) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); }
  if (P.hook && u < .08) tag(c, 'hook in the first second', 8, 8);
  if (P.cta && u > .6) { c.fillStyle = '#ff6a4d'; c.beginPath(); c.roundRect ? c.roundRect(W / 2 - 60, H / 2 - 16, 120, 30, 15) : c.rect(W / 2 - 60, H / 2 - 16, 120, 30); c.fill(); c.font = `700 13px ${FONT}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('Follow for more', W / 2, H / 2 + 3); c.textAlign = 'left'; }
  const y = H - 28; c.fillStyle = 'rgba(8,6,12,.85)'; c.fillRect(0, y, W, 28);
  const pts = [0, ...cuts, 1], cols = ['#ff6a4d', '#8fe3cf', '#c9a8ff', '#ffd27a', '#7fb3ff', '#ff9ac2'];
  for (let i = 0; i < pts.length - 1; i++) { c.fillStyle = cols[i % 6]; c.fillRect(pts[i] * W + .5, y + 4, (pts[i + 1] - pts[i]) * W - 1, 10); }
  c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < P.beats; i++) c.fillRect(i / P.beats * W, y + 18, 2, 7);
  if (P.gap) { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(P.gap[0] * W, y + 17, (P.gap[1] - P.gap[0]) * W, 9); }
  c.fillStyle = '#fff'; c.fillRect(u * W - 1, y, 2, 28);
};

/* ---------- sound ---------- */
KIND.audio = (c, sp, tt) => {
  const u = loopU(sp, tt, 6), id = sp.id;
  const cut = id === 'jl' ? .5 : .5;
  img(c, clip(0, u < cut ? 'C' : 'B', tt, c));
  const y = H - 46; c.fillStyle = 'rgba(8,6,12,.86)'; c.fillRect(0, y, W, 46);
  const gain = x => id === 'duck' ? (x > .3 && x < .7 ? .35 : 1) : id === 'musicfade' ? (x > .8 ? 1 - (x - .8) / .2 : x < .15 ? x / .15 : 1) : id === 'silence' ? (x > .45 && x < .55 ? .02 : x > .55 ? 1.25 : .8) : id === 'riser' ? (x < .5 ? .3 + x * 1.4 : 1) : id === 'reverb' ? (x > .7 ? Math.max(.05, 1 - (x - .7) * 3) : 1) : 1;
  c.strokeStyle = '#8fe3cf'; c.beginPath();
  for (let x = 2; x < W; x += 3) { const g = gain(x / W), h = (2 + Math.abs(Math.sin(x * .37) * Math.sin(x * .05 + 1)) * 9) * g * (((x / W) * 8) % 1 < .12 ? 1.5 : 1); c.moveTo(x, y + 13 - h); c.lineTo(x, y + 13 + h); }
  c.stroke();
  c.strokeStyle = '#ffd27a'; c.lineWidth = 1.4; c.beginPath(); for (let x = 0; x <= W; x += 4) { const g = gain(x / W); x ? c.lineTo(x, y + 25 - g * 20) : c.moveTo(x, y + 25 - g * 20); } c.stroke(); c.lineWidth = 1;
  if (['duck', 'jl', 'layer'].includes(id)) { c.fillStyle = 'rgba(201,168,255,.85)'; c.fillRect(W * (id === 'jl' ? .38 : .3), y + 30, W * (id === 'jl' ? .5 : .4), 8); }
  const mk = { whoosh: [.48], impact: [.5], sfx: [.25, .5, .75], beat: [.125, .25, .375, .5, .625, .75, .875], riser: [.5], layer: [.2, .5, .8], trim: [.5] }[id] || [];
  c.fillStyle = '#ff6a4d'; for (const m of mk) { c.beginPath(); c.moveTo(m * W, y + 40); c.lineTo(m * W + 4, y + 44); c.lineTo(m * W - 4, y + 44); c.fill(); }
  if (id === 'trim') { c.strokeStyle = '#fff'; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(W * .5, y); c.lineTo(W * .5, y + 46); c.stroke(); c.setLineDash([]); }
  c.fillStyle = '#fff'; c.fillRect(u * W - 1, y, 2, 46);
  if (id === 'impact' && Math.abs(u - .5) < .03) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, 0, W, y); }
};

/* ---------- colour grade ---------- */
function grade(c, cv, id) {
  img(c, cv); c.save();
  const f = (op, col) => { c.globalCompositeOperation = op; c.fillStyle = col; c.fillRect(0, 0, W, H); };
  const self = op => { c.globalCompositeOperation = op; img(c, cv); };
  switch (id) {
    case 'tealorange': f('soft-light', 'rgba(255,140,60,.55)'); f('multiply', 'rgba(70,170,190,.35)'); self('overlay'); break;
    case 'bw': f('saturation', '#808080'); self('overlay'); break;
    case 'warm': f('soft-light', 'rgba(255,150,60,.7)'); break;
    case 'cool': f('soft-light', 'rgba(60,130,255,.7)'); break;
    case 'film': f('screen', 'rgba(40,34,30,1)'); f('soft-light', 'rgba(255,190,120,.4)'); c.globalCompositeOperation = 'source-over'; postFx(c, 'grain', { t: 0 }); break;
    case 'bleach': f('saturation', 'rgba(128,128,128,.6)'); self('overlay'); break;
    case 'neon': f('color', 'rgba(255,40,160,.35)'); f('soft-light', 'rgba(60,40,255,.5)'); break;
    case 'pastel': f('screen', 'rgba(255,230,240,.35)'); f('saturation', 'rgba(128,128,128,.35)'); break;
    case 'moody': f('multiply', 'rgba(60,70,110,.55)'); self('soft-light'); break;
    case 'vintage': f('color', 'rgba(150,100,50,.55)'); f('screen', 'rgba(40,30,20,1)'); break;
    case 'duotone': f('saturation', '#808080'); f('multiply', '#3b2a8c'); f('screen', '#ff7a4d'); break;
    case 'night': f('multiply', 'rgba(40,60,140,.85)'); f('saturation', 'rgba(128,128,128,.4)'); break;
    case 'contrast': self('overlay'); break;
    case 'flat': f('screen', 'rgba(70,70,70,1)'); f('saturation', 'rgba(128,128,128,.5)'); break;
    case 'green': f('soft-light', 'rgba(80,200,140,.6)'); break;
    case 'golden': f('soft-light', 'rgba(255,190,90,.75)'); f('screen', 'rgba(60,30,0,.5)'); break;
  }
  c.restore();
}
KIND.grade = (c, sp, tt) => {
  const u = loopU(sp, tt, 6), x = W * (.5 + .38 * Math.sin(u * TAU)), cv = clip(0, sp.a || 'C', tt, c);
  if (sp.before) grade(c, cv, sp.before); else img(c, cv);
  c.save(); c.beginPath(); c.rect(x, 0, W - x, H); c.clip(); grade(c, cv, sp.id); c.restore();
  c.fillStyle = '#fff'; c.fillRect(x - 1, 0, 2, H); c.beginPath(); c.arc(x, H / 2, 6, 0, TAU); c.fill();
  tag(c, 'before', 6, 6); tag(c, 'after', W - 6, 6, 'right');
};

/* ---------- VFX & masks (before → after) ---------- */
KIND.vfx = (c, sp, tt) => {
  const u = loopU(sp, tt, 5), e = sm(clamp((u - .3) / .18)), id = sp.id, a = sp.a || 'A';
  const base = () => clip(0, a, tt, c);
  let cv;
  switch (id) {
    case 'zoomblur': cv = base(); T.zoomblur(c, cv, cv, e * .5); break;
    case 'motionblur': cv = base(); img(c, cv); c.globalAlpha = .2 * e; for (let i = 1; i < 6; i++) img(c, cv, i * 6, 0); c.globalAlpha = 1; break;
    case 'glitch': cv = base(); if (e > 0 && R(Math.floor(tt * 10)) > .45) T.glitch(c, cv, cv, .5); else img(c, cv); break;
    case 'rgb': cv = base(); if (e > .05) rgbSplit(c, cv, e * (4 + Math.sin(tt * 6) * 2)); else img(c, cv); break;
    case 'leak': cv = base(); img(c, cv); if (e) { c.save(); c.globalCompositeOperation = 'screen'; const x = W * (.5 + Math.sin(tt * .7) * .5), g = c.createRadialGradient(x, 0, 0, x, 0, 220); g.addColorStop(0, `rgba(255,140,60,${.9 * e})`); g.addColorStop(.5, `rgba(255,60,90,${.4 * e})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); } break;
    case 'flare': cv = clip(0, 'S', tt, c); img(c, cv); if (e) { c.globalAlpha = e; postFx(c, 'flare', { t: tt }); c.globalAlpha = 1; } break;
    case 'grain': cv = base(); img(c, cv); if (e) { c.globalAlpha = e; postFx(c, 'grain', { t: tt }); postFx(c, 'vig', { t: tt }); c.globalAlpha = 1; } break;
    case 'vhs': cv = base(); if (e) { for (let y = 0; y < H; y += 6) part(c, cv, 0, y, W, 6, nz(tt * 8 + y, 1) * 3 * e, y, W, 6); c.fillStyle = `rgba(0,0,0,${.18 * e})`; for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1); c.font = `700 12px ${FONT}`; c.fillStyle = `rgba(255,255,255,${e})`; c.fillText('PLAY', 12, 22); c.fillText('SP 0:00:' + String(Math.floor(tt % 60)).padStart(2, '0'), W - 92, H - 12); } else img(c, cv); break;
    case 'shake': cv = base(); img(c, cv, nz(tt * 14, 1) * 8 * e - 4 * e, nz(tt * 15, 2) * 8 * e - 4 * e, W + 8 * e, H + 8 * e); break;
    case 'flash': cv = base(); img(c, cv); { const k = (u * 4) % 1; if (e && k < .12) { c.fillStyle = `rgba(255,255,255,${(1 - k / .12) * e})`; c.fillRect(0, 0, W, H); } } break;
    case 'freeze': { const fz = u > .5; cv = clip(0, 'M', fz ? Math.floor(tt / 5) * 5 + 2.5 : tt, c); if (fz) { const k = eo(clamp((u - .5) / .1)); c.fillStyle = '#16121c'; c.fillRect(0, 0, W, H); clip(1, 'C', tt, c); img(c, BUF[1].canvas); c.save(); c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.restore(); c.save(); c.translate(W / 2, H / 2); c.scale(1 + k * .06, 1 + k * .06); img(c, cv, -W / 2, -H / 2); c.restore(); c.font = `800 20px ${FONT}`; c.fillStyle = '#ffd27a'; c.fillText('THAT’S ME', 16, 34); } else { img(c, clip(1, 'C', tt, c)); img(c, cv); } break; }
    case 'echo': img(c, clip(1, 'C', tt, c)); for (let i = 3; i >= 0; i--) { c.globalAlpha = i ? .35 * e / i : 1; img(c, clip(0, 'M', tt - i * .18, c)); } c.globalAlpha = 1; break;
    case 'clone': img(c, clip(1, 'H', tt, c)); cv = clip(0, 'P', tt, c); img(c, cv); if (e) { c.globalAlpha = e; img(c, cv, -80, 10, W * .92, H * .92); img(c, cv, 80, 10, W * .92, H * .92); c.globalAlpha = 1; } break;
    case 'mirror': cv = base(); img(c, cv); if (e) { c.save(); c.globalAlpha = e; c.translate(W, 0); c.scale(-1, 1); part(c, cv, 0, 0, W / 2, H, 0, 0, W / 2, H); c.restore(); } break;
    case 'kaleido': cv = base(); T.kaleido(c, cv, cv, e * .5); break;
    case 'split': { const k = eo(e); img(c, clip(0, 'C', tt, c)); if (k) { c.save(); c.beginPath(); c.rect(W - W / 3 * 2 * k, 0, W, H); c.clip(); img(c, clip(1, 'D', tt, c), W - W / 3 * 2 * k - W / 6, 0); c.restore(); c.save(); c.beginPath(); c.rect(W - W / 3 * k, 0, W, H); c.clip(); img(c, clip(2, 'B', tt, c), W - W / 3 * k - W / 3, 0); c.restore(); c.fillStyle = '#fff'; c.fillRect(W - W / 3 * 2 * k - 1, 0, 2, H); c.fillRect(W - W / 3 * k - 1, 0, 2, H); } break; }
    case 'pip': img(c, clip(0, 'B', tt, c)); if (e) { const s = .36 * eo(e), w = W * s, h = H * s; img(c, clip(1, 'E', tt, c), W - w - 10, 10, w, h); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(W - w - 10, 10, w, h); } break;
    case 'glow': cv = clip(0, 'B', tt, c); img(c, cv); if (e) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .7 * e; blur(c, cv, .12); c.restore(); } break;
    case 'bokeh': cv = base(); img(c, cv); if (e) { c.globalAlpha = e; postFx(c, 'bokeh', { t: tt }); c.globalAlpha = 1; } break;
    case 'dissolve': { img(c, clip(1, 'H', tt, c)); cv = clip(0, 'P', tt, c); const n = 14, m = 9, w = W / n, h = H / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = clamp(e * 2.2 - (i / n) * 1.2 - R(i * m + j) * .3); if (k >= 1) continue; part(c, cv, i * w, j * h, w, h, i * w + k * 40, j * h - k * 30, w * (1 - k), h * (1 - k)); } break; }
    case 'shatter': { cv = base(); if (!e) { img(c, cv); break; } c.fillStyle = '#0b0a0d'; c.fillRect(0, 0, W, H); const n = 6, m = 4, w = W / n, h = H / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (let t2 = 0; t2 < 2; t2++) { const k = e * (.4 + R(i * 9 + j * 3 + t2)), cx = i * w + w / 2, cy = j * h + h / 2; c.save(); c.translate((cx - W / 2) * k * .8, (cy - H / 2) * k * .8 + k * k * 40); c.translate(cx, cy); c.rotate(k * (R(i + j + t2) - .5) * 2); c.translate(-cx, -cy); c.beginPath(); if (t2) { c.moveTo(i * w, j * h); c.lineTo(i * w + w, j * h); c.lineTo(i * w, j * h + h); } else { c.moveTo(i * w + w, j * h); c.lineTo(i * w + w, j * h + h); c.lineTo(i * w, j * h + h); } c.clip(); img(c, cv); c.restore(); } break; }
    case 'outline': img(c, clip(1, 'H', tt, c)); cv = clip(0, 'P', tt, c); if (e) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = e; const t2 = tint(cv, '#ff6a4d', 'source-atop'); for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) img(c, t2, dx, dy); c.restore(); } img(c, cv); break;
    case 'chroma': if (e < .5) img(c, clip(0, 'K', tt, c)); else { img(c, clip(1, 'C', tt, c)); img(c, clip(0, 'P', tt, c)); } break;
    case 'popout': { img(c, clip(1, 'H', tt, c)); const fw = W * .52, fh = H * .62, fx = W * .24, fy = H * .3; c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, 0, W, H); cv = clip(0, 'E', tt, c); c.save(); c.beginPath(); c.rect(fx, fy, fw, fh); c.clip(); img(c, cv); c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(fx, fy, fw, fh); if (e) { c.globalAlpha = e; c.save(); c.beginPath(); c.rect(0, 0, W, fy + 2); c.clip(); img(c, clip(2, 'P', tt, c)); c.restore(); c.globalAlpha = 1; } break; }
    case 'double': img(c, clip(0, 'E', tt, c)); if (e) { c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = .75 * e; img(c, clip(1, 'C', tt, c)); c.restore(); } break;
    case 'sky': { cv = clip(0, 'C', tt, c); img(c, cv); if (e) { c.save(); const g = c.createLinearGradient(0, 0, 0, H * .55); g.addColorStop(0, `rgba(30,10,70,${e})`); g.addColorStop(.6, `rgba(220,80,150,${e})`); g.addColorStop(1, 'rgba(255,170,120,0)'); c.globalCompositeOperation = 'source-over'; c.fillStyle = g; c.fillRect(0, 0, W, H * .55); c.fillStyle = `rgba(255,255,255,${e * .8})`; for (let i = 0; i < 30; i++) c.fillRect(R(i) * W, R(i + 3) * H * .35, 1.2, 1.2); c.restore(); } break; }
    case 'daynight': cv = clip(0, 'C', tt, c); grade(c, cv, e > .5 ? 'night' : 'none'); if (e > .5) { c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 26; i++) c.fillRect(R(i) * W, R(i + 7) * H * .3, 1.2, 1.2); } break;
    case 'holo': cv = clip(0, 'G', tt, c); img(c, cv); if (e) { c.save(); c.globalCompositeOperation = 'color'; c.fillStyle = `rgba(80,220,255,${.6 * e})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(120,240,255,${.1 * e})`; for (let y = (tt * 30) % 4; y < H; y += 4) c.fillRect(0, y, W, 1.5); c.restore(); } break;
    case 'magnify': { cv = base(); img(c, cv); if (e) { const x = W / 2 + Math.sin(tt) * 60, y = H / 2 + Math.cos(tt * .8) * 25, r = 30 * e; c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); img(c, cv, x - x * 2, y - y * 2, W * 2, H * 2); c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); } break; }
    case 'tiltshift': cv = clip(0, 'B', tt, c, { m: 'craneUp', D: 14 }); img(c, cv); if (e) { c.save(); c.globalAlpha = e; c.beginPath(); c.rect(0, 0, W, H * .32); c.rect(0, H * .68, W, H * .32); c.clip(); blur(c, cv, .14); c.restore(); } break;
    case 'vignette': cv = base(); img(c, cv); c.globalAlpha = e; postFx(c, 'vig', { t: tt }); c.globalAlpha = 1; break;
    case 'letterbox': cv = base(); img(c, cv); c.fillStyle = '#000'; c.fillRect(0, 0, W, H * .13 * e); c.fillRect(0, H - H * .13 * e, W, H * .13 * e); break;
    case 'speedlines': cv = clip(0, 'E', tt, c); img(c, cv); if (e) { c.strokeStyle = `rgba(255,255,255,${.7 * e})`; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 40; i++) { const a = R(i + Math.floor(tt * 12)) * TAU, r1 = 70 + R(i) * 40; c.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); c.lineTo(W / 2 + Math.cos(a) * 260, H / 2 + Math.sin(a) * 260); } c.stroke(); } break;
    case 'stabilize': cv = clip(0, 'L', tt, c); { const k = 1 - e; img(c, cv, nz(tt * 6, 1) * 10 * k - 6, nz(tt * 7, 2) * 8 * k - 6, W + 12, H + 12); } tag(c, e > .5 ? 'stabilised' : 'shaky', 6, 6); break;
    case 'impact': { cv = clip(0, 'E', tt, c); const k = (u * 2) % 1, hit = e && k < .15; const s = hit ? 1.12 - k * .8 : 1; img(c, cv, W / 2 - W * s / 2 + (hit ? nz(tt * 40, 1) * 8 : 0), H / 2 - H * s / 2, W * s, H * s); if (hit) { c.fillStyle = `rgba(255,255,255,${.6 - k * 4})`; c.fillRect(0, 0, W, H); } break; }
    case 'filmburn': cv = base(); T.burn(c, cv, cv, e * .5); break;
    case 'godrays': cv = clip(0, 'C', tt, c, { extra: 'trees' }); img(c, cv); c.globalAlpha = e; postFx(c, 'rays', { t: tt }); c.globalAlpha = 1; break;
    case 'screen': { cv = clip(0, 'N', tt, c); img(c, cv); const k = camK(lastCam[0]), P = [[-.23, .55, -.033], [.23, .55, -.033], [.23, 1.5, -.033], [-.23, 1.5, -.033]].map(p => pj(k, tr(k, ...p))); const x0 = Math.min(P[0][0], P[3][0]), y0 = Math.min(P[2][1], P[3][1]), x1 = Math.max(P[1][0], P[2][0]), y1 = Math.max(P[0][1], P[1][1]); if (e) { c.globalAlpha = e; img(c, clip(1, 'C', tt, c), x0, y0, x1 - x0, y1 - y0); c.globalAlpha = 1; } break; }
    case 'reveal': { const x = lerp(-30, W + 30, e); img(c, clip(0, 'A', tt, c)); c.save(); c.beginPath(); c.rect(0, 0, x, H); c.clip(); img(c, clip(1, 'B', tt, c)); c.restore(); c.fillStyle = '#0d0b10'; c.beginPath(); c.ellipse(x, H * .55, 22, H * .7, 0, 0, TAU); c.fill(); break; }
    case 'spotlight': { cv = base(); c.save(); img(c, cv); c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.restore(); c.fillStyle = `rgba(0,0,0,${.45 * e})`; c.fillRect(0, 0, W, H); const x = W / 2 + Math.sin(tt) * 50; c.save(); c.beginPath(); c.arc(x, H / 2, 20 + 40 * e, 0, TAU); c.clip(); img(c, cv); c.restore(); break; }
    case 'textmask': { img(c, clip(0, 'A', tt, c)); c.fillStyle = `rgba(0,0,0,${.6 * e})`; c.fillRect(0, 0, W, H); if (e) { const m = buf(7, c); m.font = `900 ${60 + 20 * e}px ${FONT}`; m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillStyle = '#fff'; m.fillText('CITY', W / 2, H / 2); m.globalCompositeOperation = 'source-in'; m.drawImage(clip(1, 'B', tt, c), 0, 0, W, H); m.globalCompositeOperation = 'source-over'; c.globalAlpha = e; img(c, m.canvas); c.globalAlpha = 1; } break; }
    case 'shapemask': { img(c, clip(0, 'A', tt, c)); if (e) { c.save(); c.beginPath(); heart(c, W / 2, H / 2 + 6, 60 * eo(e)); c.clip(); img(c, clip(1, 'C', tt, c)); c.restore(); } break; }
    case 'brushreveal': { const a2 = clip(0, 'A', tt, c), b2 = clip(1, 'C', tt, c); T.brush(c, a2, b2, e); break; }
    case 'door': { img(c, clip(0, 'H', tt, c)); if (e) { const w = 90 * eo(e); c.save(); c.beginPath(); c.rect(W / 2 - w / 2, 30, w, H - 50); c.clip(); img(c, clip(1, 'C', tt, c)); c.restore(); c.strokeStyle = '#2a2026'; c.lineWidth = 5; c.strokeRect(W / 2 - 45, 30, 90, H - 50); } break; }
    case 'reflection': { cv = base(); img(c, cv, 0, -H * .18 * e); if (e) { c.save(); c.translate(0, H * 2 - H * .36 * e); c.scale(1, -1); c.globalAlpha = .35 * e; img(c, cv, 0, H * .18 * e - H); c.restore(); } break; }
    case 'window': { img(c, clip(0, 'H', tt, c)); if (e) { c.fillStyle = `rgba(0,0,0,${.5 * e})`; c.fillRect(0, 0, W, H); c.save(); c.beginPath(); c.rect(W * .3, H * .18, W * .4, H * .5); c.clip(); img(c, clip(1, 'S', tt, c)); c.restore(); c.strokeStyle = '#efe6da'; c.lineWidth = 4; c.strokeRect(W * .3, H * .18, W * .4, H * .5); c.beginPath(); c.moveTo(W / 2, H * .18); c.lineTo(W / 2, H * .68); c.stroke(); } break; }
    case 'lumakey': img(c, clip(1, 'C', tt, c)); if (e) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = e; img(c, clip(0, 'B', tt, c)); c.restore(); } break;
    case 'ink': { const a2 = clip(0, 'A', tt, c), b2 = clip(1, 'C', tt, c); T.ink(c, a2, b2, e); break; }
    case 'shockwave': { cv = base(); img(c, cv); const k = (u * 1.5) % 1; if (e) { c.strokeStyle = `rgba(255,255,255,${(1 - k) * e})`; c.lineWidth = 3 * (1 - k) + 1; c.beginPath(); c.arc(W / 2, H / 2, k * 160, 0, TAU); c.stroke(); } break; }
    case 'fisheye': { cv = base(); if (e) { img(c, cv, -W * .15 * e, -H * .15 * e, W * (1 + .3 * e), H * (1 + .3 * e)); c.globalAlpha = e; postFx(c, 'fish', { t: tt }); c.globalAlpha = 1; } else img(c, cv); break; }
    case 'trail': { img(c, clip(1, 'H', tt, c)); for (let i = 5; i >= 0; i--) { c.globalAlpha = i ? .5 * e * (1 - i / 6) : 1; img(c, clip(0, 'M', tt - i * .07, c)); } c.globalAlpha = 1; break; }
    case 'sweep': { cv = clip(0, 'A', tt, c); img(c, cv); if (e) { c.globalAlpha = e; postFx(c, 'sweep', { t: tt }); c.globalAlpha = 1; } break; }
    default: img(c, base());
  }
  tag(c, e > .5 ? 'after' : 'before', W - 6, 6, 'right');
};

/* ---------- Claude doc previews ---------- */
KIND.doc = (c, sp, tt) => {
  const u = loopU(sp, tt, 6), id = sp.id || 'script', q = clamp(u / .8);
  c.fillStyle = '#211a28'; c.fillRect(0, 0, W, H);
  const px = 14, py = 12, pw = W * .58, ph = H - 24;
  c.fillStyle = '#f7f3ee'; c.beginPath(); c.roundRect ? c.roundRect(px, py, pw, ph, 8) : c.rect(px, py, pw, ph); c.fill();
  c.font = `700 9px ${FONT}`; c.fillStyle = '#d0562f'; c.fillText({ script: 'Reel script · 15s', shots: 'Shot list', prompt: 'Prompts for each shot', hooks: 'Hook ideas', music: 'Music brief', edit: 'Edit plan', style: 'Video style guide', board: 'Storyboard', caption: 'Caption + hashtags', critique: 'Prompt review', character: 'Character sheet', repurpose: 'Cut-downs' }[id] || 'Draft', px + 10, py + 15);
  const n = Math.floor(q * 9);
  for (let i = 0; i < 9; i++) { if (i > n) break; const w = (i === n ? (q * 9) % 1 : 1) * (pw - 20) * (.5 + R(i + id.length) * .5); const y = py + 26 + i * 13; if (['script', 'edit', 'shots'].includes(id) && i % 3 === 0) { c.fillStyle = '#d0562f'; c.fillRect(px + 10, y, 18, 7); c.fillStyle = '#3a3340'; c.fillRect(px + 32, y, Math.max(0, w - 22), 7); } else { c.fillStyle = id === 'prompt' ? '#2d6a5f' : '#3a3340'; c.fillRect(px + 10, y, w, 7); } }
  const rx = px + pw + 12, rw = W - rx - 12;
  if (['shots', 'board', 'prompt'].includes(id)) { for (let i = 0; i < 3; i++) { const k = clamp(q * 3 - i); if (!k) continue; const y = py + i * 52; c.globalAlpha = k; c.fillStyle = ['#ff6a4d', '#8fe3cf', '#c9a8ff'][i]; c.fillRect(rx, y, rw, 44); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(rx + rw / 2 + Math.sin(tt + i) * 8, y + 26, 9, 0, TAU); c.fill(); c.fillRect(rx + 4, y + 36, rw - 8, 4); c.globalAlpha = 1; } }
  else if (id === 'music') { c.strokeStyle = '#8fe3cf'; c.beginPath(); for (let x = 0; x < rw; x += 3) { const h = 4 + Math.abs(Math.sin(x * .3 + tt * 4)) * 18 * (((x / rw) * 4 + tt) % 1 < .2 ? 1.5 : 1); c.moveTo(rx + x, H / 2 - h); c.lineTo(rx + x, H / 2 + h); } c.stroke(); c.font = `800 16px ${FONT}`; c.fillStyle = '#fff'; c.fillText('98 bpm', rx, H - 24); }
  else if (id === 'style') { ['#ff6a4d', '#8fe3cf', '#f7f3ee', '#2a2030'].forEach((col, i) => { c.fillStyle = col; c.fillRect(rx + (i % 2) * (rw / 2 + 2), py + Math.floor(i / 2) * 48, rw / 2 - 2, 44); }); c.font = `800 22px ${FONT}`; c.fillStyle = '#fff'; c.fillText('Aa', rx, H - 22); }
  else if (id === 'caption' || id === 'hooks') { const pw2 = rw * .8, x = rx + (rw - pw2) / 2; c.fillStyle = '#0d0b10'; c.beginPath(); c.roundRect ? c.roundRect(x, py, pw2, ph, 10) : c.rect(x, py, pw2, ph); c.fill(); c.fillStyle = '#3a3040'; c.fillRect(x + 4, py + 4, pw2 - 8, ph * .62); c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) if (q * 3 > i) c.fillRect(x + 6, py + ph * .7 + i * 9, (pw2 - 12) * (.9 - i * .2), 5); }
  else { const k = clamp(q * 2 - .6); c.globalAlpha = k; c.fillStyle = '#ff6a4d'; c.beginPath(); c.roundRect ? c.roundRect(rx, H / 2 - 15, rw, 30, 15) : c.rect(rx, H / 2 - 15, rw, 30); c.fill(); c.font = `700 11px ${FONT}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('Copy', rx + rw / 2, H / 2 + 4); c.textAlign = 'left'; c.globalAlpha = 1; }
};

/* ---------- composition guides ---------- */
KIND.comp = (c, sp, tt) => {
  const u = loopU(sp, tt, 6), id = sp.id, q = sm(clamp((u - .1) / .4));
  const diag = { rule180: 1, rule30: 1, eyeline: 1, shotrev: 1 };
  if (diag[id]) {
    c.fillStyle = '#1b1621'; c.fillRect(0, 0, W, H);
    const A = [W * .4, H * .5], B = [W * .6, H * .5];
    const pers = (p, col, ang) => { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], 8, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + Math.cos(ang) * 14, p[1] + Math.sin(ang) * 14); c.stroke(); };
    const cam = (x, y, a, ok) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = ok ? '#8fe3cf' : '#ff5a5a'; c.fillRect(-6, -5, 12, 10); c.beginPath(); c.moveTo(6, -4); c.lineTo(13, -8); c.lineTo(13, 8); c.lineTo(6, 4); c.fill(); c.restore(); };
    pers(A, '#ffd27a', 0); pers(B, '#c9a8ff', PI);
    if (id === 'rule180' || id === 'shotrev' || id === 'eyeline') {
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(20, H / 2); c.lineTo(W - 20, H / 2); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(143,227,207,.08)'; c.fillRect(0, H / 2, W, H / 2);
      const k = Math.floor(u * 3);
      cam(W * .3, H * .82, -PI / 2 + .5, true); cam(W * .7, H * .82, -PI / 2 - .5, true);
      if (id === 'rule180') { c.globalAlpha = .5 + .5 * Math.sin(tt * 4); cam(W * .5, H * .16, PI / 2, false); c.globalAlpha = 1; }
      if (id === 'eyeline') { c.strokeStyle = '#ffd27a'; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke(); c.setLineDash([]); }
      const ix = W - 76, iy = 8; c.fillStyle = '#000'; c.fillRect(ix, iy, 68, 42); c.fillStyle = k % 2 ? '#c9a8ff' : '#ffd27a'; c.beginPath(); c.arc(ix + (k % 2 ? 44 : 24), iy + 22, 9, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.font = `600 8px ${FONT}`; c.fillText(k % 2 ? 'B looks left' : 'A looks right', ix + 4, iy + 39);
    } else { c.strokeStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(W / 2, H / 2, 60, PI * .55, PI * 1.45); c.stroke(); const a1 = PI * .7, a2 = a1 + lerp(.15, .6, q); cam(W / 2 + Math.cos(a1) * 60, H / 2 + Math.sin(a1) * 60, a1 + PI, true); cam(W / 2 + Math.cos(a2) * 60, H / 2 + Math.sin(a2) * 60, a2 + PI, a2 - a1 > .5); c.fillStyle = '#fff'; c.font = `700 11px ${FONT}`; c.fillText(Math.round((a2 - a1) * 180 / PI) + '°', W / 2 - 80, H / 2 + 4); }
    return;
  }
  const S = sp.sc || {};
  const ox = { thirds: lerp(0, -1, q), golden: lerp(0, -.9, q), leadroom: lerp(0, -1.1, q), shortside: lerp(0, 1.1, q), negative: lerp(0, -1.3, q) }[id] || 0;
  scene3d(c, Object.assign({ w: 'nature', tod: 'golden', s: 'person', look: 'linen', m: 'compose', D: 4.6, nohold: 1, noseam: 1 }, S, { posx: ox }), tt, null, true);
  c.save(); c.strokeStyle = `rgba(255,255,255,${.75 * q})`; c.lineWidth = 1;
  const L = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  switch (id) {
    case 'thirds': case 'leadroom': case 'shortside': case 'negative': case 'safezone': if (id !== 'safezone') { L(W / 3, 0, W / 3, H); L(W * 2 / 3, 0, W * 2 / 3, H); L(0, H / 3, W, H / 3); L(0, H * 2 / 3, W, H * 2 / 3); } if (id === 'leadroom' || id === 'shortside') { c.fillStyle = id === 'leadroom' ? 'rgba(143,227,207,.18)' : 'rgba(255,90,90,.18)'; c.fillRect(id === 'leadroom' ? W * .45 : 0, 0, W * .55, H); } if (id === 'safezone') { const vw = H * 9 / 16, vx = W / 2 - vw / 2; c.strokeStyle = '#ff6a4d'; c.strokeRect(vx, 0, vw, H); c.fillStyle = 'rgba(255,90,90,.25)'; c.fillRect(vx, 0, vw, H * .12); c.fillRect(vx, H * .78, vw, H * .22); c.fillRect(vx + vw * .84, H * .35, vw * .16, H * .43); } break;
    case 'center': case 'symmetry': L(W / 2, 0, W / 2, H); if (id === 'symmetry') L(0, H / 2, W, H / 2); break;
    case 'golden': { c.beginPath(); let x = W * .618, y = 0, w = W * .382, h = H, s = Math.min(w, h); for (let i = 0; i < 6; i++) { c.rect(x, y, w, h); w *= .618; h *= .618; } c.stroke(); c.beginPath(); c.arc(W * .38, H * .62, H * .62 * q, -PI / 2, 0); c.stroke(); void s; break; }
    case 'lines': c.strokeStyle = `rgba(255,106,77,${q})`; c.lineWidth = 2; L(0, H, W / 2, H * .45); L(W, H, W / 2, H * .45); break;
    case 'diagonal': c.strokeStyle = `rgba(255,106,77,${q})`; c.lineWidth = 2; L(0, H, W, 0); break;
    case 'triangle': c.strokeStyle = `rgba(255,106,77,${q})`; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2, H * .2); c.lineTo(W * .78, H * .85); c.lineTo(W * .22, H * .85); c.closePath(); c.stroke(); break;
    case 'framein': c.strokeStyle = `rgba(255,106,77,${q})`; c.lineWidth = 2; c.strokeRect(W * .25, H * .15, W * .5, H * .7); break;
    case 'headroom': { c.strokeStyle = `rgba(255,106,77,${q})`; L(0, H * .12, W, H * .12); c.fillStyle = `rgba(143,227,207,${.18 * q})`; c.fillRect(0, 0, W, H * .12); break; }
    case 'layers': ['foreground', 'subject', 'background'].forEach((t2, i) => { c.fillStyle = `rgba(255,255,255,${q})`; c.font = `600 9px ${FONT}`; c.fillText(t2, 8, H - 10 - i * 40); }); break;
    case 'fill': c.strokeStyle = `rgba(255,106,77,${q})`; c.lineWidth = 2; c.strokeRect(3, 3, W - 6, H - 6); break;
    case 'oddnum': case 'pattern': case 'balance': case 'contrast': case 'reflection': case 'depth': case 'silhouette': break;
  }
  c.restore();
};
KIND.scene = (c, sp, tt, stt) => scene3d(c, sp, tt, stt);
})();
