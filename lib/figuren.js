// Figuren, wapens en voertuigen: laden, houding (wapen in beide handen), vallen (ragdoll naar het voorbeeld van Step-forward).
import * as T from './three.js';
export const MAAT = 0.75;                 // bordvelden per meter: een figuur van 1,80 m is 1,35 veld hoog
const V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
const lees = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; };
const kop = b => { const n = new Uint32Array(b, 4, 1)[0]; return [JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), 8 + n]; };
const TL = new T.TextureLoader();
export const textuur = u => TL.loadAsync(u).then(t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; });
let KLIPS, WAPENS; const MODEL = new Map(), DING = new Map();

export async function laadBasis(){ const [k, w] = await Promise.all([lees('art/clips.json'), lees('art/wapens.json')]); KLIPS = await k.json(); WAPENS = await w.json(); }

export function laadModel(n){ if (!MODEL.has(n)) MODEL.set(n, (async () => {
  const [b, map] = await Promise.all([lees('art/fig/' + n + '.bin').then(r => r.arrayBuffer()), textuur('art/fig/' + n + '.webp')]); map.flipY = false; map.needsUpdate = true;
  let [J, o] = kop(b); const nv = J.nv, pak = (A, k) => { const a = new A(b.slice(o, o + k*A.BYTES_PER_ELEMENT)); o += k*A.BYTES_PER_ELEMENT; return a; };
  const at = {position:new T.BufferAttribute(pak(Float32Array, nv*3), 3), normal:new T.BufferAttribute(pak(Int8Array, nv*4), 4, true), uv:new T.BufferAttribute(pak(Uint16Array, nv*2), 2, true),
    skinIndex:new T.BufferAttribute(pak(Uint8Array, nv*4), 4), skinWeight:new T.BufferAttribute(pak(Uint8Array, nv*4), 4, true)};
  const geo = ix => { const g = new T.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new T.BufferAttribute(ix, 1)); return g; };
  const vol = geo(pak(Uint16Array, J.ni)), licht = geo(pak(Uint16Array, J.nl));
  const mat = new T.MeshLambertMaterial({map, alphaTest:J.alpha ? 0.5 : 0, side:J.alpha ? T.DoubleSide : T.FrontSide});
  const pel = J.skel.find(s => s.n === 'pelvis').p, f = Math.hypot(...pel)/Math.hypot(...KLIPS.pel), clips = {};
  for (const c of KLIPS.clips) clips[c.n] = new T.AnimationClip(c.n, c.d, c.t.map(([naam, t, v]) => naam.endsWith('position')
    ? new T.VectorKeyframeTrack(naam, t, v.map((x, i) => (x - KLIPS.pel[i%3])*f + pel[i%3])) : new T.QuaternionKeyframeTrack(naam, t, v)));
  return {n, J, vol, licht, mat, map, clips};
})()); return MODEL.get(n); }
// grote textuur alleen als iemand van dichtbij in beeld komt
export async function scherp(M){ if (M.gr) return; M.gr = 1; try { const t = await textuur('art/fig/' + M.n + '_g.webp'); t.flipY = false; t.needsUpdate = true; M.mat.map = t; M.map.dispose(); } catch(_){} }

export function kogel40(){ if (!kogel40.g) kogel40.g = plak([draaivorm([[0, -0.035], [0.02, -0.035], [0.02, 0.01], [0.017, 0.03], [0.008, 0.042], [0, 0.044]], 0xb99a3a, 0, 0), draaivorm([[0.0207, -0.03], [0.0207, -0.012]], 0x4a4f35, 0, 0)]); WM = WM || new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide, color:0xd8dce0}); return new T.Mesh(kogel40.g, WM); }
export function laadDing(n, len){ if (!DING.has(n)) DING.set(n, (async () => {
  const [b, map] = await Promise.all([lees('art/ding/' + n + '.bin').then(r => r.arrayBuffer()), textuur('art/ding/' + n + '.webp')]); map.flipY = false; map.needsUpdate = true;
  let [J, o] = kop(b); const p = Float32Array.from(new Int16Array(b, o, J.nv*3), x => x/32767); o += Math.ceil(J.nv*3/2)*4;
  const uv = new Uint16Array(b, o, J.nv*2); o += J.nv*4; const I = new Uint16Array(b.slice(o)), mat = new T.MeshLambertMaterial({map, side:T.DoubleSide});
  const s = len/(J.bb[1][0] - J.bb[0][0]), y0 = n === 'jet' || n === 'viper' ? 0 : J.bb[0][1];
  for (let i = 0; i < p.length; i += 3){ const x = p[i], z = p[i + 2]; p[i] = z*s; p[i + 1] = (p[i + 1] - y0)*s; p[i + 2] = -x*s; }   // neus naar +z, wielen op 0
  const maak = ix => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2, true)); g.setIndex(ix); g.computeVertexNormals(); return new T.Mesh(g, mat); };
  const G = new T.Group();
  if (n === 'viper'){ const y = 0.17*s, rot = [], romp = [];           // rotorbladen losknippen zodat ze draaien
    for (let i = 0; i < I.length; i += 3) (I[i + 0] !== undefined && [0, 1, 2].every(k => p[I[i + k]*3 + 1] > y && p[I[i + k]*3 + 2] > -0.62*s) ? rot : romp).push(I[i], I[i + 1], I[i + 2]);
    let cx = 0, cz = 0; { let a = 1e9, c = -1e9, d = 1e9, e = -1e9; rot.forEach(i => { a = Math.min(a, p[i*3]); c = Math.max(c, p[i*3]); d = Math.min(d, p[i*3 + 2]); e = Math.max(e, p[i*3 + 2]); }); cx = (a + c)/2; cz = (d + e)/2; }
    const R = new T.Group(), rm = maak(rot); rm.position.set(-cx, 0, -cz); R.position.set(cx, 0, cz); R.add(rm); R.name = 'rotor'; G.add(maak(romp), R);
  } else G.add(maak(Array.from(I)));
  G.traverse(o => { if (o.isMesh) o.castShadow = true; }); return G;
})()); return DING.get(n).then(g => g.clone()); }

