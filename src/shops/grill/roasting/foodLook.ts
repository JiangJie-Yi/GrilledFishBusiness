// How the grill's food is drawn (items 1824 and 1831, the owner's 「3D 食材都顯得太過簡陋…細節的部分都要做到」「光影材質要更細緻」「看起來就很好吃」):
// one shader for all of it, on the shop's toon light. What each food is made of is painted by blender/food.py: its colour, its relief (the
// normal map, baked off its skin as it's shaped there) and a third picture (the glTF's metal-and-rough one, which Dish hands on as the emissive
// map's: a slot the toon material has and the food doesn't use) that says three things at each spot:
//   red    where tare or oil gathers
//   green  how rough it is: wet flesh and glaze low, a mushroom's cap or scorched skin high
//   blue   how soon it browns: what's proud and dry first, 0 never (a fish's eye)
// The fire's work is worked out here from those and from how done it is: raw, its own raw colour and wet; set; gold, brown, then black on
// what stands out, creeping into the rest as it's left on. A cook takes it off anywhere from 1 to 2.2 of its time (data/menu's ROAST_STAGES:
// done all that while): so it only goes on toasting a little through that, and chars after it (foodDone). Its patterns are read off where each
// point of it was made (aRest: a laid-out chunk's, a swelling rice cake's), in space, not off its picture: no seam where two pieces of the
// picture meet, one grain size on everything. The same sums, line for line, are in blender/foodlook.py (its `shade`), which draws a food as
// it's modelled without the game: change both. (A potato's foil goes through here too, so that it needs no program of its own.)
//
// Before this (the charring of pieceLook, to item 1556) all of it was laid over the picture by its UVs: patches as big as each picture
// happened to be stretched, one gloss for everything, and 22 of the 39 with no relief at all.
import * as THREE from 'three'
import { isDummyMap } from '@/scene/render/materialNormalize'

type Uniform = { value: number }
/** per-piece look: how charred it is, and how much of each seasoning is on it (all 0 → 1) */
export type Looks = { uChar: Uniform; uSear?: Uniform; uSalt: Uniform; uSoy: Uniform; uMilk: Uniform; uPeanut: Uniform
  /** miso glaze; green dabs (wasabi, yuzu kosho); red flakes (shichimi); a glisten of lemon juice */
  uMiso: Uniform; uGreen: Uniform; uRed: Uniform; uLemon: Uniform
  /** (item 473) how done each of its two sides is, of its roasting time (1 done): A the side that faced the fire first, B the other; its
   * fat's shine; and which way its A side looks, in its own frame */
  uCookA: Uniform; uCookB: Uniform; uOil: Uniform; uSide: { value: THREE.Vector3 } }

/** a fish's eyes neither brown, char nor take the seasoning: they stay a clear white with a dark pupil */
// (set, not raw (they'd pale as raw flesh does), and no further)
export const EYE_LOOKS: Looks = { uChar: { value: 0 }, uSear: { value: 0 }, uSalt: { value: 0 }, uSoy: { value: 0 }, uMilk: { value: 0 },
  uPeanut: { value: 0 }, uMiso: { value: 0 }, uGreen: { value: 0 }, uRed: { value: 0 }, uLemon: { value: 0 },
  uCookA: { value: 0.3 }, uCookB: { value: 0.3 }, uOil: { value: 0 }, uSide: { value: new THREE.Vector3(1, 0, 0) } }

/** what each food is inside, cooked: what a bite shows (its picture is only its outside) */
export const FLESH: Record<string, string> = {
  Saury: '#e9dcc6', Mackerel: '#e6d6c0', Aji: '#efe4d2', Iwashi: '#d9c8b2', ExtraFish: '#f3ead9', Shishamo: '#f0e2c8', Nodoguro: '#f6efe2',
  Hokke: '#f3e9d6', Salmon: '#f39a68', Buri: '#ead2bb', Gindara: '#f8f1e4', Squid: '#fbf6ec', ShrimpSkewer: '#fbdccb', Scallop: '#fbf1dc',
  Yakitori: '#f4e2c9', PorkBelly: '#e4b08c', Sausage: '#e9a583', BloodCake: '#4a2a26', Onigiri: '#fdfaf0', NetMochi: '#fffdf6',
  GrilledShiitake: '#f3e6cd', KingOyster: '#f8efdd', GrilledCorn: '#f7dc86', Eggplant: '#e4dcae', Negi: '#eef0cf', Onion: '#f6eed6',
  IseEbi: '#fdeee2', Kinki: '#fbf3e6', OdoriAyu: '#f3ead9', ToroIwashi: '#dcc9b0', EbiMaki: '#fbdccb',
  Carrot: '#f29a4c', Gobo: '#e8d9ba', Daikon: '#f8f5ea', Tomato: '#ee6a4a', Cucumber: '#dce9b0', Okra: '#d5e2a0', Shishito: '#cfe093',
  Piman: '#c3dc8c', Paprika: '#f4a55c', Asparagus: '#dbe7a8', Potato: '#f6dd96', SweetPotato: '#f5cd6a',
  Threadfin: '#f7f0e2', Tachiuo: '#f8f3e8', Karasumi: '#f0a13c', Sakuradai: '#f8efe4', Amadai: '#f8f1e3', TunaKama: '#dcb091', Unagi: '#f4e6cd', Kue: '#f8f3e8',
}
const PLAIN_FLESH = '#f1e2c8'
/** (item 1947) and how it's put together there: 0 smooth (a sausage, a potato); 1 muscle, strands of it side by side (chicken, a mushroom's stem); 2 a fish's, flake
 * over flake; 3 grain by grain (rice, corn); 4 in layers (an onion's, pork belly's lean and fat); 5 wet, with seeds in it */
