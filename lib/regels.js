// Damregels (internationaal, 10x10). Losse module zonder beeld, zodat hij apart te testen is.
// Bord: 100 velden (rij*10+kolom). 1/2 = burger/burgerdam, -1/-2 = militair/militairdam. Burgers (wit) staan onder (rij 6-9) en beginnen.
export const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
export const donker = i => ((i/10|0) + i%10) % 2 === 1;
export function begin(){ const b = new Int8Array(100); for (let i = 0; i < 100; i++) if (donker(i)) b[i] = i < 40 ? -1 : i >= 60 ? 1 : 0; return b; }
export function zetten(b, beurt){
  const uit = []; let max = 0;
  const stap = (i, d) => { const r = (i/10|0) + d[0], c = i%10 + d[1]; return r < 0 || r > 9 || c < 0 || c > 9 ? -1 : r*10 + c; };
  const slaan = (van, nu, dam, pad, sl) => {
    let verder = false;
    for (const d of DIRS){
      let j = stap(nu, d); if (dam) while (j >= 0 && b[j] === 0) j = stap(j, d);
      if (j < 0 || Math.sign(b[j]) !== -beurt || sl.includes(j)) continue;
      let k = stap(j, d);
      while (k >= 0 && b[k] === 0){ verder = true; slaan(van, k, dam, [...pad, k], [...sl, j]); if (!dam) break; k = stap(k, d); }
    }
    if (!verder && sl.length){ if (sl.length > max){ max = sl.length; uit.length = 0; } if (sl.length === max) uit.push({v:van, n:nu, pad, sl}); }
  };
  for (let i = 0; i < 100; i++) if (Math.sign(b[i]) === beurt){ const s = b[i]; b[i] = 0; slaan(i, i, Math.abs(s) === 2, [i], []); b[i] = s; }
  if (max){ const g = new Set(); return uit.filter(z => { const k = z.v + '-' + z.n + '-' + [...z.sl].sort((x, y) => x - y); return g.has(k) ? false : g.add(k); }); }
  for (let i = 0; i < 100; i++) if (Math.sign(b[i]) === beurt){ const dam = Math.abs(b[i]) === 2;
    for (const d of DIRS){ if (!dam && d[0] !== -beurt) continue; let j = stap(i, d); while (j >= 0 && b[j] === 0){ uit.push({v:i, n:j, pad:[i, j], sl:[]}); if (!dam) break; j = stap(j, d); } } }
  return uit;
}
export function doe(b, z){ const n = b.slice(), s = n[z.v]; n[z.v] = 0; z.sl.forEach(i => n[i] = 0); n[z.n] = (s === 1 && z.n < 10) ? 2 : (s === -1 && z.n >= 90) ? -2 : s; return n; }
// Partijstand met remise-regels: 3x dezelfde stand, 25 zetten per speler alleen met dammen, of dam tegen dam.
export class Partij {
  constructor(){ this.b = begin(); this.beurt = 1; this.n = 0; this.stil = 0; this.een = 0; this.her = new Map(); this.uitslag = null; this.zetten = zetten(this.b, 1); this.tel(); }
  sleutel(){ return this.beurt + ':' + this.b.join(''); }
  tel(){ const k = this.sleutel(), n = (this.her.get(k) || 0) + 1; this.her.set(k, n); return n; }
  zoek(v, n, pad){ return this.zetten.find(z => z.v === v && z.n === n && z.pad.join('.') === pad); }
  zet(z){
    const steen = Math.abs(this.b[z.v]) === 1; this.b = doe(this.b, z); this.beurt = -this.beurt; this.n++; this.stil = z.sl.length || steen ? 0 : this.stil + 1;
    const over = [...this.b].filter(x => x); this.een = over.length === 2 && over.every(x => Math.abs(x) === 2) ? this.een + 1 : 0;
    this.zetten = zetten(this.b, this.beurt);
    if (!this.zetten.length) this.uitslag = {win:-this.beurt}; else if (this.tel() >= 3 || this.stil >= 50 || this.een >= 10) this.uitslag = {win:0};
  }
}
// Vrij zicht: staat er iemand binnen r van de lijn a-b? (velden, a en b zelf tellen niet)
export function vrijZicht(a, b, staand, r = 0.36){
  const ax = a%10, ay = a/10|0, dx = b%10 - ax, dy = (b/10|0) - ay, L = dx*dx + dy*dy;
  return !staand.some(i => { if (i === a || i === b) return false; const px = i%10 - ax, py = (i/10|0) - ay, t = (px*dx + py*dy)/L; return t > 0 && t < 1 && Math.hypot(px - t*dx, py - t*dy) < r; });
}
export function rng(s){ return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; }

