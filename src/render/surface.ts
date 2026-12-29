import * as THREE from 'three';
import { NL, tex } from './arte';

/** Uniformi condivise: tempo, vento, finestra di visuale, nebbia a strati, umidità, muschio, onde. */
export const U = {
  time: { value: 0 }, focus: { value: new THREE.Vector3() }, eye: { value: new THREE.Vector3() }, cut: { value: 1 }, wind: { value: 0.4 },
  fogH: { value: new THREE.Vector4(0, 0, 0, 0) }, fogSun: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, wet: { value: 0 }, moss: { value: 0 }, rim: { value: new THREE.Color('#ffffff') }, rip: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -9, 0)) },
  tC: { value: null as THREE.DataArrayTexture | null }, tN: { value: null as THREE.DataArrayTexture | null }, tM: { value: null as THREE.DataArrayTexture | null }, tA: { value: null as THREE.DataArrayTexture | null }, tB: { value: null as THREE.DataArrayTexture | null }, tF: { value: null as THREE.DataArrayTexture | null }, tG: { value: null as THREE.DataArrayTexture | null }, tH: { value: null as THREE.DataArrayTexture | null }, tK: { value: null as THREE.DataArrayTexture | null },
};
export const bindArt = () => { U.tC.value = tex.colore; U.tN.value = tex.normale; U.tM.value = tex.maschera; U.tA.value = tex.pgColore; U.tB.value = tex.pgNormale; U.tF.value = tex.ntColore; U.tG.value = tex.ntRilievo; U.tH.value = tex.edColore; U.tK.value = tex.edRilievo; };
/** Ripetizioni al metro e forza del rilievo, per strato. */
const SCALE = [.42, .3, .62, .8, 3.6, 2.6, .36, .5, .3, .62, .4, .5, 4, .6, .9, .34, .4, .3], BUMP = [1, 1.25, 1, .7, .38, .5, 1, 1, 1.1, .55, 1.25, 1, .18, 1.4, .5, 1.1, 1.35, 1.1];
const arr = (a: number[]) => `float[${NL}](${a.map(x => x.toFixed(3)).join(',')})`;
export const NOISE = `float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
#ifdef LEGGERO
float fb(vec2 p){ return vn(p)*.65+vn(p*2.7+7.)*.35; }
#else
float fb(vec2 p){ return vn(p)*.55+vn(p*2.13+7.)*.3+vn(p*4.7+3.)*.15; }
#endif
`;
const FOG = `
  float fd = length(vW - uEye), ff = smoothstep(fogNear, fogFar, fd);
  if (uFogH.y > 0.) { float nz = vn(vW.xz*.16 + vec2(uTime*.045, uTime*.027)) ;
#ifndef LEGGERO
 nz = fb(vW.xz*.11 + vec2(uTime*.045, uTime*.027));
#endif
  float lay = exp(-max(0., vW.y - uFogH.x - nz*uFogH.z) * 1.5); ff = 1. - (1. - ff) * (1. - clamp(lay * uFogH.y * (.35 + nz) * smoothstep(3.5, 13., length(vW.xz - uFocus.xz)) * smoothstep(3., 12., fd), 0., .8)); }
  vec3 fv = normalize(vW - uEye); vec3 fc = mix(fogColor, uFogSun, pow(max(0., dot(fv, uSunDir)), 5.) * .6);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fc, ff);`;
const CUT = `if (uCut > 0.5) { vec3 ax = uFocus - uEye; float L = length(ax); ax /= L; float k = dot(vW - uEye, ax);
  if (k < L - 0.9 && vW.y > uFocus.y + 0.35) { float d = length(vW - uEye - ax * k), a = smoothstep(1.7, 3.0, d + (k / L - 0.75) * 0.8); ivec2 q = ivec2(gl_FragCoord.xy) & 3; float b = float((q.x * 5 + q.y * 7 + (q.x ^ q.y) * 3) & 15) / 16.0; if (a <= b) discard; } }`;
