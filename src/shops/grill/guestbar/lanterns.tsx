import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { NO_RAY } from '@/scene/interact/pickable'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { StaticBatch } from '@/scene/render/StaticBatch'
import { unlitShade } from '@/game/world/roomLights'
import { inkModel } from '@/scene/render/inkHull'
import type { nameOver } from '@/shops/grill/bar'
import { getLights } from '@/scene/render/lightsStore'
import { tick } from '@/scene/kit/speed'
import { panelTex } from './decorTex'
import { wetTile } from './wetTiles'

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
export const norenBreeze = (t: number, i: number) => {
  const tt = t - i * 0.35
  const swell = 0.55 + 0.45 * Math.sin(tt * 0.29 + 0.8) * Math.sin(tt * 0.47 + 2.1)
  return swell * (0.6 * Math.sin(tt * 1.13) + 0.3 * Math.sin(tt * 2.37 + 1.4) + 0.2 * Math.sin(tt * 3.9 + i))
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
 * wanted the toon's edge on it). Its colour white, its picture's own. (The fish lanterns' since item 1590: the door's paper lanterns gone)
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
 * (item 1590, the owner's 「燈籠都拿掉，除了魚燈改放中間，然後另外把魚加到門兩旁」, his picture of a shrine's two big lanterns each under a small
 * roof of its own beside it) the fish lanterns at the way in, three of one model (blender/fishlantern.py: the fish alone, the round 焼魚
 * lantern it hung under gone with the door's other lanterns): their places in the way in's frame (look-door: x along the front, + toward the
 * north wall; z out to the street), each the top of the ring it hangs by, and their size and turn.
 * - the middle one under the swept-up eave, in the doorway's middle where the big red lantern hung (its cord's top there): its ring screwed
 *   up into the middle rafter's underside (blender/facade.py: that rafter at x -0.117, 3.5 cm wide, its underside 1.861 at z 0.64);
 * - one either side of the doorway, as far from its middle (-0.12) as the north one hung (item 1311's place, measured
 *   tests/e2e/_fishframe1311.mjs: its ring at x 0.896, z 0.550), past the eave's ends (-0.95, 0.716; their end boards 1.4 cm more), on an
 *   arm out of the head beam's end, each under a little roof of its own standing on the arm (blender/fishroof.py)
 * Their size the north one's (0.85 ROOM_K, and the owner's 1.15 on that); each turned a quarter, its flank to the street (the owner's, the
 * north one's turn), the middle one as the north one was, the two either side mirrored: the tops of their heads, their eyes, to the doorway.
 */
export const FISH_MID: [number, number, number] = [-0.12, 1.861, 0.64]
export const FISH_SIDE = { out: 1.016, z: 0.55 }
export const FISH_K = 0.85 * 0.75 * 1.15
/** the side ones' arms (as the north one's was, item 1311): level, their tops 1.762 (their feet just over the north wall's top, 1.725, as
 * it was), out of the head beam's end (blender/facade.py's beam: x -0.964 to 0.73, z 0.2 to 0.34, 1.704 to 1.819 up; item 1592: out to the
 * front's two ends, flush with its end boards' faces, where its south end had stopped 5 cm past the post, -0.87) at the middle of its
 * depth, slantwise to over the ring, 2.2 cm on past it and 4.8 cm on into the beam; 3.3 high, 3.7 wide */
export const ARM = { top: 1.762, h: 0.033, w: 0.0367, tip: 0.022, into: 0.048, beamZ: 0.27, beamEnd: { [-1]: -0.964, 1: 0.73 } as Record<number, number> }
const FISH_LANTERN_URL = import.meta.env.BASE_URL + 'models/fishLantern.glb'
useGLTF.preload(FISH_LANTERN_URL)

/** the fish's radius down its length (t 0 its head's top, 1 the root of its tail), as blender/fishlantern.py turns it: to paint its flowers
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
/** the fish lantern's pictures, painted once: the fish's indigo washi, lit from within (brightest down the middle of its front and back, darker
 * to its sides and ends, mottled as dyed paper is), printed with white blossoms of four and five petals, its eyes gold-ringed; its fins and
 * tail ribbed, indigo at the root going pale to a scalloped edge (cut out: alphaTest). u round the fish reads left to right from its front,
 * 0.75 the middle of its front; v from its head down */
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
  const EYES: [number, number][] = [[1 - 35 / 360, 0.1], [1 - 145 / 360, 0.1]]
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
/** (item 1590) the fish lanterns' looks, one set for all three: their indigo paper and their fins', lit together by the door's switch
 * (fishLight), their iron, and the pale blue glow round each */
const FISH_MATS = {
  body: paperMat(FISH_LANTERN_TEX?.bodyTex ?? null),
  fin: paperMat(FISH_LANTERN_TEX?.finTex ?? null, true),
  iron: new THREE.MeshToonMaterial({ color: '#2a2622' }),
  glow: new THREE.SpriteMaterial({ map: FISH_GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    opacity: 0.35, color: '#bcd0ff' }),
}
/** how lit they are (0 out .. 1 lit: -1 not yet known, as they're put up it's at once their switch's way), going to their switch's way over
 * some 0.4 s, as a flame's lit or put out; and the frame (its clock's time) that was last worked out for: each one's frame asks, the first of
 * a frame works it out for all three */
const FISH_LIT = { k: -1, at: -1 }
const fishLight = (t: number, dt: number) => {
  if (FISH_LIT.at === t) return
  FISH_LIT.at = t
  const on = getLights().door ? 1 : 0
  FISH_LIT.k = FISH_LIT.k < 0 ? on : FISH_LIT.k + (on - FISH_LIT.k) * Math.min(1, tick(dt) * 7)
  const k = FISH_LIT.k, flame = 0.92 + 0.05 * Math.sin(t * 2.3) + 0.03 * Math.sin(t * 6.1 + 0.7)
  paperColour(FISH_MATS.body, k, flame, '#fff4dc')
  paperColour(FISH_MATS.fin, k, flame, '#fff4dc')
  FISH_MATS.glow.opacity = 0.35 * k
}
/**
 * A fish lantern at the way in (the owner's, after their photograph of one: blender/fishlantern.py): a paper fish hung head up from an eye
 * screwed into what it hangs from, on a short chain, its indigo washi printed with white blossoms, gold-ringed eyes, ribbed fins spread out
 * on either side and its tail fanned at the foot, lit from within. It sways a touch from its eye, the fish on its chain a moment behind;
 * its glow breathes like the flame in it. `phase`: where in its sway it is, so the three don't swing as one.
 */
export function FishLantern({ phase = 0 }: { phase?: number }) {
  const gltf = useGLTF(FISH_LANTERN_URL) as unknown as { scene: THREE.Group }
  const hang = useRef<THREE.Group>(null)
  /** (item 1311) when it starts to sway (its clock's time): not till it's shown. Its piece is turned and sized about the middle of its box
   * (Movable, a hanging one's), measured as it's put up and kept out of sight till then: taken with it hanging straight, the same every time;
   * taken wherever its sway was, the lantern and its arm came up as much as a centimetre off from one load to the next */
  const swayFrom = useRef(-1)
  const { model, fish } = useMemo(() => {
    // (its shapes the loaded model's, shared by all three; their looks the three's own, shared too)
    const r = gltf.scene.clone(true)
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const name = (m.material as THREE.Material).name
      m.material = name === 'FishLanternPaper' ? FISH_MATS.body : name === 'FishLanternFinPaper' ? FISH_MATS.fin : FISH_MATS.iron
      m.castShadow = false
      if (/Paper/.test(name)) m.receiveShadow = false
    })
    inkModel(r, (m) => /Fins|Chain/.test(m.name), { width: 0.0015, weld: true })
    // (the fish and its fins on a pivot at its head, where the chain holds it, to swing a little after the chain)
    const body = r.getObjectByName('FishLanternBody') as THREE.Mesh | undefined
    const fins = r.getObjectByName('FishLanternFins')
    const fish = new THREE.Group()
    if (body && fins) {
      body.geometry.computeBoundingBox()
      const head = body.geometry.boundingBox!.max.y
      fish.position.y = head
      const holder = body.parent ?? r
      holder.add(fish)
      for (const o of [body, fins]) { fish.add(o); o.position.y -= head }
    }
    return { model: r, fish }
  }, [gltf])
  const root = useRef<THREE.Group>(null)
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    fishLight(t, dt)
    if (swayFrom.current < 0 && root.current) {
      let shown = true
      for (let o: THREE.Object3D | null = root.current; o; o = o.parent) if (!o.visible) { shown = false; break }
      if (shown) swayFrom.current = t + 0.5
    }
    const u = swayFrom.current < 0 ? 0 : Math.min(1, Math.max(0, (t - swayFrom.current) / 2)), sway = u * u * (3 - 2 * u)
    const a = t + phase * 1.7
    if (hang.current) { hang.current.rotation.z = Math.sin(a * 0.8) * 0.025 * sway; hang.current.rotation.x = Math.sin(a * 0.55 + 1) * 0.015 * sway }
    fish.rotation.z = Math.sin(a * 0.8 - 0.7) * 0.045 * sway
  })
  return (
    <group ref={root}>
      <group ref={hang}>
        <primitive object={model} />
        {/* (its glow round the fish's middle, pale blue through the indigo; the warm one round the round lantern gone with it) */}
        <sprite position-y={-0.36} scale={[0.5, 0.95, 1]} material={FISH_MATS.glow} raycast={NO_RAY} />
      </group>
    </group>
  )
}

