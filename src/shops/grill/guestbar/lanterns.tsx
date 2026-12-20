import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { NO_RAY } from '@/scene/interact/pickable'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { unlitShade } from '@/game/world/roomLights'
import { inkModel } from '@/scene/render/inkHull'
import { useFlare } from '@/scene/effects/lightFlare'
import { FLARE } from '@/shops/grill/decor/lampFlares'
import { getLights } from '@/scene/render/lightsStore'
import { tick } from '@/scene/kit/speed'
import {
  FISH_REACH, HANG, LANTERN_R, fishPose, fishPoseNew, fishWave, fishWaveNew, flapAt, lanternPose, lanternPoseNew, type FishPose, type FishWave,
} from '@/game/world/fishSway'
import { brushText, signTexture } from '@/scene/props/signFont'
import { panelTex } from './decorTex'
import { WIND_NOW, airMul } from './windNow'

/** the noren (blender/genkan.py): its lacquered rod with brass caps, and three cloth panels in soft folds with their tabs over the rod, each painted
 * with its third of the shop's cloth and swung from its top edge */
/** a natural wood pole's grain: pale peeled cedar, long streaks along it and a knot here and there */
const POLE_WOOD = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 256; c.height = 64
  const g = c.getContext('2d')!
  g.fillStyle = '#c99f6e'; g.fillRect(0, 0, 256, 64)
  let seed = 3
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let k = 0; k < 70; k++) {
    const y = rnd() * 64
    g.strokeStyle = rnd() < 0.5 ? 'rgba(120,80,40,0.35)' : 'rgba(240,210,160,0.35)'
    g.lineWidth = 0.6 + rnd() * 1.4
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + rnd() * 4 - 2, 170, y + rnd() * 4 - 2, 256, y); g.stroke()
  }
  for (const x of [60, 190]) { g.fillStyle = 'rgba(100,60,30,0.6)'; g.beginPath(); g.ellipse(x, 30, 5, 3, 0, 0, Math.PI * 2); g.fill() }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
})()
export function NorenModel({ tex, panels, pole = 'lacquer' }: { tex: THREE.Texture | null; panels: React.MutableRefObject<(THREE.Mesh | null)[]>
  /** the rod: the old black lacquer with brass caps, or a plain pole of natural wood */
  pole?: 'lacquer' | 'wood' }) {
  const gltf = useGLTF(NOREN_URL) as unknown as { scene: THREE.Group }
  const model = useMemo(() => {
    const r = gltf.scene.clone(true)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      const k = /NorenPanel(\d)/.exec(m.name)
      if (k) {
        // (a cloth (item 559): its own uniforms, Entrance's frame loop driving them; never merged with the room, as it moves in its shader)
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
        const bb = m.geometry.boundingBox!
        const u: ClothUniforms = { uBend: { value: 0 }, uRip: { value: 0 }, uTime: { value: 0 }, uPhase: { value: +k[1] * 1.9 },
          uTop: { value: bb.max.y }, uLen: { value: Math.max(1e-3, bb.max.y - bb.min.y) },
          uFold: { value: 0 }, uFoldAt: { value: 0.35 }, uFoldX: { value: new THREE.Vector2(0, 1) }, uSwing: { value: 0 }, uSy: { value: 1 } }
        const mat = new THREE.MeshToonMaterial({ map: panelTex(tex, +k[1]), side: THREE.DoubleSide })
        mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); sh.vertexShader = clothVertex(sh.vertexShader) }
        mat.customProgramCacheKey = () => 'noren-cloth'
        // (faded as it hangs between the camera and what's looked at (OccluderFade), still the cloth)
        mat.userData.fadeKeepsShader = true
        m.material = mat
        m.userData.cloth = u
        m.userData.noWorld = true
        // (moved in its shader, out past its own bounds: never culled by them)
        m.frustumCulled = false
      } else if (pole === 'wood') m.material = new THREE.MeshToonMaterial({ color: '#ffffff', map: POLE_WOOD })
      else m.material = src.name === 'NorenBrass' ? new THREE.MeshStandardMaterial({ color: '#c9a04a', metalness: 1, roughness: 0.3 })
        : new THREE.MeshToonMaterial({ color: src.color.clone() })
    })
    return r
  }, [gltf, tex, pole])
  // (the panels handed over from the model as it's drawn, not as it's made: made twice in development (React's strict mode), the second copy
  // was the one handed over and the one drawn never swung (item 203))
  useLayoutEffect(() => {
    model.traverse((o) => { const k = /NorenPanel(\d)/.exec(o.name); if (k && (o as THREE.Mesh).isMesh) panels.current[+k[1]] = o as THREE.Mesh })
  }, [model, panels])
  return <primitive object={model} />
}


/** how near (the panel's own units, out from its face) someone walking through comes before they push it, and how far they push its hem (rad) */
export const NOREN_REACH = 0.5
export const NOREN_PUSH = 1.0
/** how far the cloth below the lintel folds out through the open way for one walking out, at the most (rad; item 559) */
export const NOREN_FOLD = 0.9
/** (item 559) one this near its line (out or in) is under it and has it, going or not; further off, only one going through the way in, at
 * this pace along it (a walk's 1.1 a second; one stood swaying, or walking along it, far under it) */
export const NOREN_UNDER = 0.12, NOREN_GOING = 0.15
/** the sliding door in its own frame (GenkanDoor's group), measured off genkanDoor.glb (tests/e2e/_norenx559.mjs): its open way's sides once
 * open (the fixed leaf's edge, the wall's end; shut, the moving leaf's run (DOOR_RUN) back across it), the lintel's underside (the leaves'
 * tops), the leaves' inner faces' line (z, out toward the street). Item 1131: the lintel's underside is taken off the door's model as it's
 * loaded (shopFront's GenkanDoor: its leaves' top), not written here: it stayed 1.975, the door's height before item 1096 drew it ROOM_K as
 * high, so where the noren folds out over one walking out was worked out from above its top and held at its top (uFoldAt 0.05); the 1.43
 * here (the leaves' top since) only till the model's in */