const INSIDE: Record<string, number> = {
  Yakitori: 1, ShrimpSkewer: 1, Scallop: 1, GrilledShiitake: 1, KingOyster: 1, Asparagus: 1, Gobo: 1, Squid: 1,
  Saury: 2, Mackerel: 2, Aji: 2, Iwashi: 2, ExtraFish: 2, Shishamo: 2, Nodoguro: 2, Hokke: 2, Salmon: 2, Buri: 2, Gindara: 2,
  Kinki: 2, OdoriAyu: 2, ToroIwashi: 2, IseEbi: 1, EbiMaki: 1,
  Threadfin: 2, Tachiuo: 2, Karasumi: 3, Sakuradai: 2, Amadai: 2, TunaKama: 2, Unagi: 2, Kue: 2,
  Onigiri: 3, GrilledCorn: 3, Negi: 4, Onion: 4, PorkBelly: 4, Tomato: 5, Cucumber: 5, Okra: 5, Shishito: 5, Piman: 5, Paprika: 5, Eggplant: 5,
}

const VERTEX_HEAD = /* glsl */ `attribute vec3 aRaw;
varying vec3 vCharN;
varying vec3 vRaw;
varying vec3 vBiteEye;
`
const HEAD = /* glsl */ `
uniform float uChar;
uniform float uSalt;
uniform float uSoy;
uniform float uMilk;
uniform float uPeanut;
uniform float uMiso;
uniform float uGreen;
uniform float uRed;
uniform float uLemon;
uniform float uKind;
uniform float uCookA;
uniform float uCookB;
uniform float uOil;
uniform vec3 uSide;
uniform vec3 uFlesh;
uniform float uInside;
uniform mat3 normalMatrix;
varying vec3 vCharN;
varying vec3 vRaw;
varying vec3 vBiteEye;
// (what the light's sums need of it: how tight its glints are, how strong, how rough and how wet it is)
float fTight = 3.0, fGloss = 0.0, fRough = 0.9, fWet = 0.0;
// (bitten: whether this is the bitten face, where on it, which way it looks, and how much is left behind it there)
bool fCut = false;
vec3 fCutN = vec3(0.0), fAt = vec3(0.0);
float fBehind = 0.0;
float foodHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float foodNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(foodHash(i), foodHash(i + vec3(1, 0, 0)), f.x), mix(foodHash(i + vec3(0, 1, 0)), foodHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(foodHash(i + vec3(0, 0, 1)), foodHash(i + vec3(1, 0, 1)), f.x), mix(foodHash(i + vec3(0, 1, 1)), foodHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// how far on the fire's got with it, by how done it is: done, it browns on slowly till it's burnt, then fast
float foodDone(float c) {
  return c < 1.0 ? c : c < 2.2 ? 1.0 + (c - 1.0) * 0.16 : 1.192 + (c - 2.2) * 1.5;
}
// what's sprinkled on it: in a share of the cells (n a unit), one round grain somewhere in each
float foodGrain(vec3 p, float n, float share, float r) {
  vec3 q = p * n, c = floor(q);
  if (foodHash(c + 3.7) > share) return 0.0;
  vec3 at = vec3(foodHash(c + 11.1), foodHash(c + 23.3), foodHash(c + 37.9)) * (1.0 - 2.0 * r) + r;
  return smoothstep(r, r * 0.65, length(fract(q) - at));
}
`
/**
 * Seen through a bite, what's drawn there is the far skin from inside: its flesh put there instead, where the eye's ray comes out of the
 * bites' balls into what's left of it (the balls it goes through one into the next: the last one's far side), looking back into the ball. So a
 * bite is a hollow in something solid, not a hole in a shell. (item 1947) And on from there to where the teeth's own marks are (biteIn), the
 * face turned as they left it: grooved by each tooth, a ridge between the upper row's and the lower's. What's broken off and up in the tips has
 * its flesh as its own (a point's raw tint below nought: roasting/morsel)
 */