// len in meters, g = greep vanaf achter (deel van de lengte), h = greephoogte, v = voorhand, k = klap, s = soort (hand, auto, shot)
export const WAPEN = {
  'pistol-1':{s:'hand', len:0.22, g:0.2, h:0.32, snd:'ppq', k:1}, 'pistol-4':{s:'hand', len:0.25, g:0.2, h:0.44, snd:'m45', k:1.1}, 'pistol-6':{s:'hand', len:0.26, g:0.2, h:0.32, snd:'m1911', k:1.5}, 'revolver-4':{s:'hand', len:0.3, g:0.2, h:0.35, snd:'bersa', k:1.7},
  'shotgun-sawedoff':{s:'shot', len:0.55, g:0.25, h:0.32, v:0.24, snd:'cd', k:2.8, hagel:12}, 'shotgun-1':{s:'shot', len:0.95, g:0.3, h:0.3, v:0.36, snd:'m12', k:2.6, hagel:12}, 'shotgun-3':{s:'shot', len:0.95, g:0.3, h:0.3, v:0.36, snd:'nova', k:2.6, hagel:12},
  'assaultrifle-1':{s:'auto', len:0.78, g:0.11, h:0.32, v:0.3, vh:0.06, snd:'ar', k:0.7}, 'assaultrifle-3':{s:'auto', len:0.78, g:0.11, h:0.32, v:0.32, vh:0.07, snd:'ak', k:0.75}, 'submachinegun-2':{s:'auto', len:0.6, g:0.36, h:0.3, v:0.22, snd:'ppsh', k:0.55}, 'submachinegun-4':{s:'auto', len:0.55, g:0.17, h:0.32, v:0.2, vh:0.05, snd:'ppsh', k:0.55},
  'sniperrifle-3':{s:'hand', len:1.2, g:0.3, h:0.3, v:0.36, snd:'sniper', k:3}};
WAPEN.deagle = {s:'deag', model:'pistol-4', len:0.31, g:0.2, h:0.44, snd:'m1911', toon:0.62, k:2.7}; WAPEN['sniperrifle-3'].s = 'scope';
WAPEN.gl = {...WAPEN['assaultrifle-1'], s:'gl', model:'assaultrifle-1'};   // geweer met granaatwerper onder de loop
WAPEN.rpg = {s:'rpg', len:1, g:0.5, h:0, v:0.24, vh:0.0, snd:'sniper', k:2};
// RPG uit draaivormen: buis met houten mantel, trechter achter, vizier en grepen; de raketkop is een los deel dat wegvliegt
const draaivorm = (pt, kl, z0 = 0, y = 0.1) => { const g = new T.LatheGeometry(pt.map(([rr, z]) => new T.Vector2(rr, z)), 14).rotateX(Math.PI/2).translate(0, y, z0).toNonIndexed(); return kleur(g, kl); };
const kleur = (g, k) => { const c = new T.Color(k), n = g.attributes.position.count, a = new Float32Array(n*3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i*3); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
const plak = L => { const g = new T.BufferGeometry(); for (const k of ['position', 'color', 'normal']){ const t = L.map(x => x.attributes[k].array), a = new Float32Array(t.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of t){ a.set(x, o); o += x.length; } g.setAttribute(k, new T.BufferAttribute(a, 3)); } return g; };
const stang = (w, h, d, x, y, z, k, rx = 0) => kleur(new T.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z).toNonIndexed(), k);
let RB, RK; function rpgDelen(){ if (RB) return; const st = 0x3a3d3c, ho = 0x7a4a26;
  RB = plak([draaivorm([[0.021, -0.52], [0.021, 0.36], [0.017, 0.36]], st), draaivorm([[0.052, -0.66], [0.05, -0.64], [0.022, -0.52]], st), draaivorm([[0.022, -0.3], [0.033, -0.28], [0.033, 0.02], [0.022, 0.05]], ho), draaivorm([[0.026, 0.1], [0.026, 0.13]], 0x222423), stang(0.026, 0.11, 0.036, 0, 0.035, 0, ho, 0.25), stang(0.022, 0.1, 0.03, 0, 0.035, -0.17, ho, 0.15), stang(0.014, 0.05, 0.1, 0, 0.066, 0.03, st), stang(0.012, 0.06, 0.012, 0, 0.145, 0.3, st), stang(0.012, 0.05, 0.012, 0, 0.14, 0.09, st), stang(0.03, 0.045, 0.1, -0.035, 0.15, 0.02, 0x1d1f1e)]);
  RK = plak([draaivorm([[0.012, -0.12], [0.014, 0], [0.046, 0.07], [0.047, 0.1], [0.036, 0.17], [0.014, 0.27], [0.006, 0.3], [0, 0.3]], 0x5a6236, 0, 0), draaivorm([[0.0475, 0.075], [0.0475, 0.085]], 0xc9a227, 0, 0), ...[0, 1, 2, 3].map(i => kleur(new T.BoxGeometry(0.004, 0.05, 0.05).translate(0, 0.03, -0.1).rotateZ(i*Math.PI/2).toNonIndexed(), 0x2c2f2b))]); }