export const DOOR_GAP = { x: [-0.131, 0.429] as const, lintel: 1.43, leaves: 0.387 }
/** the street's air at the way in's noren, panel `i` (item 559): gusts that come and go (their swell slow), within them a flutter, each panel a
 * little behind the one before it; about -1 to 1 */
// (item 1686: the more in a typhoon's wind (windNow's airMul), the noren, the door's bamboo and the store's air all with it)
export const norenBreeze = (t: number, i: number) => {
  const tt = t - i * 0.35
  const swell = 0.55 + 0.45 * Math.sin(tt * 0.29 + 0.8) * Math.sin(tt * 0.47 + 2.1)
  return swell * (0.6 * Math.sin(tt * 1.13) + 0.3 * Math.sin(tt * 2.37 + 1.4) + 0.2 * Math.sin(tt * 3.9 + i)) * airMul()
}
/** a noren panel's cloth: how far its hem's bent out along its face (its own units), how much a ripple runs down it, the time, its own phase,
 * where it hangs from and how long it is */
export type ClothUniforms = { uBend: { value: number }; uRip: { value: number }; uTime: { value: number }; uPhase: { value: number }; uTop: { value: number }; uLen: { value: number }
  /** folded out below `uFoldAt` (0..1 down it) by this much (rad), across it from none at uFoldX.x to all of it at uFoldX.y (its own x) */
  uFold: { value: number }; uFoldAt: { value: number }; uFoldX: { value: THREE.Vector2 }
  /** swung whole about its rod (rad, its hem in a +); how much longer it's drawn than its depth (the world's measure it's turned in) */
  uSwing: { value: number }; uSy: { value: number } }
/** the cloth in a noren panel's shader (item 559): hung from its top (uTop), bent out along its face the further down it hangs (h^1.7: the
 * rod holds its top), a ripple running down it, its hem a little aside; below the fold's line turned out round it (over a fifth of its length,
 * as cloth goes round the lintel's edge, the rest straight on: lifted as it goes out); the whole swung about the rod. Turned in the world's
 * measure (its height drawn uSy times its depth), so it keeps its length; its normal leant by the slope it's bent to and turned with it, so the
 * light moves over its folds */