// Wie schiet er? L = [{q, kant, soort, gebruikt}] van alle staande stukken (ook de slaande steen op zijn huidige veld), hist = soorten van alle vorige kills, van beide spelers.
// Altijd vrij zicht. Eerst loten om het soort wapen (wat net geweest is krijgt weinig kans), dan om wie van dat soort.
// RPG, sniper en granaatwerper tellen gewoon mee, nooit twee keer achter elkaar zo'n zwaar wapen; wie nog niet schoot en gevaar loopt krijgt iets meer kans.
export const ZWAAR = ['rpg', 'scope', 'gl'];
export const KANS = {hand:1, auto:1, shot:1, deag:1, rpg:0.8, scope:0.8, gl:0.8, vers:1.6, gevaar:2, op:0.12, dichtbij:5};
export function kiesSchutter(L, v, k, r, hist = []){
  const staand = L.map(x => x.q), af = (a, b) => Math.hypot(a%10 - b%10, (a/10|0) - (b/10|0)), vrij = L.filter(x => x.kant === k && vrijZicht(x.q, v, staand)), n = hist.length, soorten = [...new Set(vrij.map(x => x.soort))].sort();
  const G = soorten.map(s => { let w = KANS[s], W = vrij.filter(x => x.soort === s); const zwaar = ZWAAR.includes(s), net = hist[n - 1] === s;
    if (zwaar){ const vers = W.filter(x => !x.gebruikt); if (vers.length){ W = vers; w *= KANS.vers; const nood = vers.filter(x => L.some(y => y.kant !== k && y.q !== v && af(x.q, y.q) < 2.3)); if (nood.length){ W = nood; w *= KANS.gevaar; } } else w *= KANS.op; if (ZWAAR.includes(hist[n - 1])) w *= 0.001; }
    else if (s === 'shot'){ const d = W.filter(x => af(x.q, v) < 2.1); if (d.length){ W = d; w *= KANS.dichtbij; } }
    if (net) w *= s === 'shot' ? 0.12 : 0.02; else if (hist[n - 2] === s) w *= 0.4; return [w, W]; });
  let x = r()*G.reduce((a, g) => a + g[0], 0); const g = G.find(g => (x -= g[0]) < 0) || G[G.length - 1]; return {q:g[1][r()*g[1].length|0].q, zwaar:ZWAAR.includes(g[1][0].soort)}; }
// Wapens verdelen: 20 per speler. Zware wapens staan op rijen waar ze in de loop van de partij vrij zicht krijgen.
export const WAPENS20 = ['scope', 'scope', 'gl', 'gl', 'rpg', 'rpg', 'deag', 'deag', 'hand', 'hand', 'hand', 'auto', 'auto', 'auto', 'auto', 'shot', 'shot', 'shot', 'shot', 'shot'];
// rij 0 = achterste rij, 3 = voorste. Geeft per plek (0-19, van achter naar voor) een soort
export function verdeel(r){ const P = Array.from({length:20}, (_, i) => i), uit = Array(20).fill(null), zet = (soort, rijen) => { const V = P.filter(i => !uit[i] && rijen.includes(i/5|0)); uit[V[r()*V.length|0]] = soort; }; zet('rpg', ROW.rpg); zet('rpg', ROW.rpg); zet('scope', ROW.scope); zet('scope', ROW.scope); zet('gl', ROW.gl); zet('gl', ROW.gl); const rest = WAPENS20.slice(6).map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); for (let i = 0; i < 20; i++) if (!uit[i]) uit[i] = rest.pop(); return uit; }
export const ROW = {rpg:[0, 1], scope:[0, 1], gl:[0, 1]};