const CUT = /* glsl */ `
  if (vRaw.x < -0.01) { fCut = true; fAt = vRest; fCutN = normalize(vCharN); fBehind = 1.0; }
  else if (!gl_FrontFacing && uBiteCount > 0) {
    fCut = true;
    vec3 fD = normalize(vBitePos - vBiteEye), fC = vec3(0.0);
    float fIn = 1e9, fOut = -1.0;
    int fBy = 0;
    float f0[MAX_BITES], f1[MAX_BITES];
    for (int i = 0; i < MAX_BITES; i++) {
      f0[i] = 1e9; f1[i] = -1e9;
      if (i >= uBiteCount) continue;
      vec3 fO = vBiteEye - uBites[i].xyz;
      float fB = dot(fO, fD), fQ = fB * fB - dot(fO, fO) + uBites[i].w * uBites[i].w * 0.93;
      if (fQ <= 0.0) continue;
      f0[i] = -fB - sqrt(fQ); f1[i] = -fB + sqrt(fQ);
      if (f0[i] < fIn) { fIn = f0[i]; fOut = f1[i]; fC = uBites[i].xyz; fBy = i; }
    }
    for (int k = 0; k < 3; k++) for (int i = 0; i < MAX_BITES; i++)
      if (f0[i] <= fOut && f1[i] > fOut) { fOut = f1[i]; fC = uBites[i].xyz; fBy = i; }
    float fFar = length(vBitePos - vBiteEye);
    if (fOut > 0.0) for (int k = 0; k < 4; k++) fOut += 0.8 * biteIn(fBy, vBiteEye + fD * fOut);
    fAt = vBiteEye + fD * min(max(fOut, 0.0), fFar);
    if (fOut > 0.0 && fOut < fFar) {
      float fE = uBites[fBy].w * 0.03, fG = biteIn(fBy, fAt);
      vec3 fUp = vec3(biteIn(fBy, fAt + vec3(fE, 0, 0)), biteIn(fBy, fAt + vec3(0, fE, 0)), biteIn(fBy, fAt + vec3(0, 0, fE))) - fG;
      fCutN = normalize(mix(normalize(fC - fAt), normalize(fUp + 1e-6), 0.8));
    } else fCutN = -fD;
    fBehind = fFar - max(fOut, 0.0);
  }`

