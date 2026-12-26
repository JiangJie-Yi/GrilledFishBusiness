import * as THREE from 'three'
import { replaces } from '@/scene/kit/hot'
import { lift, mergedAway, mergeState } from '@/scene/render/worldMerge'
import { tapSound } from './tapSound'

/**
 * The "you're pointing at this" glow for anything that can be clicked or carried: while the pointer is over it, the object
 * (every mesh under it) is lifted in brightness and given a warm glow. Each mesh gets copies of its materials for the
 * duration, so something that shares a material with others lights alone; the originals are put back when the pointer leaves.
 */
const GLOW = new THREE.Color('#ff9a40')
const WAS = new WeakMap<THREE.Mesh, THREE.Material | THREE.Material[]>()
const LIT = new Set<THREE.Object3D>()

/** `k`: how much of the glow (a thing's own `userData.glowK`, 1 if not said): less on one whose picture has to be read under the pointer or
 * whose colours are what it is (item 1874: the meters' dials, item 1879: the iron-bound chest, all one flat yellow at the whole of it) */
function brighten(m: THREE.Material, k: number): THREE.Material {
  // (item 1955: and a material's own: the plates' white porcelain, at the whole of it, was all one flat yellow, its painting gone, wherever it was pointed at)
  k *= (m.userData.glowK as number | undefined) ?? 1
  const c = m.clone()
  // (a material whose shader's been changed (cut to a round window, the figures' airbrushing) keeps the change in its glowing copy: a copy
  // doesn't carry it, and the round window's shoji, lit, showed where it had slid into the wall)
  c.onBeforeCompile = m.onBeforeCompile
  c.customProgramCacheKey = m.customProgramCacheKey
  const mm = c as THREE.MeshToonMaterial & THREE.MeshBasicMaterial
  if ('emissive' in c) {
    // (lit materials: a warm emissive, and the colour itself a little lighter)
    mm.emissive = GLOW.clone()
    // (more on a physically lit one: dark wood under the room's light hardly shows a little). From a full emissive at least, whatever it
    // was: one lit a little from within already (the fridge's bottles and their labels, at a tenth to a third) glowed far less than the rest
    // of the room under the pointer (the owner's, 2026-11-10: a bottle's glow should be everything else's)
    mm.emissiveIntensity = Math.max(mm.emissiveIntensity ?? 0, 1) + ((c as THREE.MeshStandardMaterial).isMeshStandardMaterial ? 0.5 : 0.32)
    mm.emissiveIntensity *= k
    if (mm.color) mm.color = mm.color.clone().multiplyScalar(1.04)
  } else if (mm.color) {
    // (unlit ones, which have no emissive: the colour lifted and warmed)
    mm.color = mm.color.clone().lerp(GLOW, 0.14 * k).multiplyScalar(1 + 0.12 * k)
  }
  return c
}

/** a mesh's own material, as it is when it isn't lit by the pointer (a copy of something made while it's pointed at takes this, not the
 * glowing one: the sponge taken up in hand came out lit white, item 458) */
export const restingMaterial = (m: THREE.Mesh) => WAS.get(m) ?? m.material

/** while edit mode is on, nothing in the room lights up under the pointer (edit.ts sets it). `carry`: while the owner's carried (items 1103,
 * 1104, staff/Boss.tsx sets it), nothing under the pointer lights up either (the pointer's through him on what's behind: the till's drawer,
 * its keys, lit as he went over them), only where he'd be put down (dropGlow); nothing's named but that (hoverTip's dropTip) */
export const HOVER = { paused: false, carry: false }

/** anything lit by the pointer just now (the room's merge (scene/WorldBatch) isn't made while it is: it would take in a glowing copy) */
export const anyLit = () => LIT.size > 0

export function glowOn(root: THREE.Object3D | null | undefined) {
  if (!root || LIT.has(root) || HOVER.paused || HOVER.carry) return
  lightUp(root)
}
/** (items 1103, 1104) what's lit as where the one carried would be put down just now (a waiting bench, the till and the seat he'd take) */
let dropLit: THREE.Object3D[] = []
/** (items 1103, 1104, the owner's 「老闆也可以拖至收銀台，且會發亮。」「候位長椅也要可以發亮。」) where the one carried would be put down, lit
 * as the pointer lights what it's over, and nothing else: the last ones put out; none, none lit */