const FISH_ROOF_URL = import.meta.env.BASE_URL + 'models/fishRoof.glb'
useGLTF.preload(FISH_ROOF_URL)
/** the little roofs' looks as the front's are (shopFront's FacadeModel: toon, their pictures and the tiles' normal map), one each for both
 * roofs, by the model's material: the tiles' and the timber's (the arms the timber's too); the tiles darker wet with the front's (item 1611:
 * wetTiles) */
const FISH_ROOF_MATS = new Map<string, THREE.MeshToonMaterial>()
const fishRoofMat = (src: THREE.MeshStandardMaterial) => {
  let m = FISH_ROOF_MATS.get(src.name)
  if (!m) {
    m = new THREE.MeshToonMaterial({ color: '#ffffff', map: src.map ?? null, normalMap: src.normalMap ?? null })
    if (src.normalMap) m.normalScale.copy(src.normalScale)
    m.name = src.name
    FISH_ROOF_MATS.set(src.name, m)
    if (/Tiles/.test(src.name)) wetTile(m)
  }
  return m
}
/** a side fish lantern's arm and little roof, still: drawn as one (StaticBatch), the arm's timber with the roof's. `side` -1 the till's
 * side of the doorway, 1 the north wall's; in its own frame, its origin the arm's top over the ring */