const clothVertex = (vs: string) => ['uniform float uBend, uRip, uTime, uPhase, uTop, uLen, uFold, uFoldAt, uSwing, uSy;', 'uniform vec2 uFoldX;', vs]
  .join(String.fromCharCode(10))
  .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  float clothH = clamp((uTop - position.y) / uLen, 0.0, 1.0);
  float clothW = 6.2832 * (clothH * 1.2 - uTime * 0.8) + uPhase + position.x * 4.0;
  float clothF = uFold * clamp((position.x - uFoldX.x) / (uFoldX.y - uFoldX.x), 0.0, 1.0);
  float clothS = clothH - uFoldAt;
  {
    float dzdh = uBend * 1.7 * pow(max(clothH, 1e-3), 0.7) + uRip * (sin(clothW) + clothH * 7.5398 * cos(clothW));
    objectNormal = normalize(objectNormal + vec3(0.0, objectNormal.z * dzdh / uLen, 0.0));
    float th = uSwing - clothF * clamp(clothS / 0.2, 0.0, 1.0);
    float cth = cos(th), sth = sin(th);
    objectNormal = normalize(vec3(objectNormal.x, objectNormal.y * cth - uSy * objectNormal.z * sth, objectNormal.y * sth / uSy + objectNormal.z * cth));
  }`)
  .replace('#include <begin_vertex>', `#include <begin_vertex>
  {
    float cz = transformed.z + uBend * pow(clothH, 1.7) + uRip * clothH * sin(clothW);
    transformed.x += uBend * 0.1 * clothH * sin(uPhase + uTime * 0.7);
    float cy = (transformed.y - uTop) * uSy;
    if (clothS > 0.0 && abs(clothF) > 1e-4) {
      float r = min(clothS, 0.2), more = max(clothS - 0.2, 0.0), len = uLen * uSy;
      cz += len * (0.2 / clothF * (1.0 - cos(clothF * r / 0.2)) + more * sin(clothF));
      cy += len * (r - 0.2 / clothF * sin(clothF * r / 0.2) + more * (1.0 - cos(clothF)));
    }
    float cs = cos(uSwing), sn = sin(uSwing);
    transformed.y = uTop + (cy * cs - cz * sn) / uSy;
    transformed.z = cy * sn + cz * cs;
  }`)
export const NOREN_BIG = 1.3
export const NOREN_WIDE = 1.0
/** how long the noren's two cords are, from the beam down to its rod (the rod hung 0.18 higher than it was) */
export const NOREN_CORD = 0.18

/**
 * A door lantern's paper (item 727, the owner's 「門口燈籠也得有影子切邊」): shaded as the toon shades all that's out of doors, its side to
 * the sun lit and its other side a step darker with a clean edge between (MeshToonMaterial's two tones); lit, its flame's light from within
 * (its own picture, `emissive` in `tint`). No shadow taken on it (its meshes': items 120, 125, the owner's, 2026-11-15: lit by the room's
 * lights and shadowed by the eave, put out it stood dark and heavily shadowed; drawn flat since, no light and shade at all, and the owner
 * wanted the toon's edge on it). Its colour white, its picture's own. (The fish lantern's since item 1590: the door's paper lanterns gone)
 */
const paperMat = (map: THREE.Texture | null, fin = false) => new THREE.MeshToonMaterial({ map, emissiveMap: map, emissive: 0x000000,
  side: fin ? THREE.DoubleSide : THREE.FrontSide, alphaTest: fin ? 0.5 : 0 })
const PAPER_OFF = new THREE.Color(), PAPER_ON = new THREE.Color()
/**
 * A paper lit `k` of the way (0 out .. 1 lit), its flame `flame`, in `tint`: a fish lantern's (toon) its light from within; the facade
 * band's little lanterns' (flat: shopFront) its colour, put out the plain grey-white the room's lamps are by day, a dim grey by night
 * (game/roomLights' unlitShade, by the hour: the page's data-theme)
 */
export const paperColour = (m: THREE.MeshToonMaterial | THREE.MeshBasicMaterial, k: number, flame: number, tint: string) => {
  if ((m as THREE.MeshToonMaterial).isMeshToonMaterial) { (m as THREE.MeshToonMaterial).emissive.set(tint).multiplyScalar(flame * k); return }
  PAPER_OFF.set(unlitShade(typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark'))
  PAPER_ON.set(tint).multiplyScalar(flame)
  m.color.copy(PAPER_OFF).lerp(PAPER_ON, k)
}
const NOREN_URL = import.meta.env.BASE_URL + 'models/noren.glb'
useGLTF.preload(NOREN_URL)

/**
 * (item 1590, the owner's 「燈籠都拿掉，除了魚燈改放中間」) the fish lantern at the way in (blender/fishlantern.py), under the swept-up eave in
 * the doorway's middle, where the big red lantern hung: its place in the way in's frame (look-door: x along the front, + toward the north
 * wall; z out to the street), the top of the eye it hangs by, screwed up into the middle rafter's underside (blender/facade.py: that rafter
 * at x -0.117, 3.5 cm wide, its underside 1.861 at z 0.64); its size the north one's that was (0.85 ROOM_K, and the owner's 1.15 on that).
 * (Item 1621, the owner's 「這拿掉，你誤會了」: the two item 1590 hung either side of the doorway, each on an arm out of the head beam's end
 * under a little roof of its own, taken away, their roofs and arms with them.) (Item 1622, the owner's 「中間的魚燈籠打橫放」: hung level by
 * its back, its flank to the street and its head to the left as one looks at the shop, made so: not turned here.) (Item 1648, the owner's
 * 「原本圓形燈籠掛回去，且要有花紋」: item 1590 had taken the round 焼魚 lantern it hung under away with the door's other lanterns, the owner
 * counting it the fish lamp's own: back from the eye, as it was, the fish under it on its chain)
 */
// (item 1648 with item 1713, the coordinator's call over the owner's two asks (1648's round lantern on the middle rafter he circled, 12-13;
// 1713's red one over the door's middle, 12-20, its characters whole from the street), none of the three made smaller: the two round ones in
// one line over the doorway, the 焼魚 one from its eye on the middle rafter (the eave's lowest there along it, 1.850 up at z 0.561: its top
// cap 3.4 cm under it), the red one hung on the loop at its foot (roundLantern.tsx: its caps' top 3.2 cm under this one's foot, at 1.595
// up as before; both 6 mm further out than the red one hung from its bracket, the 焼魚 one's paper 3 cm before the door's head rail). The
// fish not under them (no room: 19 cm short), nor before them (it hid the red one's characters) but on its own eye on the next rafter but
// one toward the stone lantern (x -0.639; on the next one its tail would be in the lanterns' line), hung as it was over the door before item 1648 (its
// eye 4.7 mm over that rafter's underside), 16 cm further out than it hung (z 0.8: off its middle the eave's 28 cm lower, and further in,
// from the street, the eave's edge hid its back; so 5.8 cm lower than it hung, the rafter sloping down to the street), its head to the stone lantern as
// it was (turned the other way, its tail would be past the eave's end; on the north side the same, the eave shorter): tests/bdd/fish-sway)
export const LANTERN_AT: [number, number, number] = [-0.12, 1.85, 0.561]
// (item 1748, the owner's 「居酒屋燈籠拿掉，把魚換上去掛」: item 1713's red lantern taken away, the fish hung on the loop at the 焼魚
// lantern's foot in its place (HANG.loop under its eye, 1.614 up), swinging with it on its ring, its own turn and swing on its chain less
// there (fishSway's UNDER_YAW, UNDER_SWING) so it never comes nearer the door than the red one hung still: BDD fish-sway)
export const FISH_K = 0.85 * 0.75 * 1.15
/** (item 1748) the fish's eye from the round lantern's, in the piece's own units (its group's, scaled FISH_K): on the loop at its foot */
const FISH_FROM: [number, number, number] = [0, HANG.loop, 0]
const FISH_LANTERN_URL = import.meta.env.BASE_URL + 'models/fishLantern.glb'
useGLTF.preload(FISH_LANTERN_URL)

/** the fish's radius down its length (t 0 its head's tip, 1 the root of its tail), as blender/fishlantern.py turns it: to paint its flowers
 * round wherever they are on it (the paper's u is the same width round its narrow tail as round its shoulders) */
const FISH_RT: [number, number][] = [[0, 0], [0.02, 0.026], [0.06, 0.047], [0.12, 0.063], [0.2, 0.076], [0.3, 0.085], [0.4, 0.086], [0.5, 0.081],
  [0.6, 0.072], [0.7, 0.059], [0.8, 0.044], [0.9, 0.031], [0.96, 0.026], [1, 0.024]]
const fishR = (t: number) => {
  for (let i = 1; i < FISH_RT.length; i++) if (t <= FISH_RT[i][0]) {
    const [t0, r0] = FISH_RT[i - 1], [t1, r1] = FISH_RT[i]
    return r0 + ((r1 - r0) * (t - t0)) / (t1 - t0)
  }
  return FISH_RT[FISH_RT.length - 1][1]
}
/** the fish lantern's pictures, painted once: the fish's indigo washi, lit from within (brightest down the middle of its two flanks, darker
 * to its back and belly and its ends, mottled as dyed paper is), printed with white blossoms of four and five petals, its eyes gold-ringed;
 * its fins and tail ribbed, indigo at the root going pale to a scalloped edge (cut out: alphaTest). u round the fish: 0 along its back,
 * 0.75 the middle of its flank to the street, 0.5 along its belly, 0.25 its other flank's middle; v from its head to the root of its tail */
const FISH_LANTERN_TEX = (() => {
  if (typeof document === 'undefined') return null
  const W = 1024, H = 1024, L = 0.56
  // (a little seeded stream of numbers, the same fish every time)
  let n = 97
  const rnd = () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646 }
  const body = document.createElement('canvas')
  body.width = W; body.height = H
  const g = body.getContext('2d')!
  const im = g.createImageData(W, H)
  const dark = [24, 38, 84], light = [96, 128, 196]
  for (let y = 0; y < H; y++) {
    const t = y / H, along = 0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.15))
    for (let x = 0; x < W; x++) {
      const u = x / W
      const face = Math.pow(Math.abs(Math.sin(2 * Math.PI * u)), 0.8)
      const mottle = 0.06 * Math.sin(u * 37 + t * 11) * Math.sin(u * 13 - t * 29) + 0.04 * Math.sin(u * 91 + t * 53)
      const k = Math.min(1, Math.max(0, 0.18 + 0.7 * face * along + mottle))
      const i = (y * W + x) * 4
      im.data[i] = dark[0] + (light[0] - dark[0]) * k
      im.data[i + 1] = dark[1] + (light[1] - dark[1]) * k
      im.data[i + 2] = dark[2] + (light[2] - dark[2]) * k
      im.data[i + 3] = 255
    }
  }
  g.putImageData(im, 0, 0)
  // (pixels to a metre round it at t, and down it)
  const across = (t: number) => W / (2 * Math.PI * Math.max(0.012, fishR(t)) * 0.914)
  const down = H / L
  // (its eyes, one on each flank a little over its middle (68 degrees round from its back), near its head (item 1622: as it lies level))
  const EYES: [number, number][] = [[1 - 68 / 360, 0.1], [1 - 292 / 360, 0.1]]
  /** a blossom (world radius `r` metres) at u, t: `petals` round petals, white, its heart a dot; drawn again across the seam if it runs over */
  const blossom = (u: number, t: number, r: number, petals: number, turn: number) => {
    for (const shift of [-W, 0, W]) {
      const x = u * W + shift, y = t * H
      const hs = across(t) * r, vs = down * r
      if (x + hs < 0 || x - hs > W) continue
      g.save()
      g.translate(x, y)
      g.scale(hs, vs)
      g.rotate(turn)
      g.fillStyle = '#f4f1e6'
      for (let k = 0; k < petals; k++) {
        const a = (k / petals) * Math.PI * 2
        g.beginPath(); g.ellipse(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.48, 0.4, a, 0, Math.PI * 2); g.fill()
      }
      g.fillStyle = petals === 5 ? '#e8c46a' : '#26386f'
      g.beginPath(); g.arc(0, 0, 0.17, 0, Math.PI * 2); g.fill()
      g.restore()
    }
  }
  for (let k = 0, made = 0; k < 400 && made < 110; k++) {
    const u = rnd(), t = 0.03 + rnd() * 0.94, r = 0.009 + rnd() * 0.014
    // (none over its eyes)
    if (EYES.some(([eu, et]) => Math.hypot(Math.min(Math.abs(u - eu), 1 - Math.abs(u - eu)) * W / across(et), (t - et) * L) < 0.03 + r)) continue
    blossom(u, t, r, rnd() < 0.6 ? 5 : 4, rnd() * Math.PI)
    made++
  }
  // (its eyes: a gold ring round a black eye, a glint in it)
  for (const [u, t] of EYES) {
    const x = u * W, y = t * H, hs = across(t), vs = down
    g.save(); g.translate(x, y); g.scale(hs, vs)
    g.fillStyle = '#1a1410'; g.beginPath(); g.arc(0, 0, 0.0185, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#e8b530'; g.beginPath(); g.arc(0, 0, 0.016, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#120c08'; g.beginPath(); g.arc(0, 0, 0.0095, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0.003, -0.003, 0.0028, 0, Math.PI * 2); g.fill()
    g.restore()
  }
  const bodyTex = new THREE.CanvasTexture(body)
  bodyTex.colorSpace = THREE.SRGBColorSpace
  bodyTex.wrapS = THREE.RepeatWrapping
  bodyTex.anisotropy = 4
  // (a fin: x from its root to its edge, y across it; seven ribs, the edge scalloped between them)
  const fin = document.createElement('canvas')
  fin.width = fin.height = 256
  const f = fin.getContext('2d')!
  const RIBS = 7, F = 256
  const edge = new Path2D()
  edge.moveTo(0, 0)
  edge.lineTo(F * 0.9, 0)
  for (let k = 0; k < RIBS; k++) {
    const y0 = (k / RIBS) * F, y1 = ((k + 1) / RIBS) * F, ym = (y0 + y1) / 2
    edge.quadraticCurveTo(F * 1.04, ym, F * 0.88, y1)
  }
  edge.lineTo(0, F)
  edge.closePath()
  const fill = f.createLinearGradient(0, 0, F, 0)
  fill.addColorStop(0, '#22336a'); fill.addColorStop(0.55, '#4d68ab'); fill.addColorStop(0.85, '#9fb2dc'); fill.addColorStop(1, '#e4e8f2')
  f.fillStyle = fill
  f.fill(edge)
  f.save()
  f.clip(edge)
  // (the ribs, pale, each with the dye pooled darker along its side)
  for (let k = 0; k < RIBS; k++) {
    const y = ((k + 0.5) / RIBS) * F
    f.strokeStyle = 'rgba(14,22,52,0.35)'; f.lineWidth = 5
    f.beginPath(); f.moveTo(0, y + 2); f.lineTo(F, y + 2); f.stroke()
    f.strokeStyle = '#eee9dc'; f.lineWidth = 2.4
    f.beginPath(); f.moveTo(0, y); f.lineTo(F, y); f.stroke()
  }
  // (a pale rim along its scalloped edge, and a few white spots)
  f.strokeStyle = 'rgba(240,238,230,0.9)'; f.lineWidth = 5
  f.stroke(edge)
  f.fillStyle = 'rgba(244,241,230,0.85)'
  for (let k = 0; k < 10; k++) { f.beginPath(); f.arc(F * (0.25 + rnd() * 0.5), F * rnd(), 3 + rnd() * 4, 0, Math.PI * 2); f.fill() }
  f.restore()
  const finTex = new THREE.CanvasTexture(fin)
  finTex.colorSpace = THREE.SRGBColorSpace
  return { bodyTex, finTex }
})()
/** (item 1648) the round lantern's shape as blender/fishlantern.py turns it (its own units): its belly's radius A, its half height were it
 * whole B, its paper's ends PHI round from its middle (where its radius is 0.062, inside its caps' 0.066), its picture's v from its top (0)
 * down to its foot (1) along the arc evenly; its radius and how far down its paper it is (along it from its top) at v */
const TOP_A = LANTERN_R.belly, TOP_B = 0.125, TOP_PHI = Math.acos(0.062 / TOP_A)
const topAngle = (v: number) => TOP_PHI * (1 - 2 * v)
/**
 * (item 1648, the owner's 「原本圓形燈籠掛回去，且要有花紋，可以參考project內的紋理參考」) the round lantern's paper, painted once: washi lit
 * from within, ribbed, as it was before item 1590 (its colour darkening to its caps, 焼魚 in black brush on its face to the street and its
 * face to the shop, its letters drawn wider than tall: the paper's u is a longer way round than its v is down), and now, after the shop's
 * pattern sheets (public/textures/ReferenceTexture: 青海波, 波): a band of 青海波 round its lower half in the fish's indigo, the fish
 * swimming out of its waves under it, and a thin double line of the same round it under its top cap. The waves stay round wherever the
 * lantern narrows: ten fans round every row (as a lantern's painter divides it, by its paper's gores), each row's fans as wide as its
 * own girth gives them and as tall, the rows each half a fan over the one under it, the one under in front; painted point by point (four
 * samples a pixel: its edges smooth), its fans two indigos, deep and middling, each with three cream rings and a cream rim. u round it
 * (0.75 the middle of its face to the street, reading left to right; 0.25 its face to the shop), v from its top down
 */
const FISH_TOP_TEX = (() => {
  const W = 1024, H = 512, FANS = 10
  // (how far along the paper from its top each pixel row's middle is, by its arc: a table; and its girth there)
  const S = new Float64Array(H + 1)
  for (let y = 1; y <= H; y++) {
    const f = topAngle((y - 0.5) / H)
    S[y] = S[y - 1] + (2 * TOP_PHI / H) * Math.hypot(TOP_A * Math.sin(f), TOP_B * Math.cos(f))
  }
  const sAt = (v: number) => { const y = Math.min(H, Math.max(0, v * H)), i = Math.min(H - 1, Math.floor(y)); return S[i] + (S[i + 1] - S[i]) * (y - i) }
  /** where down it (v) it's `s` along its paper from its top: the table read back */
  const vAt = (s: number) => {
    let lo = 0, hi = H
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m }
    return (lo + Math.min(1, Math.max(0, (s - S[lo]) / (S[hi] - S[lo] || 1)))) / H
  }
  const girth = (v: number) => 2 * Math.PI * TOP_A * Math.cos(topAngle(v))
  // (the rows of fans, from its foot up: the lowest's middle at its paper's foot (the cap takes the half under it), each next one half its
  // own fan's height over; the last the one whose tops reach 0.645 of the way down: the band's scalloped top)
  const rows: { s: number; r: number }[] = []
  for (let v = 1; rows.length < 12;) {
    const s = sAt(v), r = girth(v) / (2 * FANS)
    rows.push({ s, r })
    if (s - r <= sAt(0.645)) break
    // (the next row's middle: half its own fan up, its fan its own girth's)
    let up = v
    for (let k = 0; k < 6; k++) up = vAt(s - girth(up) / (4 * FANS))
    v = up
  }
  const TOP_ROW = rows.length - 1
  // (the band painted once into its own canvas, clear where there are no waves; drawn onto the paper each time it's painted)
  let band: HTMLCanvasElement | null = null
  const paintBand = () => {
    const y0 = Math.max(0, Math.floor(vAt(rows[TOP_ROW].s - rows[TOP_ROW].r) * H) - 2)
    const c = document.createElement('canvas')
    c.width = W; c.height = H
    const g = c.getContext('2d')!
    const im = g.createImageData(W, H - y0)
    const deep = [26, 40, 88], mid = [70, 98, 166], line = [242, 238, 226]
    const col = [0, 0, 0]
    for (let y = y0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let rr = 0, gg = 0, bb = 0, a = 0
        for (let sy = 0; sy < 2; sy++) {
          const v = (y + 0.25 + 0.5 * sy) / H, s = sAt(v), round = girth(v)
          for (let sx = 0; sx < 2; sx++) {
            const u = (x + 0.25 + 0.5 * sx) / W
            // (the front row first: the first fan the point is in is the one it shows)
            let hit = false
            for (let j = 0; j <= TOP_ROW && !hit; j++) {
              const row = rows[j], ds = s - row.s
              if (ds < -row.r || ds > row.r) continue
              // (the top row's fans centred on its face to the street and to the shop (under the letters); each row half a fan along)
              const p = (u - 0.75) * FANS - 0.5 * ((TOP_ROW - j) % 2), k = Math.round(p)
              const q = Math.hypot(((p - k) / FANS) * round, ds) / row.r
              if (q >= 1) continue
              hit = true
              const tone = ((k % 3) + 3 + j) % 3 === 0 ? mid : deep
              const ring = q > 0.9 || Math.abs(q - 0.27) < 0.04 || Math.abs(q - 0.48) < 0.04 || Math.abs(q - 0.69) < 0.04
              const c0 = ring ? line : tone
              col[0] = c0[0]; col[1] = c0[1]; col[2] = c0[2]
            }
            if (hit) { rr += col[0]; gg += col[1]; bb += col[2]; a++ }
          }
        }
        const i = ((y - y0) * W + x) * 4
        if (a) { im.data[i] = rr / a; im.data[i + 1] = gg / a; im.data[i + 2] = bb / a; im.data[i + 3] = (255 * a) / 4 }
      }
    }
    g.putImageData(im, 0, y0)
    return c
  }
  const tex = signTexture(W, H, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, H)
    grad.addColorStop(0, '#c9b58e'); grad.addColorStop(0.3, '#f6ecd4'); grad.addColorStop(0.5, '#fff8e8'); grad.addColorStop(0.7, '#f6ecd4'); grad.addColorStop(1, '#c9b58e')
    g.fillStyle = grad
    g.fillRect(0, 0, W, H)
    // (the double line under its top cap)
    g.fillStyle = '#26386f'
    g.fillRect(0, H * 0.1, W, 5)
    g.fillRect(0, H * 0.1 + 11, W, 2.5)
    band ??= paintBand()
    g.drawImage(band, 0, 0)
    // (its ribs, and its paper's gores)
    for (let y = 8; y < H; y += 21) { g.fillStyle = 'rgba(120,90,50,0.22)'; g.fillRect(0, y, W, 3.2) }
    g.fillStyle = 'rgba(120,90,50,0.12)'
    for (let x = 0; x < W; x += 128) g.fillRect(x, 0, 1.5, H)
    // (焼魚 on its face to the street and its face to the shop, over the waves)
    for (const cx of [W * 0.75, W * 0.25]) {
      g.save()
      g.translate(cx, H * 0.375)
      g.scale(0.7, 1)
      brushText(g, '焼', -88, 0, 168, { fill: '#140a06', shadow: 'rgba(255,200,120,0.3)' })
      brushText(g, '魚', 88, 0, 168, { fill: '#140a06', shadow: 'rgba(255,200,120,0.3)' })
      g.restore()
    }
  })
  if (tex) { tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4 }
  return tex
})()
/** a soft round glow, warm white, for round the lit papers (tinted pale blue round the fish) */
const FISH_GLOW = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,236,200,0.7)'); grad.addColorStop(0.4, 'rgba(255,220,170,0.22)'); grad.addColorStop(1, 'rgba(255,210,160,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
})()
/** (item 1590) the fish lantern's looks: its indigo paper and its fins', lit by the door's switch (fishLight), its iron, and the pale blue
 * glow round it; (item 1648) the round lantern's over it: its paper, lit with the fish's (their program the same), its black-lacquered
 * caps (their program the iron's) and its warm glow */
const FISH_MATS = {
  body: paperMat(FISH_LANTERN_TEX?.bodyTex ?? null),
  fin: paperMat(FISH_LANTERN_TEX?.finTex ?? null, true),
  top: paperMat(FISH_TOP_TEX),
  iron: new THREE.MeshToonMaterial({ color: '#2a2622' }),
  lacquer: new THREE.MeshToonMaterial({ color: '#16110e' }),
  glow: new THREE.SpriteMaterial({ map: FISH_GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    opacity: 0.35, color: '#bcd0ff' }),
  topGlow: new THREE.SpriteMaterial({ map: FISH_GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    opacity: 0.55 }),
}
/** how lit it is (0 out .. 1 lit: -1 not yet known, as it's put up it's at once its switch's way), going to its switch's way over some
 * 0.4 s, as a flame's lit or put out; and the frame (its clock's time) that was last worked out for: worked out once a frame */
const FISH_LIT = { k: -1, at: -1 }
const fishLit = () => Math.max(0, FISH_LIT.k)
const fishLight = (t: number, dt: number) => {
  if (FISH_LIT.at === t) return
  FISH_LIT.at = t
  const on = getLights().door ? 1 : 0
  FISH_LIT.k = FISH_LIT.k < 0 ? on : FISH_LIT.k + (on - FISH_LIT.k) * Math.min(1, tick(dt) * 7)
  const k = FISH_LIT.k, flame = 0.92 + 0.05 * Math.sin(t * 2.3) + 0.03 * Math.sin(t * 6.1 + 0.7)
  paperColour(FISH_MATS.body, k, flame, '#fff4dc')
  paperColour(FISH_MATS.fin, k, flame, '#fff4dc')
  paperColour(FISH_MATS.top, k, flame, '#fff4dc')
  FISH_MATS.glow.opacity = 0.35 * k
  FISH_MATS.topGlow.opacity = 0.55 * k
}
/** (item 1622) a part of the fish that bends: its own copy of its shape (the loaded model's left as made), its points and normals as made,
 * and for a fin how far out from its root each point is (its picture's u: 0 at the root .. 1 at the edge) */
type FishBend = { geo: THREE.BufferGeometry; pos: THREE.BufferAttribute; nrm: THREE.BufferAttribute; base: Float32Array; baseN: Float32Array; edge: Float32Array | null }
const fishBend = (geo: THREE.BufferGeometry, fin: boolean): FishBend => {
  const pos = geo.attributes.position as THREE.BufferAttribute, nrm = geo.attributes.normal as THREE.BufferAttribute
  const uv = geo.attributes.uv as THREE.BufferAttribute | undefined
  const edge = fin && uv ? Float32Array.from({ length: uv.count }, (_, i) => uv.getX(i)) : null
  // (its sphere grown by the most it can be carried: never culled as it bends out past it; its box measured again as it bends (bendFish),
  // for what points at it, and as it is at rest for the editor's piece, measured before it sways)
  geo.computeBoundingSphere()
  if (geo.boundingSphere) geo.boundingSphere.radius += FISH_REACH
  return { geo, pos, nrm, base: Float32Array.from(pos.array as ArrayLike<number>), baseN: Float32Array.from(nrm.array as ArrayLike<number>), edge }
}
/** its parts bent to `p` (game/world/fishSway): each point carried sideways and up by its paper's wave where it is along the fish, a fin's
 * moved along its own face by its flutter too; the normals turned with the paper's slopes there (the toon's light edge and the ink line's
 * push go with it). `w` the wave at a point, made once */
const bendFish = (bends: FishBend[], p: FishPose, w: FishWave) => {
  for (const b of bends) {
    const a = b.pos.array as Float32Array, na = b.nrm.array as Float32Array, { base, baseN, edge } = b
    for (let i = 0, n = b.pos.count; i < n; i++) {
      const j = 3 * i, x = base[j], nx = baseN[j], ny = baseN[j + 1], nz = baseN[j + 2]
      fishWave(x, p, w)
      const f = edge ? flapAt(x, edge[i], p) : 0
      a[j] = base[j] + nx * f
      a[j + 1] = base[j + 1] + ny * f + w.up
      a[j + 2] = base[j + 2] + nz * f + w.side
      // (turned about the upright by the sideways slope, then about z by the upward one)
      const cs = 1 / Math.sqrt(1 + w.sideSlope * w.sideSlope), cu = 1 / Math.sqrt(1 + w.upSlope * w.upSlope)
      const mx = (nx - nz * w.sideSlope) * cs
      na[j] = (mx - ny * w.upSlope) * cu
      na[j + 1] = (ny + mx * w.upSlope) * cu
      na[j + 2] = (nz + nx * w.sideSlope) * cs
    }
    b.pos.needsUpdate = true
    b.nrm.needsUpdate = true
    b.geo.computeBoundingBox()
  }
}
/** (its paper bent only while it's in view, as the door's bamboo's is: its sphere, in its own frame) */
const FISH_FRUSTUM = new THREE.Frustum(), FISH_PROJ = new THREE.Matrix4(), FISH_SPHERE = new THREE.Sphere()
/**
 * The fish lantern at the way in (the owner's, after their photograph of one: blender/fishlantern.py): a round paper lantern on its ring
 * from an eye screwed up into the eave's middle rafter (item 1648: back, as it was before item 1590, its waves new; item 1713's red one hung
 * on the loop at its foot till item 1748 hung the fish there in its place), and under it, from its own eye on a chain of two links (FISH_FROM), a paper fish
 * hung level by its back, its indigo washi printed with white blossoms, gold-ringed eyes, ribbed fins and its tail fanned out
 * upright, both lit from within; their glows breathe like the flame in them. (Item 1622, the owner's 「它需要有飄動感」) it floats in the
 * street's air (game/world/fishSway): turned this way and that on its chain, swung and rocked a touch, its paper rippling down it from its
 * head to its tail as a koinobori's does, its fins fluttering; with the noren's gusts, and more as the rain comes (`rain`: guestbar/
 * shopFront's RAIN_NOW, handed down by the way in: shopFront takes its paper's colour from here). (Item 1648) the round lantern swings on
 * its ring a little and slowly in the same gusts, carrying the red one (lanternPose: STACK_NOW hands it on). Its paper and fins
 * bent on their own copies of their shapes each frame it's in view (no program of its own, as the door's bamboo), out of the room's merge
 * (noWorld); the glows round the lantern and the fish's middle, swinging with them.
 */
export function FishLantern({ rain }: { rain?: { k: number } }) {
  const gltf = useGLTF(FISH_LANTERN_URL) as unknown as { scene: THREE.Group }
  const root = useRef<THREE.Group>(null)
  /** (item 1648) the round lantern on its ring, about its eye; the fish on its chain, about its own */
  const swing = useRef<THREE.Group>(null)
  const hang = useRef<THREE.Group>(null)
  // (item 1712: its flame's glow and soft star to the eye, swinging with it)
  const flareAt = useRef<THREE.Object3D>(null)
  useFlare(flareAt, FLARE.fish, fishLit)
  // (item 1648: the round lantern over it, its warm paper lit with the fish)
  const topFlareAt = useRef<THREE.Object3D>(null)
  useFlare(topFlareAt, FLARE.top, fishLit)
  /** (item 1311) when it starts to sway (its clock's time): not till it's shown. Its piece is turned and sized about the middle of its box
   * (Movable, a hanging one's), measured as it's put up and kept out of sight till then: taken with it hanging straight, the same every time;
   * taken wherever its sway was, the lantern and its arm came up as much as a centimetre off from one load to the next */
  const swayFrom = useRef(-1)
  const pose = useMemo(() => fishPoseNew(), [])
  const held = useMemo(() => lanternPoseNew(), [])
  const wave = useMemo(() => fishWaveNew(), [])
  const fish = useMemo(() => {
    // (its shapes the loaded model's but for what bends, the paper and the fins: their own copies; its looks the shared ones)
    const r = gltf.scene.clone(true)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const name = (m.material as THREE.Material).name
      m.material = name === 'FishLanternPaper' ? FISH_MATS.body : name === 'FishLanternFinPaper' ? FISH_MATS.fin
        : name === 'FishLanternTopPaper' ? FISH_MATS.top : name === 'FishLanternLacquer' ? FISH_MATS.lacquer : FISH_MATS.iron
      m.castShadow = false
      if (/Paper/.test(name)) m.receiveShadow = false
      if (/Body|Fins/.test(m.name)) m.geometry = m.geometry.clone()
    })
    // (no ink line round the round lantern's black caps, its eye and its rings: lost in their black, a draw for nothing)
    inkModel(r, (m) => /Fins|Chain|Caps/.test(m.name), { width: 0.0015, weld: true })
    // (what bends: the paper, its ink line (its own welded shape, made from the paper's copy) and the fins)
    const bends: FishBend[] = []
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.userData.noWorld = true
      if (/Body|Fins/.test(m.name)) bends.push(fishBend(m.geometry, /Fins/.test(m.name)))
      else if (m.userData.inked && m.parent && /Body/.test(m.parent.name)) bends.push(fishBend(m.geometry, false))
    })
    // (all of it in one sphere, in its own frame, for the test whether it's in view)
    const box = new THREE.Box3()
    for (const b of bends) { b.geo.computeBoundingBox(); if (b.geo.boundingBox) box.union(b.geo.boundingBox) }
    const sphere = box.getBoundingSphere(new THREE.Sphere())
    sphere.radius += FISH_REACH
    // (item 1648: the round lantern's paper and caps (with the paper's ink line) out of the fish's, to swing on its ring over it)
    const lantern = new THREE.Group()
    for (const name of ['FishLanternTopPaper', 'FishLanternCaps']) {
      const o = r.getObjectByName(name)
      if (o) lantern.add(o)
    }
    return { model: r, lantern, bends, sphere }
  }, [gltf])
  // (its shapes' own copies let go as it goes: the paper's, the fins', the paper's ink line's)
  useEffect(() => () => { for (const b of fish.bends) b.geo.dispose() }, [fish])
  useFrame(({ clock, camera }, dt) => {
    const t = clock.elapsedTime
    fishLight(t, dt)
    const h = hang.current
    if (!h) return
    if (swayFrom.current < 0 && root.current) {
      let shown = true
      for (let o: THREE.Object3D | null = root.current; o; o = o.parent) if (!o.visible) { shown = false; break }
      if (shown) swayFrom.current = t + 0.5
    }
    if (swayFrom.current < 0 || t < swayFrom.current) return
    const u = Math.min(1, (t - swayFrom.current) / 2), sway = u * u * (3 - 2 * u)
    // (item 1686: turned more on its chain, its fins fluttering harder, in a typhoon's gusts; item 1648: the round lanterns lean more too)
    fishPose(t, rain ? rain.k : 0, pose, WIND_NOW.gust)
    lanternPose(t, rain ? rain.k : 0, held, WIND_NOW.gust)
    // (the round lantern on its ring, about its eye, the red one under it with it (and on its own ring a little more); the fish on its chain)
    swing.current?.rotation.set(held.lean * sway, 0, held.tip * sway)
    h.rotation.set(-pose.swing * sway, pose.yaw * sway, pose.pitch * sway, 'YXZ')
    // (its paper bent only while it's in view: back in view, at once where the time has it)
    FISH_PROJ.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    FISH_FRUSTUM.setFromProjectionMatrix(FISH_PROJ)
    if (!FISH_FRUSTUM.intersectsSphere(FISH_SPHERE.copy(fish.sphere).applyMatrix4(fish.model.matrixWorld))) return
    pose.wave *= sway
    pose.flap *= sway
    bendFish(fish.bends, pose, wave)
  })
  return (
    <group ref={root}>
      <group ref={swing} position-y={HANG.lantern}>
        <group position-y={-HANG.lantern}>
          <primitive object={fish.lantern} />
          {/* (its warm glow round the round lantern) */}
          <sprite position-y={HANG.lanternMid} scale={[0.62, 0.55, 1]} material={FISH_MATS.topGlow} raycast={NO_RAY} />
          {/* (item 1712's halo and star on it too, as on the fish and the red lantern under it) */}
          <object3D ref={topFlareAt} position-y={HANG.lanternMid} />
          {/* (item 1748: the fish on the loop at its foot, swinging with it) */}
          <group position={FISH_FROM}>
            <group ref={hang}>
              <primitive object={fish.model} />
              {/* (its glow round the fish's middle, pale blue through the indigo, long as it lies) */}
              <sprite position={[-0.02, HANG.body, 0]} scale={[0.95, 0.5, 1]} material={FISH_MATS.glow} raycast={NO_RAY} />
              <object3D ref={flareAt} position={[-0.02, HANG.body, 0]} />
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}