const COLOUR = /* glsl */ `#include <map_fragment>
  vec3 fCol = diffuseColor.rgb;
  float fCook = foodDone(mix(uCookB, uCookA, smoothstep(-0.35, 0.35, dot(normalize(vCharN), uSide))));
  if (fCut) {
    // (item 1947) what it's like inside, by what it is (INSIDE)
    float fGrain = foodNoise(fAt * 60.0), fJuice = 0.5, fMade = uInside;
    fCol = uFlesh;
    // (a dish from the stove, all of them in one material: its flesh's colour told by its points, and whether it's grain by grain (dishEaten's fleshRaw))
    if (vRaw.x < -0.01 && vRaw.x > -1.5) {
      fMade = vRaw.y < -2.0 ? 3.0 : 0.0;
      fCol = (-vRaw - vec3(0.04, vRaw.y < -2.0 ? 2.04 : 0.04, 0.04)) / 1.4;
    }
    fCol *= 0.93 + 0.12 * fGrain;
    if (fMade > 4.5) {
      // (wet, paler round its seeds)
      float fSeed = foodGrain(fAt, 42.0, 0.42, 0.24);
      fCol = mix(fCol * (0.88 + 0.2 * foodNoise(fAt * 24.0)), vec3(0.93, 0.86, 0.55), fSeed);
      fJuice = 0.85;
    } else if (fMade > 3.5) {
      // (a layer, and the thin line it comes away from the next by; pork's lean between its fat)
      float fLay = fract(dot(fAt, vec3(5.0, 31.0, 9.0)) + 0.55 * foodNoise(fAt * 14.0));
      fCol = mix(fCol, fCol * vec3(0.84, 0.58, 0.47), smoothstep(0.5, 0.62, fLay) * smoothstep(0.98, 0.9, fLay) * 0.75);
      fJuice = 0.7;
    } else if (fMade > 2.5) {
      // (grain by grain, a shade between them)
      vec3 fQ = fAt * 58.0, fC0 = floor(fQ - 0.5);
      float fNear = 9.0;
      for (int k = 0; k < 8; k++) {
        vec3 c = fC0 + vec3(k & 1, (k >> 1) & 1, (k >> 2) & 1);
        fNear = min(fNear, length(fQ - c - 0.25 - 0.5 * vec3(foodHash(c + 1.7), foodHash(c + 5.1), foodHash(c + 9.3))));
      }
      fCol *= mix(1.06, 0.72, smoothstep(0.34, 0.72, fNear));
    } else if (fMade > 1.5) {
      // (flake over flake: each paler toward its edge, a dark line where it lifts off the next)
      float fLay = fract(dot(fAt, vec3(25.0, 11.0, 4.0)) + 0.9 * foodNoise(fAt * 17.0));
      fCol *= 0.86 + 0.2 * fLay;
      fCol = mix(fCol, fCol * vec3(0.66, 0.5, 0.38), smoothstep(0.13, 0.0, fLay));
      fJuice = 0.62;
    } else if (fMade > 0.5) {
      // (its strands, running the way it was cut across; parted here and there)
      float fStrand = foodNoise(fAt * vec3(24.0, 135.0, 135.0));
      fCol *= 0.8 + 0.32 * fStrand;
      fCol = mix(fCol, fCol * vec3(0.74, 0.55, 0.43), smoothstep(0.6, 0.78, foodNoise(fAt * vec3(9.0, 62.0, 62.0) + 4.0)) * 0.7);
      fJuice = 0.6;
    }
    // (its browned skin at the edge of the bite, where little's left behind it)
    float fRind = 1.0 - smoothstep(0.004, 0.026, fBehind);
    fCol = mix(fCol, fCol * vec3(0.62, 0.4, 0.24), fRind * smoothstep(0.3, 1.0, fCook));
    fCol = mix(fCol, vec3(0.012, 0.01, 0.009), fRind * smoothstep(1.4, 2.4, fCook));
    // (and its juice and its fat, shining where the teeth went through it)
    fRough = 0.36 + 0.2 * fGrain; fWet = fJuice; fTight = 34.0; fGloss = 0.12 + 0.3 * fJuice * fGrain;
  } else if (uKind > 2.5) {
    // (a potato's foil: nothing on it browns; what it throws back of the room comes once its crinkles are known, below)
    fRough = 0.3; fWet = 1.0; fTight = 40.0; fGloss = 0.6;
  } else if (uKind > 0.5) {
    vec3 fMask = vec3(0.4, 0.7, 0.3 + 0.3 * foodNoise(vRest * 14.0));
    #ifdef USE_EMISSIVEMAP
      if (uKind > 1.5) fMask = texture2D(emissiveMap, vEmissiveMapUv).rgb;
    #endif
    float fine = foodNoise(vRest * 46.0) * 0.6 + foodNoise(vRest * 97.0) * 0.4;
    // raw: its own raw colour, wet; set as it warms through
    float raw = 1.0 - smoothstep(0.05, 0.42, fCook);
    fCol *= mix(vec3(1.0), vRaw + vec3(step(dot(vRaw, vec3(1.0)), 0.0)), raw);
    // how far the fire's got with each spot: what's proud and dry first
    float keep = smoothstep(0.0, 0.06, fMask.b);
    float heat = (fCook * (0.34 + 1.22 * fMask.b) + (fine - 0.5) * 0.3 * smoothstep(0.3, 0.9, fCook) + uChar * 1.3) * keep;
    heat += max(uChar, smoothstep(1.15, 2.4, fCook)) * 0.55 * keep;
    float gold = smoothstep(0.42, 0.82, heat);
    fCol = mix(fCol, fCol * vec3(0.97, 0.72, 0.36) + vec3(0.03, 0.012, 0.0), gold * 0.82);
    float brown = smoothstep(0.8, 1.16, heat);
    fCol = mix(fCol, fCol * vec3(0.52, 0.3, 0.15) + vec3(0.03, 0.01, 0.002), brown * 0.88);
    float black = smoothstep(1.2, 1.52, heat);
    fCol = mix(fCol, mix(vec3(0.009, 0.0075, 0.007), vec3(0.05, 0.045, 0.042), smoothstep(0.62, 0.8, fine) * 0.8), black * 0.94);
    // (item 1556, the owner's 「看起來很飽滿好吃」) its edges toasted deeper than its middle: a rounded piece's flank darkening off toward its
    // outline, what reads at a glance as plump
    float fRim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
    fCol *= mix(vec3(1.0), vec3(0.8, 0.66, 0.54), smoothstep(0.35, 1.0, fRim) * smoothstep(0.45, 1.0, heat) * 0.7);
    // soy or tare brushed on: a dark amber lacquer, deepest where it gathers; not on what never browns (an eye, a rice ball's seaweed)
    fCol = mix(fCol, fCol * vec3(0.62, 0.34, 0.13) + vec3(0.045, 0.014, 0.0), uSoy * keep * (0.62 + 0.38 * fMask.r));
    // miso spread on: a thin amber coat its skin shows through, thick in smears and where it gathers, caught dark where it's bubbled
    if (uMiso > 0.0) {
      float smear = smoothstep(0.4, 0.78, foodNoise(vRest * 13.0) * 0.6 + foodNoise(vRest * 37.0) * 0.22 + 0.42 * fMask.r);
      vec3 paste = vec3(0.47, 0.205, 0.045) * (0.6 + 0.75 * foodNoise(vRest * 58.0));
      fCol = mix(fCol * mix(vec3(1.0), vec3(0.88, 0.64, 0.36), uMiso * keep), paste, uMiso * keep * (0.16 + 0.62 * smear));
    }
    // lemon squeezed over: a pale, bright sheen
    fCol = mix(fCol, fCol * 1.08 + vec3(0.03, 0.03, 0.0), uLemon * 0.6);
    // peanut powder; shichimi, its red pepper, its peel, its sesame and its green among them; coarse salt
    if (uPeanut > 0.0) fCol = mix(fCol, vec3(0.72, 0.5, 0.24), foodGrain(vRest, 120.0, uPeanut * 0.9, 0.4));
    if (uRed > 0.0) {
      float kind = foodHash(floor(vRest * 100.0) + 71.3);
      vec3 flake = kind < 0.55 ? vec3(0.6, 0.06, 0.015) : kind < 0.75 ? vec3(0.7, 0.3, 0.03) : kind < 0.9 ? vec3(0.03, 0.025, 0.02) : vec3(0.12, 0.2, 0.04);
      fCol = mix(fCol, flake, foodGrain(vRest, 100.0, uRed * 0.55, 0.36));
    }
    float salt = uSalt > 0.0 ? foodGrain(vRest, 92.0, uSalt * 0.6, 0.32) : 0.0;
    fCol = mix(fCol, vec3(0.96, 0.96, 0.93), salt);
    // wasabi or yuzu kosho: small dabs of it here and there, lumpy, grated (one flat patch before, a green sticker on it)
    if (uGreen > 0.0) {
      float grated = foodNoise(vRest * 74.0);
      vec3 lump = vec3(foodNoise(vRest * 41.0 + 5.0), foodNoise(vRest * 41.0 + 17.0), foodNoise(vRest * 41.0 + 29.0)) - 0.5;
      fCol = mix(fCol, mix(vec3(0.13, 0.25, 0.02), vec3(0.45, 0.6, 0.13), grated), foodGrain(vRest + lump * 0.022, 17.0, uGreen * 0.42, 0.27));
    }
    // condensed milk poured back and forth over it in a thread, more of it the more is poured: fat where the hand slowed, thinning out to
    // nothing, round (light along its middle, amber down its sides), its shade beside it
    float milk = 0.0;
    if (uMilk > 0.0) {
      float way = vRest.x * (13.0 + 7.0 * step(0.5, uMilk)) + 0.36 * sin(vRest.z * 24.0 + 3.0 * foodNoise(vRest * 6.0)) + vRest.y * 1.5;
      float fat = 0.02 + 0.15 * (foodNoise(vRest * vec3(9.0, 11.0, 9.0) + 3.0) - 0.24);
      float off = fract(way) - 0.5, bead = 1.0 - abs(off) / max(fat, 0.001);
      fCol *= 1.0 - 0.42 * smoothstep(-0.7, 0.0, bead) * step(0.0, off) * smoothstep(0.0, 0.03, fat);
      milk = smoothstep(0.0, 0.22, bead) * smoothstep(0.004, 0.02, fat);
      fCol = mix(fCol, mix(vec3(0.74, 0.5, 0.2), vec3(1.0, 0.9, 0.7), smoothstep(0.0, 0.55, bead)), milk);
    }
    // how it takes the light: its fat's shine as it cooks, gone as it dries and chars; a glaze's
    fRough = clamp(fMask.g + 0.45 * black - 0.12 * uSoy * (1.0 - black), 0.12, 0.95);
    fRough = mix(fRough, 0.24, milk);
    fWet = clamp(max(uOil, 0.35 * raw) + 0.55 * uSoy + 0.42 * uMiso + 0.25 * uLemon, 0.0, 1.0) * (1.0 - 0.8 * black) * (1.0 - 0.7 * salt);
    // (nor any on the ink a dish or a garnish has in its own mesh: its spot of the picture's as rough as can be, no food is)
    fWet = max(fWet, 0.8 * milk) * (1.0 - smoothstep(0.96, 0.99, fMask.g));
    fTight = 1.1 / max(fRough * fRough * fRough * fRough, 0.001) + 3.0;
    fGloss = fWet * clamp(0.1 + (fTight + 8.0) / 150.0, 0.0, 1.0);
    // (item 1947: its skin torn dark along a bite's edge, so that the teeth's marks are drawn from across the bar too)
    fCol *= mix(vec3(1.0), vec3(0.42, 0.27, 0.18), smoothstep(-0.0075, -0.002, bEdge));
  } else {
    // (its iron: warmed a little as what's on it browns)
    float iron = smoothstep(0.3, 1.0, fCook) * mix(0.39, 1.0, smoothstep(0.55, 1.0, fCook));
    fCol = mix(fCol, fCol * vec3(0.95, 0.7, 0.42) + vec3(0.05, 0.025, 0.0), iron * 0.62);
  }
  diffuseColor.rgb = fCol;`