function FishRoofAndArm({ side }: { side: -1 | 1 }) {
  const gltf = useGLTF(FISH_ROOF_URL) as unknown as { scene: THREE.Group }
  const { roof, wood } = useMemo(() => {
    const r = gltf.scene.clone(true)
    let wood: THREE.MeshToonMaterial | null = null
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const t = fishRoofMat(m.material as THREE.MeshStandardMaterial)
      m.material = t
      if (/Wood/.test(t.name)) wood = t
    })
    // (lined as the front's eave is: its tiles' edge, not the timber)
    inkModel(r, (m) => !/Tiles/.test(m.name), { width: 0.0015, weld: true })
    return { roof: r, wood: wood as THREE.MeshToonMaterial | null }
  }, [gltf])
  // (the arm: from 2.2 cm past the ring back along the line to the middle of the beam's end, and 4.8 cm on into it)
  const x = -0.12 + side * FISH_SIDE.out
  const dx = ARM.beamEnd[side] - x, dz = ARM.beamZ - FISH_SIDE.z, run = Math.hypot(dx, dz)
  const mid = (run + ARM.into - ARM.tip) / 2
  return (
    <StaticBatch>
      <primitive object={roof} />
      <mesh position={[dx / run * mid, -ARM.h / 2, dz / run * mid]} rotation-y={Math.atan2(-dz, dx)} material={wood ?? undefined}>
        <boxGeometry args={[run + ARM.into + ARM.tip, ARM.h, ARM.w]} />
      </mesh>
    </StaticBatch>
  )
}
/**
 * (item 1590) a fish lantern either side of the doorway (`side` -1 the till's side, 1 the north wall's): out past the eave's end, on an arm
 * out of the head beam's end, a little gabled roof standing on the arm over it (blender/fishroof.py), the fish hung from an eye screwed up
 * into the arm's underside. In the way in's frame; `says`, what it says when pointed at; `children` in the little roof's own frame (item
 * 1611: the rain running down it, roofRain's FishRoofRain)
 */
export function FishLanternSide({ side, says, children }: { side: -1 | 1; says: ReturnType<typeof nameOver>; children?: ReactNode }) {
  return (
    <group position={[-0.12 + side * FISH_SIDE.out, ARM.top, FISH_SIDE.z]}>
      <FishRoofAndArm side={side} />
      {children}
      <group position-y={-ARM.h} rotation-y={-side * Math.PI / 2} scale={FISH_K} {...says}><FishLantern phase={side} /></group>
    </group>
  )
}