export function dropGlow(roots: readonly THREE.Object3D[]) {
  for (const r of dropLit) if (!roots.includes(r)) glowOff(r)
  dropLit = [...roots]
  if (!HOVER.paused) for (const r of dropLit) if (!LIT.has(r)) lightUp(r)
}
function lightUp(root: THREE.Object3D) {
  LIT.add(root)
  const k = (root.userData.glowK as number | undefined) ?? 1
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || !m.material || WAS.has(m)) return
    // (drawn as part of the room's merge (item 367): taken out of it while it's lit, drawn by itself in its glowing copy)
    if (mergedAway(m)) lift(m, true)
    // (the ink outlines, drawn inside out, stay as they were)
    const mats = ([] as THREE.Material[]).concat(m.material)
    if (mats.every((x) => x.side === THREE.BackSide)) return
    WAS.set(m, m.material)
    m.material = Array.isArray(m.material) ? m.material.map((x) => brighten(x, k)) : brighten(m.material, k)
  })
}

export function glowOff(root: THREE.Object3D | null | undefined) {
  if (!root || !LIT.has(root)) return
  LIT.delete(root)
  root.traverse((o) => {
    const m = o as THREE.Mesh
    const was = WAS.get(m)
    if (!was) return
    const now = ([] as THREE.Material[]).concat(m.material)
    for (const x of now) x.dispose()
    m.material = was
    WAS.delete(m)
    // (back into the room's merge, if it was taken out of it to be lit)
    if (mergeState(m)) lift(m, false)
  })
}

/** the one thing lit by the pointer just now (moving to another puts the last one out) */
let current: THREE.Object3D | null = null
export function glowOnly(root: THREE.Object3D | null | undefined) {
  if (root === current) return
  glowOff(current)
  current = root ?? null
  glowOn(current)
}
/**
 * Pressed (item 320, the owner's: 「整體的回饋感需要提升」: 點 3D 物件時的小反應): what's lit under the pointer flashes brighter a moment, its
 * glow up and easing back over a fifth of a second, and a soft tick's heard; nothing moved (what's clicked is often moved by its own
 * frame's code, and would fight a press)
 */
const FLASH_MS = 220
let flashAt = -1
const FLASHED = new Map<THREE.Material, number>()
function flashStep() {
  const k = (performance.now() - flashAt) / FLASH_MS
  for (const [m, base] of FLASHED) (m as THREE.MeshToonMaterial).emissiveIntensity = base + 1.1 * Math.max(0, 1 - k) ** 2
  if (k < 1) requestAnimationFrame(flashStep)
  else FLASHED.clear()
}
function flash() {
  if (!LIT.size || HOVER.paused) return
  for (const root of LIT) root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || !WAS.has(m)) return
    for (const x of ([] as THREE.Material[]).concat(m.material)) if ('emissiveIntensity' in x && !FLASHED.has(x)) FLASHED.set(x, (x as THREE.MeshToonMaterial).emissiveIntensity)
  })
  const was = flashAt
  flashAt = performance.now()
  if (performance.now() - was >= FLASH_MS) requestAnimationFrame(flashStep)
  tapSound('thing')
}
if (typeof window !== 'undefined') {
  const down = (e: PointerEvent) => { if (e.button === 0 && (e.target as Element | null)?.tagName === 'CANVAS') flash() }
  window.addEventListener('pointerdown', down, { passive: true })
  replaces(import.meta.hot, () => window.removeEventListener('pointerdown', down))
}

/** the pointer has left this one: put it out, and only it (what's lit now may be something else, lit since, that stays lit) */
export function glowLeave(root: THREE.Object3D | null | undefined) {
  if (!root) return
  if (root === current) glowOnly(null)
  else glowOff(root)
}