/** a potato's foil, crushed: each of its faces throws back a light or a dark scrap of the room, which tells it from grey paper (item 1079, the
 * owner's 「這甚麼?」: the toon light keeps no metal) */
const FOIL = /* glsl */ `
  if (uKind > 2.5) diffuseColor.rgb *= mix(vec3(0.4, 0.48, 0.62), vec3(1.86, 1.9, 1.96), smoothstep(0.24, 0.74, foodNoise(reflect(-normalize(vViewPosition), normal) * 1.9 + 4.0)));`

/** the toon light as three has it (lights_toon_pars_fragment), and each lamp's glint off what's wet: tight on a glaze, broad and faint on dry
 * skin, as strong as the lamp lights it there (its shadow's taken off it, as off its light) */
const LIGHT = /* glsl */ `varying vec3 vViewPosition;
struct ToonMaterial {
  vec3 diffuseColor;
  float tight;
  float gloss;
};
void RE_Direct_Toon(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
  // (item 2025: held over the tower, a hand's breadth off the fire's lamp, it was one blank pale block: past what one stood round the fire has of it, a lamp's light on it grows little)
  float lamp = max(directLight.color.r, max(directLight.color.g, directLight.color.b));
  vec3 irradiance = getGradientIrradiance(geometryNormal, directLight.direction) * directLight.color * (lamp > 7.0 ? (7.0 + 0.05 * (lamp - 7.0)) / lamp : 1.0);
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
  float s = pow(max(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)), 0.0), material.tight) * material.gloss;
  reflectedLight.directSpecular += (directLight.color * 0.5 + 0.5 * luminance(directLight.color)) * (RECIPROCAL_PI * 1.25 * s);
}
void RE_IndirectDiffuse_Toon(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon`