/** Lettura di un materiale: colore, normale tangente e maschera sui piani dominanti, con variazione a grande scala. */
const READ = `
const float SCA[${NL}] = ${arr(SCALE)}; const float BMP[${NL}] = ${arr(BUMP)};
struct Sup { vec3 c; float r; float ao; float h; float m; vec3 n; };
vec3 turn(vec3 N, vec3 dpx, vec3 dpy, vec2 dx, vec2 dy, vec2 t) { vec3 a = cross(dpy, N), b = cross(N, dpx); vec3 T = a * dx.x + b * dy.x, B = a * dx.y + b * dy.y; float s = max(dot(T, T), dot(B, B)); if (s == 0.) return N; s = inversesqrt(s); return normalize(N * sqrt(max(.05, 1. - dot(t, t))) + (T * t.x + B * t.y) * s); }
void one(inout Sup o, float w, vec2 u, float l, vec3 N, vec3 dpx, vec3 dpy, vec2 dx, vec2 dy) {
  int i = int(l); vec3 q = vec3(u * SCA[i], l); vec2 gx = dx * SCA[i], gy = dy * SCA[i];
  vec3 c = textureGrad(tC, q, gx, gy).rgb * 2.; vec3 m = textureGrad(tM, q, gx, gy).rgb; vec3 k = textureGrad(tN, q, gx, gy).rgb;
#ifndef LEGGERO
  float big = textureLod(tM, vec3(q.xy * .19 + .37, l), 3.).g; c *= .74 + .52 * big;
#endif
  o.c += w * c; o.r += w * k.z; o.ao += w * m.r; o.h += w * m.g; o.m += w * m.b; o.n += w * turn(N, dpx, dpy, dx, dy, (k.xy * 2. - 1.) * BMP[i]);
}
Sup leggi(vec3 P, float l, vec3 N) {
  vec3 px = dFdx(P), py = dFdy(P), dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), f = abs(cross(px, py)); f = pow(f / max(1e-9, max(f.x, max(f.y, f.z))), vec3(PIANI)); f *= step(vec3(.2), f); f /= f.x + f.y + f.z;
  Sup o = Sup(vec3(0.), 0., 0., 0., 0., vec3(0.));
  if (f.x > 0.) one(o, f.x, P.zy, l, N, dpx, dpy, px.zy, py.zy);
  if (f.y > 0.) one(o, f.y, P.xz, l, N, dpx, dpy, px.xz, py.xz);
  if (f.z > 0.) one(o, f.z, P.xy, l, N, dpx, dpy, px.xy, py.xy);
  o.n = normalize(o.n); return o;
}`;
/** Pezzi dipinti: strato 40+n (48+n se di metallo), coordinate UV al posto della proiezione. */
const PAINT = `
Sup dipinto(vec2 u, float l, vec3 N) {
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); vec2 dx = dFdx(u), dy = dFdy(u); float me = step(47.5, l); vec3 q = vec3(u, l - 40. - me * 8.); vec3 c = textureGrad(tA, q, dx, dy).rgb * 2., k = textureGrad(tB, q, dx, dy).rgb;
  return Sup(c, k.z, 1., .5, me, turn(N, dpx, dpy, dx, dy, (k.xy * 2. - 1.) * .9));
}`;
/** Vegetazione dipinta: strato 64+n; 0–1 cortecce con rilievo, 2–6 ritagli, 7 funghi, 8 edera. Il ritaglio si allarga con la distanza, così le chiome non si diradano. */
const TAGLIO = `if (l > 65.5 && l < 70.5 || l > 71.5) { vec2 tx = u * 512.; float lod = .5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx))) + 1e-6); if (texture(tG, vec3(u, l - 64.)).b * (1. + max(0., lod) * .28) < .5) discard; }`;
const LEAF = `
Sup foglia(vec2 u, float l, vec3 N) {
  ${TAGLIO}
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition), q = vec3(u, l - 64.); vec3 c = texture(tF, q).rgb * 2., k = texture(tG, q).rgb; return Sup(c, l > 65.5 ? .78 : .9, 1., .5, 0., l > 65.5 ? N : turn(N, dpx, dpy, dFdx(u), dFdy(u), (k.xy * 2. - 1.) * 1.1));
}`;
/** Case e arredi dipinti: strato 80+n, colori pieni; 86 e 88 sono metalli. */
const MURO = `
Sup muro(vec2 u, float l, vec3 N) {
  vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); vec2 dx = dFdx(u), dy = dFdy(u); vec3 q = vec3(u, l - 80.), c = textureGrad(tH, q, dx, dy).rgb, k = textureGrad(tK, q, dx, dy).rgb; float g = dot(c, vec3(.33));
  return Sup(c, k.z, 1., clamp(g * 1.6, 0., 1.), l == 86. || l == 88. ? .82 : 0., turn(N, dpx, dpy, dx, dy, (k.xy * 2. - 1.) * 1.1));
}`;
export interface Opt { cut?: boolean; sway?: boolean; skin?: boolean; ground?: boolean; leaf?: boolean; grass?: boolean; /** posizione, rotazione, tinta e scala per istanza */ inst?: boolean; extra?: Record<string, THREE.IUniform>; emissive?: number }
export const level = { piani: 9 };
const shared = () => ({ uTime: U.time, uFocus: U.focus, uEye: U.eye, uCut: U.cut, uWind: U.wind, uFogH: U.fogH, uFogSun: U.fogSun, uSunDir: U.sunDir, uWet: U.wet, uMoss: U.moss, uRim: U.rim, tC: U.tC, tN: U.tN, tM: U.tM });
export function surface(o: Opt, p: THREE.MeshStandardMaterialParameters = {}) {
  const casa = !o.skin && !o.leaf && !o.ground && !o.grass && !o.inst;
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 1, ...p }); if (!o.ground) m.vertexColors = true;
  m.onBeforeCompile = sh => {
    if (o.skin) Object.assign(sh.uniforms, { tA: U.tA, tB: U.tB }); if (o.leaf) Object.assign(sh.uniforms, { tF: U.tF, tG: U.tG }); if (casa) Object.assign(sh.uniforms, { tH: U.tH, tK: U.tK }); Object.assign(sh.uniforms, shared(), o.extra);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform float uTime, uWind; attribute vec3 aP; varying vec3 vP;
      ${o.ground ? 'attribute vec4 aW1; attribute vec4 aW2; attribute vec4 aV; varying vec4 vA, vB, vC;' : 'attribute vec4 aS; flat varying float vL; varying float vE;'} ${o.skin ? 'varying vec2 vF; uniform vec2 uFace;' : ''} ${o.inst ? 'attribute vec4 iT; attribute vec4 iC;' : ''}`)
      .replace('#include <color_vertex>', o.ground ? '' : `vColor.rgb = color.rgb * color.rgb * 1.4; ${o.inst ? 'vColor.rgb *= iC.rgb;' : ''} vL = floor(aS.x + .5); vE = aS.z / 255.;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>${o.inst ? '\nfloat ca = cos(iT.w), sa = sin(iT.w); objectNormal = normalize(vec3(objectNormal.x * ca + objectNormal.z * sa, objectNormal.y, objectNormal.z * ca - objectNormal.x * sa));' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvP = aP; ${o.skin ? 'vF = vec2(aS.y / 255., aS.w / 255.); transformed.y -= uFace.y * vF.y * .0085; transformed.z -= uFace.y * vF.y * .002;' : ''} ${o.ground ? 'vA = aW1; vB = aW2; vC = aV;' : ''}${o.inst ? 'vP += iT.xyz * step(aS.x, 63.5); transformed = vec3(transformed.x * ca + transformed.z * sa, transformed.y, transformed.z * ca - transformed.x * sa) * iC.w + iT.xyz;' : ''}
      ${o.sway ? `{ vec4 q0 = modelMatrix * vec4(transformed, 1.); float am = aS.y / 255. * uWind; float g0 = sin(uTime * 1.25 + q0.x * .42 + q0.z * .31) * .6 + sin(uTime * 2.7 + q0.x * 1.3 - q0.z * .8) * .28, fl = sin(uTime * 6.3 + q0.x * 5.1 + q0.y * 4.7 + q0.z * 3.9) * .22; transformed.x += (g0 + fl) * am * ${o.grass ? '.12' : '.17'}; transformed.z += (g0 * .6 - fl) * am * ${o.grass ? '.1' : '.12'}; transformed.y -= abs(g0) * am * .03; }` : ''}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = `#define PIANI ${level.piani.toFixed(1)}\n${level.piani >= 40 ? "#define LEGGERO\n" : ""}` + sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW, vP; uniform vec3 uFocus, uEye, uFogSun, uSunDir, uRim; uniform vec4 uFogH; uniform float uCut, uTime, uWet, uMoss; precision highp sampler2DArray; uniform sampler2DArray tC, tN, tM${o.skin ? ', tA, tB' : ''}${o.leaf ? ', tF, tG' : ''}${casa ? ', tH, tK' : ''};
      ${o.ground ? 'varying vec4 vA, vB, vC; uniform vec3 uTin[8]; uniform float uLay[8];' : 'flat varying float vL; varying float vE;'} ${o.skin ? 'uniform float uDis, uHit; uniform vec3 uGlow, uLid; uniform vec2 uFace; varying vec2 vF;' : ''}\n${NOISE}`)
      .replace('#include <normal_pars_fragment>', `#include <normal_pars_fragment>\n${READ}\n${o.skin ? PAINT : ''}${o.leaf ? LEAF : ''}${casa ? MURO : ''}\nSup S; float emi;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${o.cut ? CUT : ''}`)
      .replace('#include <map_fragment>', o.ground ? `vec3 N0 = normalize(vNormal + 1e-5); S = Sup(vec3(0.), 0., 0., 0., 0., vec3(0.)); emi = 0.;
        { float w[8] = float[8](vA.x, vA.y, vA.z, vA.w, vB.x, vB.y, vB.z, vB.w); Sup q[4]; float k[4]; vec3 tn[4]; int n = 0; float top = 0., so = .04;
#ifdef LEGGERO
          float m1 = 0., m2 = 0.; for (int i = 0; i < 8; i++) { if (w[i] > m1) { m2 = m1; m1 = w[i]; } else m2 = max(m2, w[i]); } so = max(.12, m2 * .999);
#endif
          float bn = fb(vW.xz * 1.7) - .5;
          for (int i = 0; i < 8; i++) if (w[i] > so && n < 4) { q[n] = leggi(vP, uLay[i], N0); k[n] = w[i] + (q[n].h - .5) * .55 + bn * .35; tn[n] = uTin[i]; top = max(top, k[n]); n++; }
          float tot = 0.; for (int i = 0; i < n; i++) { float a = max(0., k[i] - top + .2); tot += a; S.c += q[i].c * tn[i] * a; S.r += q[i].r * a; S.ao += q[i].ao * a; S.h += q[i].h * a; S.m += q[i].m * a * .15; S.n += q[i].n * a; } S.c /= tot; S.r /= tot; S.ao /= tot; S.h /= tot; S.m /= tot; S.n = normalize(S.n); }
        S.c *= vC.x * (.8 + .4 * fb(vW.xz * .23 + 11.)); S.ao *= vC.y; diffuseColor.rgb = S.c;`
        : `emi = vE; ${o.skin ? 'if (vL > 39.5) S = dipinto(vP.xy, vL, normalize(vNormal + 1e-5)); else ' : ''}${o.leaf ? 'if (vL > 63.5) S = foglia(vP.xy, vL, normalize(vNormal + 1e-5)); else ' : ''}${casa ? 'if (vL > 79.5) S = muro(vP.xy, vL, normalize(vNormal + 1e-5)); else ' : ''}if (vL > 30.) { S = Sup(vec3(1.), .6, 1., .5, 0., normalize(vNormal + 1e-5)); emi = 1.; } else { ${o.leaf ? 'S = Sup(vec3(1.), .82, 1., .5, 0., normalize(vNormal + 1e-5)); S.c *= .85 + .3 * vn(vP.xz * 9. + vP.y * 7.);' : `S = leggi(vP, ${o.skin ? 'vL == 19. ? 3. : vL' : 'vL'}, normalize(vNormal + 1e-5));${o.skin ? ' if (vL == 19.) { S.c = mix(vec3(dot(S.c, vec3(.33))), vec3(.92), .82); S.m = max(S.m, .92); S.r = mix(S.r, .34, .6); S.ao = mix(S.ao, 1., .75); S.n = normalize(mix(S.n, normalize(vNormal + 1e-5), .7)); }' : ''}`} } diffuseColor.rgb *= S.c;`)
      .replace('#include <color_fragment>', o.ground ? '' : '#include <color_fragment>')
      .replace('#include <roughnessmap_fragment>', `${o.skin ? 'if (vF.x > 0. && uFace.x > .02) { float lid = smoothstep(-.04, .04, vF.x - (1.02 - uFace.x * 1.1)); diffuseColor.rgb = mix(diffuseColor.rgb, uLid, lid); S.r = mix(S.r, .7, lid); }' : ''} vec3 wN = inverseTransformDirection(S.n, viewMatrix); float roughnessFactor = roughness * S.r;
        ${o.skin || o.leaf ? '' : `float mo = uMoss * smoothstep(.35, .8, wN.y + (S.h - .5) * .5${casa ? ' + (vL == 84. ? .3 : 0.)' : ''}) * smoothstep(.45, .72, fb(vW.xz * .8 + vW.y * .3)); ${o.ground ? 'mo *= .6;' : `mo *= step(vL, 1.5) + step(15.5, vL) * step(vL, 16.5)${casa ? ' + (vL == 82. || vL == 83. || vL == 85. ? .8 : vL == 84. ? 1. : 0.)' : ''};`} diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.105,.14,.055) * (.6 + S.h), mo);`}
        float po = uWet * smoothstep(.2, .9, wN.y) * ${o.ground ? 'smoothstep(.62, .3, S.h + fb(vW.xz * .7) * .5 - .12)' : '.45'}; diffuseColor.rgb *= 1. - .38 * uWet - .2 * po; roughnessFactor = mix(roughnessFactor * (1. - .3 * uWet), .07, po);`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = metalness * (${o.ground ? '0.' : o.skin ? '(vL == 3. || vL == 19. || vL > 39.5) ? S.m : 0.' : casa ? 'vL == 3. || vL > 79.5 ? S.m : 0.' : 'vL == 3. ? S.m : 0.'});`)
      .replace('#include <normal_fragment_maps>', `normal = S.n${o.leaf || o.grass ? '' : ' * faceDirection'}; ${o.ground ? 'normal = normalize(mix(normal, N0, po * .92));' : ''}`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * emi * ${(o.emissive ?? 2.4).toFixed(2)}; if (emi > .9) diffuseColor.rgb *= .2;
        ${o.leaf || o.grass ? 'totalEmissiveRadiance += diffuseColor.rgb * uFogSun * pow(max(0., dot(normalize(vW - uEye), uSunDir)), 2.) * (vL > 63.5 && vL < 65.5 ? .0 : .5);' : ''}
        ${o.skin ? `float fr = pow(1. - max(0., dot(normal, normalize(vViewPosition))), 3.); totalEmissiveRadiance += diffuseColor.rgb * uRim * .1 + uRim * fr * .5 * smoothstep(-.3, .6, wN.y) + uGlow * (uHit * (.1 + fr * .9)); 
          if (uDis > 0.) { vec3 vD = vL > 39.5 ? vW : vP; float dn = fb(vD.xy * 4. + vD.z * 3.) * .75 + vn(vD.xy * 19.) * .25, e = dn - uDis * 1.15 + .06; if (e < 0.) discard; totalEmissiveRadiance += uGlow * smoothstep(.09, 0., e) * 5.; }` : ''}`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= S.ao; reflectedLight.directDiffuse *= mix(1., S.ao, .45); reflectedLight.indirectSpecular *= S.ao * S.ao;`)
      .replace('#include <fog_fragment>', `#ifdef USE_FOG\n${FOG}\n#endif`);
  };
  m.customProgramCacheKey = () => JSON.stringify([o.cut, o.sway, o.skin, o.ground, o.leaf, o.grass, o.inst, o.emissive, level.piani]); return m;
}
/** Acqua: onde in più direzioni, profondità, riflessi dell’ambiente, cerchi e riva. */
export function water(deep: string, shallow: string, o: { flow?: number; opacity?: number; still?: boolean } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.13, metalness: 0.0, transparent: true, envMapIntensity: 1.25 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, shared(), { uDeep: { value: new THREE.Color(deep) }, uShal: { value: new THREE.Color(shallow) }, uFlow: { value: o.flow ?? 1 }, uOp: { value: o.opacity ?? 0.93 }, uRip: U.rip });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aD; varying float vD; varying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz; vD = aD;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying float vD; uniform vec3 uEye, uFocus, uFogSun, uSunDir, uDeep, uShal; uniform vec4 uFogH, uRip[6]; uniform float uTime, uFlow, uOp, uWind; ${NOISE}
      float wave(vec2 p){ float t = uTime * uFlow; return fb(p * .55 + vec2(t * .13, t * .07)) * .5 + fb(p * 1.3 + vec2(-t * .11, t * .16)) * .3 ${o.still ? '' : '+ vn(p * 4.1 + vec2(t * .35, -t * .3)) * .1'}; }`)
      .replace('#include <map_fragment>', `float e = .06, h0 = wave(vW.xz); vec2 g = vec2(wave(vW.xz + vec2(e, 0.)) - h0, wave(vW.xz + vec2(0., e)) - h0) / e; float ring = 0.;
        for (int i = 0; i < 6; i++) { float a = uTime - uRip[i].z; if (a > 0. && a < 3.) { vec2 d = vW.xz - uRip[i].xy; float r = length(d), q = (r - a * .75) * 13.; float s = exp(-q * q * .12) * (1. - a / 3.) * uRip[i].w; g += d / max(r, .01) * cos(q) * s * 1.1; ring += s * .16; } }
        float dep = smoothstep(.02, .85, vD), shore = smoothstep(.16, .0, vD + (h0 - .5) * .16) * step(-.5, vD); vec3 vv = normalize(uEye - vW); float fre = .02 + .98 * pow(1. - max(0., vv.y), 5.);
        diffuseColor.rgb = mix(uShal, uDeep, dep) * (.82 + .4 * h0) + shore * .16 + ring; diffuseColor.a = clamp(mix(.35, uOp, dep) + shore * .3 + fre * .5, 0., 1.);`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x * .36, 1., -g.y * .36)), 0.)).xyz);')
      .replace('#include <aomap_fragment>', `reflectedLight.directSpecular *= ${o.still ? '.18' : '.3'};${o.still ? ' reflectedLight.indirectSpecular *= .35;' : ''}`).replace('#include <fog_fragment>', `#ifdef USE_FOG\n${FOG}\n#endif`);
  };
  m.customProgramCacheKey = () => 'acqua' + !!o.still; return m;
}
export const MAT = {
  matte: surface({}), glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.9, 1.9, 1.9) }), world: surface({ cut: true }), leaf: surface({ cut: true, sway: true, leaf: true }, { side: THREE.DoubleSide }), wood: surface({ cut: true, sway: true }), grass: surface({ sway: true, leaf: true, grass: true, inst: true }, { side: THREE.DoubleSide }), iLeaf: surface({ cut: true, sway: true, leaf: true, inst: true }, { side: THREE.DoubleSide }), iRock: surface({ cut: true, inst: true }), fire: null as unknown as THREE.ShaderMaterial,
};
/** Fiamma: lingua orientata alla camera, modellata dal rumore; il nucleo supera 1 e accende il bagliore. */
MAT.fire = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.time }, vertexShader: `attribute vec4 aF; attribute vec3 tintF; varying vec2 u; varying float s; varying vec3 k; void main(){ u = position.xy; s = fract(aF.x * 3.7 + aF.z * 5.3) * 40.; k = tintF; vec4 c = modelViewMatrix * vec4(aF.xyz, 1.); vec3 upv = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); c.xyz += (vec3(1., 0., 0.) * position.x * .62 + upv * (position.y * .9 + .55)) * aF.w; c.z += .06; gl_Position = projectionMatrix * c; }`,
  fragmentShader: `varying vec2 u; varying float s; varying vec3 k; uniform float uTime; ${NOISE} void main(){ float y = u.y * .5 + .5, t = uTime * 1.9 + s; vec2 p = vec2(u.x + (fb(vec2(u.y * 1.5 - t, s)) - .5) * y * 1.3, y); float w = mix(.62, .02, pow(y, .8)) * smoothstep(0., .16, y); float n = fb(vec2(p.x * 2.6 + s, y * 2.4 - t * 1.25)); float f = smoothstep(1., .1, abs(p.x) / max(.01, w) + y * .9 - n * .85); float core = smoothstep(.55, 1., f + .25 * (1. - y)); vec3 c = mix(k * vec3(1., .42, .12), k * vec3(1., .82, .45), core) * (f * 1.5 + core * 2.2); gl_FragColor = vec4(c, f); #include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`.replace('f); #include', 'f);\n#include'),
});
export const setPlanes = (n: number) => { if (level.piani === n) return; level.piani = n; for (const m of Object.values(MAT)) m.needsUpdate = true; };
/** Ombra delle chiome: stesso spostamento del colore per le istanze, stesso ritaglio delle foglie. */
const depth = (inst: boolean, punto = false) => { const m = punto ? new THREE.MeshDistanceMaterial({ side: THREE.DoubleSide }) : new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = sh => {
  sh.uniforms.tG = U.tG; sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aP; attribute vec4 aS; varying vec2 vU; flat varying float vS;${inst ? ' attribute vec4 iT; attribute vec4 iC;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvU = aP.xy; vS = floor(aS.x + .5);${inst ? ' float ca = cos(iT.w), sa = sin(iT.w); transformed = vec3(transformed.x * ca + transformed.z * sa, transformed.y, transformed.z * ca - transformed.x * sa) * iC.w + iT.xyz;' : ''}`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray tG; varying vec2 vU; flat varying float vS;').replace('#include <map_fragment>', `{ vec2 u = vU; float l = vS; ${TAGLIO} }`); }; m.customProgramCacheKey = () => 'ombra' + inst + punto; return m; };
export const instDepth = depth(true), leafDepth = depth(false), instDist = depth(true, true), leafDist = depth(false, true);