export function raketKop(){ rpgDelen(); WM = WM || new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide, color:0xd8dce0}); return new T.Mesh(RK, WM); }
export function granaat(){ if (!granaat.g) granaat.g = plak([draaivorm([[0, -0.045], [0.026, -0.036], [0.036, -0.012], [0.036, 0.012], [0.026, 0.034], [0.012, 0.042], [0.012, 0.056], [0, 0.056]], 0x47512c, 0, 0), stang(0.012, 0.01, 0.075, 0, 0.03, 0.02, 0xa9a9a0, -0.5)]); WM = WM || new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide, color:0xd8dce0}); const m = new T.Mesh(granaat.g, WM); m.castShadow = true; return m; }
const WG = {}; let WM;
const glDeel = {};
function wapenMesh(n){ const d = WAPEN[n]; if (n === 'rpg'){ const kop = raketKop(), m = new T.Mesh(RB, WM); m.castShadow = kop.castShadow = true; kop.position.set(0, 0.1, 0.42); m.add(kop); m.userData = {mond:0.7, my:0.1, kop}; return m; }
  if (!WG[n]){ const W = WAPENS[d.model || n], g = new T.BufferGeometry(), p = new Float32Array(W.p.length); for (let i = 0; i < p.length; i += 3){ p[i] = -W.p[i]*d.len; p[i + 1] = (W.p[i + 1] - W.h*d.h)*d.len; p[i + 2] = (W.p[i + 2] - d.g)*d.len; }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(W.c), 3)); g.computeVertexNormals(); let my = 0, mn = 0; const mz = d.len*(1 - d.g); for (let i = 0; i < p.length; i += 3) if (p[i + 2] > mz - d.len*0.03){ my += p[i + 1]; mn++; } g.userData.my = my/mn; WG[n] = g; }
  WM = WM || new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide, color:0xd8dce0}); const m = new T.Mesh(WG[n], WM); m.castShadow = true; if (n === 'gl'){ glDeel.g = glDeel.g || plak([draaivorm([[0, 0.2], [0.024, 0.2], [0.025, 0.21], [0.025, 0.44], [0.021, 0.44], [0.02, 0.4], [0, 0.4]], 0x26282a, 0, 0), draaivorm([[0.029, 0.2], [0.03, 0.22], [0.03, 0.32], [0.028, 0.34]], 0x1a1b1c, 0, 0), stang(0.012, 0.045, 0.02, 0, -0.035, 0.19, 0x1a1b1c, 0.3), stang(0.02, 0.03, 0.05, 0, 0.026, 0.25, 0x1a1b1c)]); const b = new T.Mesh(glDeel.g, WM); b.position.y = WG[n].userData.my - 0.062; b.castShadow = true; m.add(b); } m.userData.mond = d.len*(1 - d.g); m.userData.my = WG[n].userData.my; return m; }

let KG; const KERNM = new T.MeshLambertMaterial({vertexColors:true}); function kernGeo(){ if (KG) return KG; KG = new T.IcosahedronGeometry(1, 4); const p = KG.attributes.position, c = new Float32Array(p.count*3), v = V(), k = new T.Color(); for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); const n = Math.sin(v.x*9 + v.y*4)*Math.sin(v.y*11 - v.z*5)*Math.sin(v.z*8 + v.x*3); v.multiplyScalar(1 + n*0.16); p.setXYZ(i, v.x, v.y, v.z); k.set(n > 0.35 ? 0xb8543f : n < -0.3 ? 0x3a0505 : 0x7c0f0b); c.set([k.r, k.g, k.b], i*3); } KG.setAttribute('color', new T.BufferAttribute(c, 3)); KG.computeVertexNormals(); return KG; }
const PELS = ['pelvis', 'spine_03', 'Head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r'], ix = n => PELS.indexOf(n);
const PAREN = [['pelvis','spine_03'],['spine_03','Head'],['spine_03','upperarm_l'],['upperarm_l','lowerarm_l'],['lowerarm_l','hand_l'],['spine_03','upperarm_r'],['upperarm_r','lowerarm_r'],['lowerarm_r','hand_r'],['pelvis','thigh_l'],['thigh_l','calf_l'],['calf_l','foot_l'],['pelvis','thigh_r'],['thigh_r','calf_r'],['calf_r','foot_r'],
  ['upperarm_l','upperarm_r'],['thigh_l','thigh_r'],['pelvis','upperarm_l'],['pelvis','upperarm_r'],['spine_03','thigh_l'],['spine_03','thigh_r'],['upperarm_l','thigh_r'],['upperarm_r','thigh_l'],['Head','upperarm_l'],['Head','upperarm_r']];