/** and the room's own glow on it seen aslant, as bright as it's lit there */
const SHEEN = /* glsl */ `{
    vec3 fLit = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(diffuseColor.rgb, vec3(0.02));
    float fAslant = 1.0 - saturate(dot(geometryNormal, geometryViewDir));
    outgoingLight += reflectedLight.directSpecular + fLit * vec3(1.0, 0.93, 0.82) * (fAslant * fAslant * fAslant * 0.24 * (1.0 - fRough) * fWet);
  }
  #include <opaque_fragment>`

/**
 * Bites taken out of food: up to MAX_BITES balls (centre + radius, in the piece's own space) where nothing is
 * drawn. Shared by a piece's materials and its ink outlines. `uBiteIn` takes a point of it, where it
 * was made (aRest), into the box bitten into (its sides at 1): of a heap only the one chunk that's been begun (plateLay's eatLaid), not those
 * lying against it; all noughts, the whole of it.
 *
 * (item 1947, the owner's 「被咬的感覺可以更真實、自然」: a ball with its edge wobbled by two sines was a hole of no particular kind) What took it: `uBiteTo` the way the
 * teeth went in, and how many of them to a radian of their arch; with none, it was broken off with the chopsticks, its edge ragged, in
 * flakes. `uBiteUp` which way the upper row is from the lower; and 1, everything beyond the arch gone with it (a mouthful bitten clean
 * off the end of a piece no wider than the mouth), 0 the ball's own hollow only (a mouthful out of the side of something bigger)
 */
