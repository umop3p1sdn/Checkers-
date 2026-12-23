// Online: Firebase Realtime Database via REST + EventSource. Leest en schrijft ALLEEN onder /checkers/ (het project wordt gedeeld met de basketbal-app).
const lokaal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), DB = (lokaal && new URLSearchParams(location.search).get('db')) || 'https://basketball-30825-default-rtdb.europe-west1.firebasedatabase.app';
const url = (c, p = '') => `${DB}/checkers/spel/${c}${p ? '/' + p : ''}.json`;
const haal = async (c, p) => { const r = await fetch(url(c, p), {cache:'no-store'}); if (!r.ok) throw new Error('lezen ' + r.status); return r.json(); };
const zet = async (c, p, v) => { const r = await fetch(url(c, p), {method:'PUT', body:JSON.stringify(v)}); if (!r.ok) throw new Error('schrijven ' + r.status); };
const wacht = s => new Promise(r => setTimeout(r, s*1000)), OUD = 48*3600e3;
export const ID = (() => { let i; try { i = localStorage.getItem('ck_id'); } catch(_){} if (!i){ i = Math.random().toString(36).slice(2, 12); try { localStorage.setItem('ck_id', i); } catch(_){} } return i; })();
export async function maak(kant){ for (let k = 0; k < 12; k++){ const c = String(1000 + Math.floor(Math.random()*9000)), s = await haal(c); if (s && Date.now() - s.t < OUD) continue; await zet(c, '', {t:{'.sv':'timestamp'}, id:{[kant]:ID}, p:1}); return c; } throw new Error('geen vrije code'); }
export async function doeMee(c){ const s = await haal(c); if (!s || !s.id) return {fout:'This code does not exist'}; for (const k of ['w', 'z']) if (s.id[k] === ID) return {kant:k};
  const k = s.id.w ? 'z' : 'w'; if (s.id[k]) return {fout:'This game is already full'}; await zet(c, 'id/' + k, ID); await wacht(0.5); return (await haal(c, 'id/' + k)) === ID ? {kant:k} : {fout:'This game is already full'}; }
export class Lijn {
  constructor(code, kant, bij){ this.c = code; this.k = kant; this.bij = bij; this.s = null; this.uit = []; this.ok = true; this.open(); this.hart(); this.iv = setInterval(() => this.hart(), 12000); this.zicht = () => { if (!document.hidden){ this.open(); this.hart(); } }; document.addEventListener('visibilitychange', this.zicht); }
  open(){ if (this.es) this.es.close(); const es = this.es = new EventSource(url(this.c)); const op = soort => e => { const m = JSON.parse(e.data); if (!m) return; this.zetIn(m.path, m.data, soort === 'patch'); this.staat(true); this.bij(this.s); };
    es.addEventListener('put', op('put')); es.addEventListener('patch', op('patch')); es.onerror = () => { this.staat(false); if (es.readyState === 2 && !this.dicht) setTimeout(() => this.es === es && this.open(), 2500); }; }
  staat(o){ if (o !== this.ok){ this.ok = o; this.bij(this.s); } }
  zetIn(pad, d, patch){ const P = pad.split('/').filter(Boolean); if (patch){ for (const k in d) this.zetIn(pad + '/' + k, d[k]); return; } if (!P.length){ this.s = d; return; } this.s = this.s || {}; let o = this.s; for (const k of P.slice(0, -1)) o = o[k] = (o[k] && typeof o[k] === 'object') ? o[k] : {}; const l = P[P.length - 1]; if (d === null) delete o[l]; else o[l] = d; }
  hart(){ zet(this.c, 'hb/' + this.k, {'.sv':'timestamp'}).then(() => this.staat(true), () => this.staat(false)); }
  // blijft proberen tot het gelukt is, op volgorde
  async stuur(pad, v){ this.uit.push([pad, v]); if (this.bezig) return; this.bezig = true; while (this.uit.length && !this.dicht){ try { await zet(this.c, ...this.uit[0]); this.uit.shift(); this.staat(true); } catch(_){ this.staat(false); await wacht(2); } } this.bezig = false; }
  sluit(){ this.dicht = true; this.es && this.es.close(); clearInterval(this.iv); document.removeEventListener('visibilitychange', this.zicht); }
}