const MOD = ['spine_01', 'spine_03', 'neck_01', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r'];
const KNIK = [['thigh_l','foot_l',0.55],['thigh_r','foot_r',0.55],['upperarm_l','hand_l',0.35],['upperarm_r','hand_r',0.35],['pelvis','Head',0.75]];
const KIND = {neck_01:'Head', upperarm_l:'lowerarm_l', lowerarm_l:'hand_l', upperarm_r:'lowerarm_r', lowerarm_r:'hand_r', thigh_l:'calf_l', calf_l:'foot_l', thigh_r:'calf_r', calf_r:'foot_r'};
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), q1 = Q(), q2 = Q(), q3 = Q(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), EEN = V(1, 1, 1);

export class Figuur {
  constructor(M, kant, wapen){
    this.M = M; this.kant = kant; this.wapen = wapen; this.g = new T.Group(); this.lijf = new T.Group(); this.lijf.scale.setScalar(MAAT); this.g.add(this.lijf);
    this.b = {}; const bs = M.J.skel.map(s => { const b = new T.Bone(); b.name = s.n; b.position.fromArray(s.p); b.quaternion.fromArray(s.q); this.b[s.n] = b; return b; });
    M.J.skel.forEach((s, i) => (s.o < 0 ? this.lijf : bs[s.o]).add(bs[i])); this.lijf.updateMatrixWorld(true);
    const wi = this.lijf.matrixWorld.clone().invert(), inv = bs.map(b => wi.clone().multiply(b.matrixWorld).invert());
    this.mesh = new T.SkinnedMesh(M.licht, M.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.lijf.add(this.mesh); this.mesh.bind(new T.Skeleton(bs, inv), new T.Matrix4());
    this.mix = new T.AnimationMixer(this.lijf); this.act = {}; for (const k of ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop']){ const a = this.act[k] = this.mix.clipAction(M.clips[k]); a.play(); a.setEffectiveWeight(k === 'Idle_Loop' ? 1 : 0); }
    this.act.Idle_Loop.time = Math.random()*3; this.loop = 0; this.loopDoel = 0; this.richt = 0; this.richtDoel = 0; this.kick = 0; this.schud = 0; this.dt = 0; this.eraf = new Set(); this.brok = []; this.schrik = 0; this.schrikAs = V(1, 0, 0); this.doelP = V(0, 1.35, 5);
    this.W = wapenMesh(wapen); this.lang = !!WAPEN[wapen].v; this.lijf.add(this.W); this.handStand(); this.werk(0);
  }
  detail(aan){ if (this.eraf.size){ if (aan) scherp(this.M); return; } this.mesh.geometry = aan ? this.M.vol : this.M.licht; if (aan) scherp(this.M); }
  // handstand uit de pistoolhouding: hand-draaiing ten opzichte van een wapen dat recht vooruit wijst
  handStand(){ if (this.M.hand) return; const m = this.mix, a = m.clipAction(this.M.clips.Pistol_Aim_Neutral); Object.values(this.act).forEach(x => x.setEffectiveWeight(0)); a.play(); m.update(0); this.lijf.updateMatrixWorld(true);
    const L = this.lijf.getWorldQuaternion(Q()).invert(); this.M.hand = {r:L.clone().multiply(this.b.hand_r.getWorldQuaternion(Q())), l:L.clone().multiply(this.b.hand_l.getWorldQuaternion(Q()))}; a.stop(); this.act.Idle_Loop.setEffectiveWeight(1); }
  // 2-bots IK in lijfruimte (meters)
  arm(k, doel, pool){ this.ik('upperarm_' + k, 'lowerarm_' + k, 'hand_' + k, doel, pool); }
  been(k, doel, pool){ this.ik('thigh_' + k, 'calf_' + k, 'foot_' + k, doel, pool); }
  ik(na, nb, nh, doel, pool){ const L = this.lijf.matrixWorld, A = this.b[na], B = this.b[nb], H = this.b[nh]; m1.copy(L).invert();
    const S = V().setFromMatrixPosition(A.matrixWorld).applyMatrix4(m1), E = V().setFromMatrixPosition(B.matrixWorld).applyMatrix4(m1), P = V().setFromMatrixPosition(H.matrixWorld).applyMatrix4(m1);
    const la = S.distanceTo(E), lb = E.distanceTo(P), D = doel.clone().sub(S), d = Math.min(D.length(), (la + lb)*0.995); D.normalize(); const x = (la*la - lb*lb + d*d)/(2*d), h = Math.sqrt(Math.max(0, la*la - x*x));
    const n = pool.clone().addScaledVector(D, -pool.dot(D)).normalize(), E2 = S.clone().addScaledVector(D, x).addScaledVector(n, h), P2 = S.clone().addScaledVector(D, d);
    this.draai(A, E.sub(S).normalize(), E2.clone().sub(S).normalize()); P.setFromMatrixPosition(H.matrixWorld).applyMatrix4(m1); E.setFromMatrixPosition(B.matrixWorld).applyMatrix4(m1);
    this.draai(B, P.sub(E).normalize(), P2.sub(E).normalize()); }
  lijfQ(b){ return this.lijf.getWorldQuaternion(Q()).invert().multiply(b.getWorldQuaternion(Q())); }
  zetQ(b, q){ const p = this.lijfQ(b.parent); b.quaternion.copy(p.invert().multiply(q)); b.updateMatrixWorld(true); }
  draai(b, van, naar){ this.zetQ(b, Q().setFromUnitVectors(van, naar).multiply(this.lijfQ(b))); }
  houding(){ const f = this.M.J.h/1.8, r = this.richt, L = this.lang, d = WAPEN[this.wapen];
    const gl = L ? V(-0.17, 1.08, 0.24) : V(-0.1, 0.98, 0.3), gh = L ? V(-0.13, 1.4, 0.27) : V(-0.04, 1.44, 0.5), g = gl.lerp(gh, r).multiplyScalar(f);
    if (d.s === 'rpg') g.copy(gl.set(-0.2, 1.12, 0.16).lerp(gh.set(-0.21, 1.42, 0.17), r)).multiplyScalar(f);
    const dl = L ? V(0.62, -0.42, 0.66) : V(0.16, -0.72, 0.68), dh = this.doelP.clone().sub(gh.multiplyScalar(f)).normalize(), dir = dl.normalize().lerp(dh, r).normalize(); g.addScaledVector(dir, -this.kick*0.07); dir.y += this.kick*(L ? 0.07 : 0.22); dir.normalize();
    const X = V(0, 1, 0).cross(dir).normalize(), Y = dir.clone().cross(X), gq = Q().setFromRotationMatrix(m2.makeBasis(X, Y, dir));
    if (this.los === undefined){ this.W.position.copy(g); this.W.quaternion.copy(gq); }
    const hr = gq.clone().multiply(this.M.hand.r), hl = gq.clone().multiply(this.M.hand.l); if (L) hl.premultiply(q1.setFromAxisAngle(dir, -0.9));
    this.lijf.updateMatrixWorld(true);
    const pr = g.clone().sub(V(0, 0.085*f, 0).applyQuaternion(hr)).addScaledVector(X, -0.02), pl = (L ? g.clone().addScaledVector(dir, d.v).addScaledVector(Y, d.vh || 0) : g.clone().addScaledVector(X, 0.03).addScaledVector(Y, -0.02)).sub(V(0, 0.085*f, 0).applyQuaternion(hl));
    if (!this.eraf.has('arm_r')){ this.arm('r', pr, V(-0.75, -1, -0.1)); this.zetQ(this.b.hand_r, hr); }
    if (this.worp !== undefined && !this.eraf.has('arm_l')){ const u = this.worp, h = u < 0.25 ? V(0.25, 1.1, 0.3).lerp(V(0.36, 1.72, -0.28), u*4) : u < 0.5 ? V(0.36, 1.72, -0.28) : V(0.36, 1.78, -0.28).lerp(V(0.1, 1.42, 0.62), Math.min(1, (u - 0.5)*5)); this.arm('l', h.multiplyScalar(f), V(0.8, -0.3, -0.5)); this.zetQ(this.b.spine_03, q2.setFromAxisAngle(V(0, 1, 0), u < 0.5 ? 0.35*Math.min(1, u*4) : 0.35 - 0.8*Math.min(1, (u - 0.5)*5)).multiply(this.lijfQ(this.b.spine_03))); }
    else if (!this.eraf.has('arm_l') && !this.eraf.has('arm_r')){ this.arm('l', pl, V(0.6, -1, 0)); this.zetQ(this.b.hand_l, hl); }
    if (this.schrik > 0.01) for (const [n, k] of [['spine_01', 0.4], ['spine_03', 0.6]]){ const b = this.b[n]; if (b) this.zetQ(b, q2.setFromAxisAngle(this.schrikAs, this.schrik*k).multiply(this.lijfQ(b))); }
    if (r > 0.01 && this.b.Head){ this.draai(this.b.neck_01, V(0, 0, 1), V(L ? -0.16*r : 0, -0.12*r, 1).normalize()); } }
  mond(uit){ return uit.set(0, this.W.userData.my, this.W.userData.mond).applyMatrix4(this.W.matrixWorld); }
  // s = verstreken tijd (al vertraagd bij slow motion)
  werk(s){ if (this.rag) return; this.losTik(s); const n = (x, d, v) => x + (d - x)*(1 - Math.exp(-v*s)); this.loop = n(this.loop, this.loopDoel, 10); this.richt = n(this.richt, this.richtDoel, 9); this.kick = n(this.kick, 0, 16); this.schrik = n(this.schrik, 0, 6);
    const w = Math.min(1, this.loop), j = this.ren ? w : 0; this.act.Idle_Loop.setEffectiveWeight(1 - w); this.act.Walk_Loop.setEffectiveWeight(w - j); this.act.Jog_Fwd_Loop.setEffectiveWeight(j); if (this.vast) for (const [b, q] of this.vast) b.quaternion.copy(q); this.mix.update(s); this.vast = this.vast || (this.pose ? Object.keys(this.b) : MOD).map(n => [this.b[n], Q()]).filter(x => x[0]); for (const [b, q] of this.vast) q.copy(b.quaternion); if (!this.vrij) this.houding(); if (this.pose) this.pose(this, s); }
  // ---- vallen ----
  val(ruimte, stoten){ this.rt = ruimte; const inv = ruimte.matrixWorld.clone().invert(), rq = ruimte.getWorldQuaternion(Q()).invert(); this.lijf.updateMatrixWorld(true);
    const p = b => V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv), q = b => rq.clone().multiply(b.getWorldQuaternion(Q())), k = MAAT*(this.g.scale.x || 1);
    const P = PELS.map(n => { const x = p(this.b[n]); return {n, p:x, o:x.clone(), v:V(), r:(/Head/.test(n) ? 0.11 : /pelvis|spine/.test(n) ? 0.1 : /foot|hand/.test(n) ? 0.05 : 0.07)*k}; });
    for (const [n, v] of stoten){ const i = ix(n); if (i >= 0) P[i].v.addScaledVector(v, k); }
    const F = () => [this.frame(P[1].p, P[0].p, P[12].p, P[9].p), this.frame(P[2].p, P[1].p, P[6].p, P[3].p)], [fp, fb] = F();
    const rust = {}; for (const n in KIND){ const b = this.b[n]; rust[n] = {q:q(b), d:P[ix(KIND[n])].p.clone().sub(p(b)).normalize()}; }
    this.rag = {P, k, rest:0, C:PAREN.map(([a, b]) => [ix(a), ix(b), P[ix(a)].p.distanceTo(P[ix(b)].p)]), N:KNIK.map(([a, b, f]) => [ix(a), ix(b), P[ix(a)].p.distanceTo(P[ix(b)].p)*f]), rust, F, pel:fp.invert().multiply(q(this.b.pelvis)), bor:fb.invert().multiply(q(this.b.spine_03))};
    this.ontkoppel(); this.wapenLos(ruimte); }
  ontkoppel(){ const w = new Set(); for (const d of this.eraf){ const [a, z] = d.split('_'); (a === 'arm' ? ['lowerarm_' + z, 'hand_' + z] : a === 'been' ? ['calf_' + z, 'foot_' + z] : []).forEach(n => w.add(ix(n))); } const R = this.rag, f = L => L.filter(c => !w.has(c[0]) && !w.has(c[1])); R.C = f(R.C); R.N = f(R.N); R.zonder = w; for (const i of w) R.P[i].v.set(0, 0, 0); }
  wapenLos(ruimte){ if (this.los !== undefined) return; const inv = ruimte.matrixWorld.clone().invert(), rq = ruimte.getWorldQuaternion(Q()).invert(), k = MAAT*(this.g.scale.x || 1);
    const W = this.W, wp = V().setFromMatrixPosition(W.matrixWorld).applyMatrix4(inv), wq = rq.clone().multiply(W.getWorldQuaternion(Q())); ruimte.add(W); W.position.copy(wp); W.quaternion.copy(wq); W.scale.setScalar(k);
    this.los = {v:V((Math.random() - 0.5)*1.5, 1.2, (Math.random() - 0.5)*1.5), as:V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), w:7}; }
  // ledemaat of hoofd eraf: driehoeken van dat stuk worden een los voorwerp, met een stomp op beide snijvlakken
  knip(deel, ruimte, los = true){ if (this.eraf.has(deel)) return null; this.eraf.add(deel); const [d, z] = deel.split('_'), keten = d === 'arm' ? ['upperarm_', 'lowerarm_', 'hand_'].map(x => x + z) : d === 'been' ? ['thigh_', 'calf_', 'foot_', 'ball_'].map(x => x + z) : ['Head'];
    const nr = new Set(keten.map(n => this.M.J.skel.findIndex(x => x.n === n))), G = this.mesh.geometry, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, I = this.idx || this.M.vol.index.array, in_ = i => { let w = 0; for (let c = 0; c < 4; c++) if (nr.has(si.getComponent(i, c))) w += sw.getComponent(i, c); return w > 0.6; };
    const blijf = [], weg = []; for (let i = 0; i < I.length; i += 3){ const n = in_(I[i]) + in_(I[i + 1]) + in_(I[i + 2]); if (n === 3) weg.push(I[i], I[i + 1], I[i + 2]); else if (!n) blijf.push(I[i], I[i + 1], I[i + 2]); }   // de rand ertussen vervalt: die trok lange punten
    this.idx = blijf; const g = new T.BufferGeometry(); for (const k in G.attributes) g.setAttribute(k, G.attributes[k]); g.setIndex(blijf); this.lijf.updateMatrixWorld(true); this.mesh.skeleton.update();
    const b = this.b[keten[0]], R = d === 'arm' ? 0.04 : d === 'been' ? 0.062 : 0.045, stomp = () => { const o = new T.Mesh(kernGeo(), KERNM); o.scale.set(R, R, R*0.35); return o; }, st = stomp(); b.parent.add(st); st.position.copy(b.position); st.quaternion.setFromUnitVectors(V(0, 0, 1), a1.copy(b.position).normalize()); if (d === 'arm') st.position.addScaledVector(b.position, 0.12);
    const inv = ruimte.matrixWorld.clone().invert(), joint = V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv); let uit = null;
    if (los && weg.length){ const mp = new Map(), P = [], U = [], X = [], v = V(), mw = inv.clone().multiply(this.mesh.matrixWorld); for (const i of weg){ let j = mp.get(i); if (j === undefined){ j = mp.size; mp.set(i, j); v.fromBufferAttribute(G.attributes.position, i); this.mesh.applyBoneTransform(i, v); v.applyMatrix4(mw); P.push(v.x, v.y, v.z); U.push(G.attributes.uv.getX(i), G.attributes.uv.getY(i)); } X.push(j); }
      const c = V(); for (let i = 0; i < P.length; i += 3) c.add(a1.set(P[i], P[i + 1], P[i + 2])); c.multiplyScalar(3/P.length); for (let i = 0; i < P.length; i += 3){ P[i] -= c.x; P[i + 1] -= c.y; P[i + 2] -= c.z; }
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); lg.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); lg.setIndex(X); lg.computeVertexNormals(); uit = new T.Mesh(lg, this.M.mat); uit.castShadow = true; uit.position.copy(c); const s2 = stomp(); s2.position.copy(joint).sub(c); s2.quaternion.setFromUnitVectors(V(0, 0, 1), a1.copy(s2.position).normalize()); s2.position.multiplyScalar(d === 'been' ? 0.78 : 0.84); s2.scale.multiplyScalar(MAAT*0.85); uit.add(s2); uit.userData.as = joint.clone().sub(c).normalize(); ruimte.add(uit); this.brok.push(uit); }
    if (this.rag) this.ontkoppel(); this.mesh.geometry = g; if (deel === 'arm_r') this.wapenLos(ruimte); return {o:uit, p:joint}; }
  // ---- hoofd stap voor stap kapot (zoals in Step-forward) ----
  hoofdInfo(){ const M = this.M; if (M.hoofd) return M.hoofd; const n = M.J.skel.findIndex(x => x.n === 'Head'), A = M.vol.attributes, si = A.skinIndex, sw = A.skinWeight, wie = new Uint8Array(M.J.nv), lo = V(9, 9, 9), hi = V(-9, -9, -9), v = V(); for (let i = 0; i < M.J.nv; i++){ let w = 0; for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === n) w += sw.getComponent(i, c); if (w > 0.6){ wie[i] = 1; v.fromBufferAttribute(A.position, i); lo.min(v); hi.max(v); } }
    return M.hoofd = {n, wie, mid:lo.clone().add(hi).multiplyScalar(0.5), half:hi.sub(lo).multiplyScalar(0.5)}; }
  hoofdMid(ruimte){ const H = this.hoofdInfo(); this.lijf.updateMatrixWorld(true); return V().copy(H.mid).applyMatrix4(this.mesh.skeleton.boneInverses[H.n]).applyMatrix4(this.b.Head.matrixWorld).applyMatrix4(m1.copy(ruimte.matrixWorld).invert()); }
  // stuk 1: hap eruit · 2: groot deel weg · 3: alles uit elkaar. ri = kant waar het stuk af gaat (lijfruimte). Geeft losse stukken terug.
  hoofdStuk(stuk, ri, ruimte, toeval){ if (this.eraf.has('Head') || this.eraf.has('kop')) return null; const H = this.hoofdInfo(), P = this.M.vol.attributes.position, U = this.M.vol.attributes.uv, I = this.idx || Array.from(this.M.vol.index.array), v = V(), blijf = [], groep = new Map(), grens = stuk === 1 ? 0.38 : 0.02, alles = stuk >= 3, k = alles ? Array.from({length:7}, (_, i) => V(Math.cos(i*2.4), 0.9 - i*0.3, Math.sin(i*2.4)).normalize()) : null;
    ri = ri.clone().normalize(); for (let i = 0; i < I.length; i += 3){ const a = I[i], b = I[i + 1], c = I[i + 2]; if (!(H.wie[a] && H.wie[b] && H.wie[c])){ blijf.push(a, b, c); continue; } v.fromBufferAttribute(P, a).add(a1.fromBufferAttribute(P, b)).add(a2.fromBufferAttribute(P, c)).multiplyScalar(1/3).sub(H.mid).divide(H.half); let g = -1; if (alles){ let best = -9; k.forEach((q, j) => { const d = q.dot(v); if (d > best){ best = d; g = j; } }); } else if (v.dot(ri) + Math.sin(v.y*9 + v.x*7)*0.07 > grens) g = v.dot(a3.set(ri.z, 0.4, -ri.x)) > 0 ? 0 : 1; if (g < 0) blijf.push(a, b, c); else { if (!groep.has(g)) groep.set(g, []); groep.get(g).push(a, b, c); } }
    this.idx = blijf; const g = new T.BufferGeometry(); for (const n in this.M.vol.attributes) g.setAttribute(n, this.M.vol.attributes[n]); g.setIndex(blijf); this.mesh.geometry = g; this.eraf.add(alles ? 'Head' : 'hap'); this.lijf.updateMatrixWorld(true); this.mesh.skeleton.update(); const b = this.b.Head, inv = ruimte.matrixWorld.clone().invert(), mw = inv.clone().multiply(this.mesh.matrixWorld);
    if (!this.kern && !alles){ const m = new T.Mesh(kernGeo(), KERNM); m.position.copy(H.mid).applyMatrix4(this.mesh.skeleton.boneInverses[H.n]); m.quaternion.setFromRotationMatrix(m1.copy(this.mesh.skeleton.boneInverses[H.n])); m.scale.copy(H.half).multiplyScalar(0.8); b.add(m); this.kern = m; } if (alles){ if (this.kern) this.kern.removeFromParent(); const s = new T.Mesh(kernGeo(), KERNM); s.scale.set(0.045, 0.045, 0.02); b.parent.add(s); s.position.copy(b.position); s.quaternion.setFromUnitVectors(V(0, 0, 1), a1.copy(b.position).normalize()); }
    const uit = [], mid = V().copy(H.mid).applyMatrix4(m1.copy(b.matrixWorld).premultiply(inv).multiply(this.mesh.skeleton.boneInverses[H.n])); for (const L of groep.values()){ const mp = new Map(), p = [], u = [], x = [], c = V(); for (const i of L){ let j = mp.get(i); if (j === undefined){ j = mp.size; mp.set(i, j); v.fromBufferAttribute(P, i); this.mesh.applyBoneTransform(i, v); v.applyMatrix4(mw); c.add(v); p.push(v.x, v.y, v.z); u.push(U.getX(i), U.getY(i)); } x.push(j); } c.multiplyScalar(3/p.length); const as = c.clone().sub(mid); for (let i = 0; i < p.length; i += 3){ p[i] -= c.x; p[i + 1] -= c.y; p[i + 2] -= c.z; }
      const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); lg.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); lg.setIndex(x); lg.computeVertexNormals(); const o = new T.Mesh(lg, this.M.mat), vlees = new T.Mesh(kernGeo(), KERNM); o.position.copy(c); vlees.scale.set(0.028, 0.028, 0.009).multiplyScalar(MAAT*(1 + toeval()*0.4)); vlees.quaternion.setFromUnitVectors(V(0, 0, 1), a1.copy(as).normalize()); vlees.position.copy(as).multiplyScalar(-0.12); o.add(vlees); o.userData = {as:as.clone().normalize(), weg:as.normalize(), klein:true}; ruimte.add(o); this.brok.push(o); uit.push(o); }
    return {uit, mid}; }
  frame(top, on, re, li){ const u = top.clone().sub(on).normalize(), r = re.clone().sub(li); r.addScaledVector(u, -r.dot(u)).normalize(); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(r, u, r.clone().cross(u))); }
  duw(n, v){ const R = this.rag; if (!R) return; if (R.zonder.has(ix(n))) n = /arm|hand/.test(n) ? 'spine_03' : 'pelvis'; R.rest = 0; R.slaap = false; const P = R.P[ix(n)]; const laag = R.P[0].p.y < 0.4*R.k; if (P) P.v.addScaledVector(v, R.k*(laag ? 0.4 : 1)); }
  losTik(s){ if (this.los){ const W = this.W, l = this.los; l.v.y -= 7.4*s; W.position.addScaledVector(l.v, s); W.quaternion.premultiply(q1.setFromAxisAngle(l.as, l.w*s)); if (W.position.y < 0.03){ W.position.y = 0.03; W.rotation.set(0, W.rotation.y, Math.PI/2); this.los = null; } } }
  ragTik(s){ this.losTik(s); const R = this.rag; if (!R) return;
    if (R.slaap || s <= 0) return; const st = Math.min(s, 0.05), ns = Math.ceil(st*60), h = st/ns, max = 7*R.k;
    for (let q0 = 0; q0 < ns; q0++){ let bew = 0; for (const q of R.P){ q.v.y -= 9.8*0.8*R.k*h; q.o.copy(q.p); q.p.addScaledVector(q.v, h); }
      for (let it = 0; it < 10; it++){ for (const [i, j, l] of R.C){ const a = R.P[i].p, b = R.P[j].p; a1.copy(b).sub(a); const d = a1.length() || 1e-6, f = (d - l)/d*0.5; a.addScaledVector(a1, f); b.addScaledVector(a1, -f); }
        for (const [i, j, l] of R.N){ const a = R.P[i].p, b = R.P[j].p; a1.copy(b).sub(a); const d = a1.length() || 1e-6; if (d >= l) continue; const f = (d - l)/d*0.5; a.addScaledVector(a1, f); b.addScaledVector(a1, -f); }
        for (const q of R.P) if (q.p.y < q.r) q.p.y = q.r; }
      const dm = Math.exp(-0.9*h), wr = Math.exp(-14*h); for (const [i, q] of R.P.entries()){ if (R.zonder.has(i)) continue; q.v.copy(q.p).sub(q.o).multiplyScalar(dm/h); const l = q.v.length(); if (l > max) q.v.multiplyScalar(max/l); if (q.p.y <= q.r + 1e-4){ q.v.x *= wr; q.v.z *= wr; } bew += q.v.lengthSq(); }
      if (bew < 0.02){ R.rest += h; if (R.rest > 0.5) R.slaap = true; } else R.rest = 0; }
    this.ragBot(); }
  ragBot(){ const R = this.rag, rm = this.rt.matrixWorld, inv = rm.clone().invert(), rq = this.rt.getWorldQuaternion(Q()), rqi = rq.clone().invert(); this.g.updateMatrixWorld(true);
    const zet = (b, q) => { const p = b.parent.getWorldQuaternion(Q()); b.quaternion.copy(p.invert().multiply(rq).multiply(q)); b.updateMatrixWorld(true); }, [fp, fb] = R.F(), pel = this.b.pelvis;
    pel.position.copy(pel.parent.worldToLocal(R.P[0].p.clone().applyMatrix4(rm))); zet(pel, fp.multiply(R.pel)); zet(this.b.spine_03, fb.multiply(R.bor));
    for (const n in KIND){ if (R.zonder.has(ix(KIND[n]))) continue; const b = this.b[n], r = R.rust[n]; a1.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv); a2.copy(R.P[ix(KIND[n])].p).sub(a1).normalize(); zet(b, Q().setFromUnitVectors(r.d, a2).multiply(r.q)); } }
  botPlek(n, ruimte, uit){ return uit.setFromMatrixPosition(this.b[n].matrixWorld).applyMatrix4(m1.copy(ruimte.matrixWorld).invert()); }
  weg(){ this.g.removeFromParent(); this.W.removeFromParent(); this.brok.forEach(o => { o.removeFromParent(); o.geometry.dispose(); }); this.mix.stopAllAction(); this.mesh.skeleton.dispose(); }
}