export const MAX_BITES = 6
export type Bites = { uBites: { value: THREE.Vector4[] }; uBiteTo: { value: THREE.Vector4[] }; uBiteUp: { value: THREE.Vector4[] }; uBiteCount: { value: number }; uBiteIn: { value: THREE.Matrix4 } }
const six = () => ({ value: Array.from({ length: MAX_BITES }, () => new THREE.Vector4()) })
export const newBites = (): Bites => ({ uBites: six(), uBiteTo: six(), uBiteUp: six(), uBiteCount: { value: 0 }, uBiteIn: { value: new THREE.Matrix4().multiplyScalar(0) } })
/** only what's in this box of it bitten into (uBiteIn): where it was made, the box's sides at 1 */
const BOX_AT = new THREE.Vector3(), BOX_BY = new THREE.Vector3(), BOX_TO = new THREE.Matrix4()
export function biteOnly(b: Bites, box: THREE.Box3) {
  box.getCenter(BOX_AT); box.getSize(BOX_BY).multiplyScalar(0.5)
  b.uBiteIn.value.makeScale(1 / BOX_BY.x, 1 / BOX_BY.y, 1 / BOX_BY.z).multiply(BOX_TO.makeTranslation(-BOX_AT.x, -BOX_AT.y, -BOX_AT.z))
}
/** how many teeth to a radian of the arch: five or six marks across a mouthful, big enough to be made out */
export const TEETH = 2.7
const BITE_VERTEX = (src: string) => 'attribute vec3 aRest;\nvarying vec3 vBitePos;\nvarying vec3 vRest;\n' + src.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n  vBitePos = transformed;\n  vRest = aRest;')
const BITE_FRAGMENT = (src: string, inside = '') => /* glsl */ `varying vec3 vBitePos;
varying vec3 vRest;
  #define MAX_BITES ${MAX_BITES}
  uniform vec4 uBites[MAX_BITES];
  uniform vec4 uBiteTo[MAX_BITES];
  uniform vec4 uBiteUp[MAX_BITES];
  uniform int uBiteCount;
  uniform mat4 uBiteIn;
  // (the nearest bite's edge to this point of what's left, in its own units: 0 at it)
  float bEdge = -1.0;
  // how far inside the i-th bite p is (above 0: gone)
  float biteIn(int i, vec3 p) {
    vec3 d = p - uBites[i].xyz;
    float r = uBites[i].w, l = length(d), n = uBiteTo[i].w;
    vec3 a = uBiteTo[i].xyz, u = uBiteUp[i].xyz;
    float f = dot(d, a);
    if (uBiteUp[i].w > 0.5 && f < 0.0) return r;
    if (l > r * 1.12 || r <= 0.0) return r - l;
    if (n <= 0.0) {
      // broken off: ragged, a flake standing here and gone there
      vec3 w = d / r;
      float rag = sin(w.x * 7.3 + w.z * 4.1 + float(i) * 2.3) * sin(w.y * 6.7 - w.x * 3.3 + 1.7) + 0.5 * sin(w.z * 15.1 + w.y * 11.3 + float(i));
      return r * (0.9 + 0.075 * rag) - l;
    }
    float h = dot(d, u) / r, s = dot(d, cross(a, u));
    // (each tooth's own scoop, a ridge left between it and the next; the upper row's half a tooth along from the lower's, a ridge where they met)
    float tooth = abs(fract(atan(s, f) * n + (h > 0.0 ? 0.0 : 0.5)) * 2.0 - 1.0);
    return r * (1.0 - 0.17 * tooth * tooth * tooth - 0.11 * exp(-h * h * 70.0) - 0.03 * sin(h * 23.0 + s / r * 9.0)) - l;
  }
` + src.replace(/void main\(\)\s*\{/, /* glsl */ `void main() {
  bool bBegun = all(lessThan(abs((uBiteIn * vec4(vRest, 1.0)).xyz), vec3(1.02)));
  for (int i = 0; i < MAX_BITES; i++) {
    if (i >= uBiteCount || !bBegun) break;
    float g = biteIn(i, vBitePos);
    if (g > 0.0) discard;
    bEdge = max(bEdge, g);
  }${inside}`)

/** Let an ink outline (a ShaderMaterial from Dish) show the same bites as its food. */
export function biteOutline(outline: THREE.Mesh, bites: Bites) {
  const mat = outline.material as THREE.ShaderMaterial
  if (!mat.vertexShader.includes('vBitePos')) {
    mat.vertexShader = BITE_VERTEX(mat.vertexShader)
    mat.fragmentShader = BITE_FRAGMENT(mat.fragmentShader)
    mat.needsUpdate = true
  }
  Object.assign(mat.uniforms, bites)
}

/**
 * A food's shape made ready for its look, once (warmCharring's, as the page loads: every portion of it shares it): where each point of it
 * was made, under a name of its own (the very same numbers as its place: a chunk laid out on a plate gets places of its own (plateLay), a
 * rice cake swells, and what the fire's done to it stays where it was on it); and its raw tint, which the model brings as its points' colour.
 *
 * (item 2024) `shelled`, a lobster in its shell: that's told as made ten off, out of the box that's bitten into (uBiteIn), so its meat is eaten out of it and none
 * of the shell with it
 */
export function foodGeometry(g: THREE.BufferGeometry, shelled = false) {
  if (g.attributes.aRest) return
  g.setAttribute('aRest', shelled ? madeOff(g) : g.attributes.position)
  if (g.attributes.color) {
    g.setAttribute('aRaw', g.attributes.color)
    g.deleteAttribute('color')
  }
}

const madeOff = (g: THREE.BufferGeometry) => {
  const at = g.attributes.position, rest = new Float32Array(at.count * 3), still = staysStill(g)
  for (let i = 0; i < at.count; i++) for (let c = 0; c < 3; c++) rest[i * 3 + c] = at.getComponent(i, c) + (still(i) ? 10 : 0)
  return new THREE.BufferAttribute(rest, 3)
}
/** (item 2024) what of a food doesn't swell in the heat (its model's own shape key): a lobster's shell, round its meat */
export function staysStill(g: THREE.BufferGeometry): (i: number) => boolean {
  const grown = g.morphAttributes.position?.[0], at = g.attributes.position, by = g.morphTargetsRelative ? 0 : 1
  if (!grown) return () => false
  return (i) => Math.hypot(grown.getX(i) - by * at.getX(i), grown.getY(i) - by * at.getY(i), grown.getZ(i) - by * at.getZ(i)) < 1e-4
}
/** (item 2024) the grilled ones in their shells */
export const SHELLED: ReadonlySet<string> = new Set(['IseEbi'])

/** whether it's a potato's foil: shut round it (`Foil…`), or the same sheet opened (`Wrapper…`) */
export const isFoil = (mat: THREE.Material) => /^(Foil|Wrapper)/.test(mat.name)

/**
 * A food's material (or its iron's, or its foil's) given its look: the fire's work on it, what's brushed and sprinkled on it, its glints, and the bites taken
 * out of it, all by `looks` and `bites`, which Roasting turns as it cooks and is eaten. One program for all of them, whatever pictures each has
 */
export function addCharring(mat: THREE.MeshToonMaterial, looks: Looks, bites: Bites) {
  // (its iron, no food; or food, with its third picture or none (the white one scene/materialNormalize gives the rest doesn't count); or foil)
  const kind = mat.name.startsWith('BambooSkewer') ? 0 : isFoil(mat) ? 3 : mat.emissiveMap && !isDummyMap(mat.emissiveMap) ? 2 : 1
  const flesh = new THREE.Color(FLESH[mat.name] ?? PLAIN_FLESH), insideOf = INSIDE[mat.name] ?? 0
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, looks, bites)
    shader.uniforms.uKind = { value: kind }
    shader.uniforms.uFlesh = { value: flesh }
    shader.uniforms.uInside = { value: insideOf }
    shader.vertexShader = VERTEX_HEAD + BITE_VERTEX(shader.vertexShader)
      // (its own frame's normal passed on: which of its two sides a point's on (item 473))
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  vCharN = objectNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRaw = aRaw * 2.0;\n  vBiteEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;')
    shader.fragmentShader = BITE_FRAGMENT(shader.fragmentShader, CUT)
      .replace('#include <common>', '#include <common>\n' + HEAD)
      .replace('#include <lights_toon_pars_fragment>', LIGHT)
      .replace('#include <map_fragment>', COLOUR)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  if (fCut) normal = normalize(normalMatrix * fCutN);' + FOIL)
      // (the emissive map's slot holds the food's third picture: what glows (picked up, pointed at) glows evenly)
      .replace('#include <emissivemap_fragment>', '')
      .replace('#include <lights_toon_fragment>', 'ToonMaterial material;\n  material.diffuseColor = diffuseColor.rgb;\n  material.tight = fTight;\n  material.gloss = fGloss;')
      .replace('#include <opaque_fragment>', SHEEN)
  }
  mat.customProgramCacheKey = () => 'charring'
  // (scene/materialNormalize gives it the features it lacks in their do-nothing form, a white map among them, so a fish with a picture and
  // one without share a program)
  mat.userData.normalize = 'charring'
}

/** no fire on it, nothing brushed or sprinkled on it, nobody's bitten it */
const nought = (): Uniform => ({ value: 0 })
const PAINTED: Looks = { uChar: nought(), uSear: nought(), uSalt: nought(), uSoy: nought(), uMilk: nought(), uPeanut: nought(), uMiso: nought(), uGreen: nought(),
  uRed: nought(), uLemon: nought(), uCookA: nought(), uCookB: nought(), uOil: nought(), uSide: { value: new THREE.Vector3(1, 0, 0) } }
const WHOLE = newBites()
/**
 * (item 1834) food that's never on this fire (the raw vegetables by the cook), drawn as it's painted: its relief and how rough it is in the lamps'
 * light as the grill's food has them, by the same program (another would have to be compiled, and more than one kept: a hundred are too many).
 * Its shape needs no `aRest` or `aRaw`: nothing's browned on it, and it has no tint but its picture's. All of it shares one look, never turned
 */
export function asPainted(mat: THREE.MeshToonMaterial) {
  addCharring(mat, PAINTED, WHOLE)
  return mat
}
