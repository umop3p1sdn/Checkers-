// Computertegenstander. Draait als aparte worker, zodat het beeld (en VR) niet hapert terwijl hij nadenkt.
import {zetten, doe} from './regels.js';
export const NIVEAU = {Makkelijk:{diep:2, fout:0.3, ruis:40, ms:300}, Normaal:{diep:4, fout:0, ruis:10, ms:900}, Moeilijk:{diep:30, fout:0, ruis:2, ms:1200}};
const W = new Int16Array(100); for (let i = 0; i < 100; i++){ const c = i%10; W[i] = 5 - Math.abs(c - 4.5)|0; }
// stand gezien vanuit burgers (positief = goed voor burgers)
function waarde(b){ let s = 0, n = 0, wd = 0, zd = 0; for (let i = 0; i < 100; i++){ const v = b[i]; if (!v) continue; n++; const r = i/10|0;
    if (v === 1) s += 100 + (9 - r)*(9 - r)*0.45 + W[i]*1.6 + (r === 9 ? 7 : 0); else if (v === -1) s -= 100 + r*r*0.45 + W[i]*1.6 + (r === 0 ? 7 : 0);
    else if (v === 2){ s += 310 + W[i]*2; wd++; } else { s -= 310 + W[i]*2; zd++; } }
  return s + (s > 60 ? 1 : s < -60 ? -1 : 0)*(40 - n)*2.2; }   // wie voorstaat ruilt graag af
let eind = 0, knopen = 0; const STOP = {};
function zoek(b, k, d, al, be, ply){ if ((++knopen & 511) === 0 && Date.now() > eind) throw STOP; const Z = zetten(b, k); if (!Z.length) return -20000 + ply; const sla = Z[0].sl.length > 0;
  if (d <= 0 && !sla) return waarde(b)*k; if (ply > 40) return waarde(b)*k; if (Z.length === 1 && ply < 30) d++;   // slaan en gedwongen zetten altijd doorrekenen
  if (sla && Z.length > 1) Z.sort((x, y) => y.sl.reduce((s, i) => s + Math.abs(b[i]), 0) - x.sl.reduce((s, i) => s + Math.abs(b[i]), 0)); const kk = killer[ply]; if (kk) for (let i = 1; i < Z.length; i++) if (Z[i].v*100 + Z[i].n === kk){ const t = Z[i]; Z[i] = Z[0]; Z[0] = t; break; }
  let best = -1e9; for (const z of Z){ const s = -zoek(doe(b, z), -k, d - 1, -be, -al, ply + 1); if (s > best) best = s; if (s > al) al = s; if (al >= be){ killer[ply] = z.v*100 + z.n; break; } } return best; }
const killer = [];
// geeft het nummer van de gekozen zet in zetten(b, k). eerder = standen die al geweest zijn (tegen eindeloos heen en weer)
export function kies(b, k, niveau, eerder = [], toeval = Math.random){ b = Int8Array.from(b); const N = NIVEAU[niveau] || NIVEAU.Normaal, Z = zetten(b, k), t0 = Date.now(); if (Z.length < 2) return {i:0, diep:0, ms:0}; if (toeval() < N.fout) return {i:toeval()*Z.length|0, diep:0, ms:0};
  eind = t0 + N.ms; knopen = 0; killer.length = 0; const her = new Set(eerder), L = Z.map((z, i) => { const n = doe(b, z); return {i, n, s:0, r:toeval()*N.ruis - (her.has(-k + ':' + n.join('')) ? 60 : 0)}; }); let keus = L[0], diep = 0;
  try { for (let d = 1; d <= N.diep; d++){ let al = -1e9, best = null; for (const m of L){ const s = -zoek(m.n, -k, d - 1, -1e9, -(al - m.r - 0.01), 1) + m.r; m.s = s; if (s > al){ al = s; best = m; } } keus = best; diep = d; L.sort((x, y) => y.s - x.s); if (Math.abs(al) > 15000) break; } } catch(e){ if (e !== STOP) throw e; }
  return {i:keus.i, diep, ms:Date.now() - t0, knopen}; }
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = e => { const m = e.data; postMessage({id:m.id, ...kies(m.b, m.k, m.niveau, m.eerder)}); };
