import * as THREE from 'three'
import type { CrewEmote } from '@/game/staff/crewMood'
import { ZZ_ALL, zzAt, zzLife, type Zz } from '@/game/staff/zzChain'
import { warmLater } from '@/scene/render/Prewarm'
import { puffBurst } from './angerPuffs'
import { MARK_SHARE, OVERHEAD_MARKS } from './overheadMarks'

/**
 * What the staff feel, over their heads (item 381, the owner's 「員工也得有情緒」; game/crewMood says what): drawn emotes, each a sticker, bold
 * and simple to read from across the room (item 379: chunky, a thick white edge, a dark line, a strong colour): a "!" startled, the anger
 * mark (four veins), blush lines shy, a sparkle glad, the gloom lines worn out, a sweat drop pressed, a note humming, z's dozing (item
 * 1551; three rising small to big, none over another, item 1612). Not characters (the owner's rule 13): shapes (the Zs drawn as outlines, as the rest). Sprites facing the camera, over everything as an emote is (depthTest off, as the customers' anger mark, item
 * 347); one material each for the shop, made at load, their one program with them (warmLater).
 */
type Kind = Exclude<CrewEmote, 'none'>
const N = 128
const INK = '#2a1d16'
function sticker(draw: (g: CanvasRenderingContext2D) => void, fill: string) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = N
  const g = c.getContext('2d')!
  g.lineJoin = g.lineCap = 'round'
  // (the thick white edge, the colour, the dark line: drawn three times over the one path)
  for (const [w, mode, col] of [[16, 'stroke', '#ffffff'], [0, 'fill', fill], [3.5, 'stroke', INK]] as const) {
    g.beginPath()
    draw(g)
    if (mode === 'fill') { g.fillStyle = col; g.fill() } else { g.strokeStyle = col; g.lineWidth = w; g.stroke() }
  }
  return g
}
const done = (g: CanvasRenderingContext2D | null) => {
  if (!g) return null
  const t = new THREE.CanvasTexture(g.canvas)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
/** lines (open strokes, not filled): the white edge, the colour, a dark core of none (they're thin) */
function lines(paths: (g: CanvasRenderingContext2D) => void, col: string, w: number) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = N
  const g = c.getContext('2d')!
  g.lineJoin = g.lineCap = 'round'
  for (const [lw, s] of [[w + 10, '#ffffff'], [w + 3, INK], [w, col]] as const) {
    g.beginPath()
    paths(g)
    g.strokeStyle = s
    g.lineWidth = lw
    g.stroke()
  }
  return g
}
/** (item 1551) a Z's outline in an 80 by 90 box, at (x, y), `k` times its size: the bars and the stroke between them as one shape */
const Z_PTS = [[0, 0], [80, 0], [80, 17], [27, 73], [80, 73], [80, 90], [0, 90], [0, 73], [53, 17], [0, 17]] as const
const zAt = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => {
  Z_PTS.forEach(([px, py], i) => (i ? g.lineTo(x + px * k, y + py * k) : g.moveTo(x + px * k, y + py * k)))
  g.closePath()
}
const DOZE_BLUE = '#5b8def'
const TEX: Record<Kind, THREE.Texture | null> = {
  // (startled: a tapering bar and its dot)
  alarm: done(sticker((g) => {
    g.moveTo(49, 14); g.lineTo(79, 14); g.lineTo(72, 82); g.lineTo(56, 82); g.closePath()
    g.moveTo(78, 104); g.arc(64, 104, 14, 0, Math.PI * 2)
  }, '#ff5233')),
  // (cross: four red veins bulging toward a middle, mirrored (never turning one way round: it read as a 卍, item 347))
  anger: done(lines((g) => {
    for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const) {
      const cx = 64 + sx * 33, cy = 64 + sy * 33
      const a0 = Math.atan2(0, -sx), a1 = Math.atan2(-sy, 0)
      const d = ((a1 - a0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI
      g.moveTo(cx + 27 * Math.cos(a0 + d * 0.1), cy + 27 * Math.sin(a0 + d * 0.1))
      g.arc(cx, cy, 27, a0 + d * 0.1, a0 + d * 0.9, d < 0)
    }
  }, '#e8303d', 12)),
  // (shy: three short slanted blush lines)
  shy: done(lines((g) => { for (let i = 0; i < 3; i++) { g.moveTo(30 + i * 28, 96); g.lineTo(46 + i * 28, 40) } }, '#ff6f9e', 10)),
  // (glad: a four-pointed star, its sides curved in)
  sparkle: done(sticker((g) => {
    const c = 64, R = 56, r = 11
    g.moveTo(c, c - R)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 - Math.PI / 2, b = a + Math.PI / 2
      g.quadraticCurveTo(c + r * Math.cos(a + Math.PI / 4), c + r * Math.sin(a + Math.PI / 4), c + R * Math.cos(b), c + R * Math.sin(b))
    }
    g.closePath()
  }, '#ffd23a')),
  // (worn out: three wavering lines hanging down, どよーん)
  gloom: done(lines((g) => {
    for (const x0 of [34, 64, 94]) {
      g.moveTo(x0, 16)
      for (let y = 16; y <= 110; y += 4) g.lineTo(x0 + Math.sin((y - 16) / 13) * 7, y)
    }
  }, '#6a62a8', 9)),
  // (pressed: a drop of sweat, a highlight on it)
  sweat: done((() => {
    const g = sticker((q) => {
      q.moveTo(64, 12)
      q.bezierCurveTo(76, 38, 98, 56, 98, 80)
      q.arc(64, 80, 34, 0, Math.PI, false)
      q.bezierCurveTo(30, 56, 52, 38, 64, 12)
    }, '#52b5ff')
    if (g) { g.beginPath(); g.ellipse(51, 76, 7, 12, 0.35, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill() }
    return g
  })()),
  // (humming: an eighth note)
  note: done(sticker((g) => {
    g.ellipse(50, 96, 22, 15, -0.38, 0, Math.PI * 2)
    g.moveTo(67, 92); g.lineTo(67, 18); g.lineTo(77, 18)
    g.quadraticCurveTo(80, 40, 102, 50); g.quadraticCurveTo(84, 48, 77, 36); g.lineTo(77, 92); g.closePath()
  }, '#7a3fb0')),
  // (dozing, item 1551: a sleepy blue; item 1612 (the owner's 「這Zz看起來有重疊」, the big Z's corner on the little z's): three, small to big,
  // rising to the right, each clear of the next (their white edges' boxes 2 px apart), as they rise over the head (game/staff/zzChain).
  // Only the game's guide shows this one: over a head they're three stickers of their own (ZZ_MAT))
  // (item 1960: sweet on somebody, a heart)
  heart: done((() => {
    const g = sticker((q) => { q.moveTo(64, 112); q.bezierCurveTo(26, 84, 12, 62, 14, 42); q.bezierCurveTo(17, 14, 52, 10, 64, 38); q.bezierCurveTo(76, 10, 111, 14, 114, 42); q.bezierCurveTo(116, 62, 102, 84, 64, 112); q.closePath() }, '#f2618e')
    if (g) { g.beginPath(); g.ellipse(38, 41, 8, 11, 0.6, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill() }
    return g
  })()),
  doze: done(sticker((g) => { zAt(g, 10, 94.6, 0.26); zAt(g, 49, 73, 0.36); zAt(g, 78, 10, 0.5) }, DOZE_BLUE)),
}
const MAT = Object.fromEntries((Object.keys(TEX) as Kind[]).map((k) => [k, new THREE.SpriteMaterial({ map: TEX[k], transparent: true, depthWrite: false, depthTest: false })])) as Record<Kind, THREE.SpriteMaterial>
/**
 * (item 1081, the owner's 「這個線條要會動」 over the gloom lines and 疲勞中: the whole picture only swayed, the lines themselves still) the gloom
 * lines' waves running down them, a flip book: GLOOM_FRAMES drawings of the three lines, each a step further along its wave, the three in
 * step, all one way (item 1087, the owner's 「要同個方向」: a little out of step, they swung every which way); the sprite given the next in
 * turn (GLOOM_FPS), nothing drawn again as it shows, one program (the sprites' own) for all of them
 */
const GLOOM_FRAMES = 8, GLOOM_FPS = 10
const GLOOM_MAT = Array.from({ length: GLOOM_FRAMES }, (_, i) => new THREE.SpriteMaterial({
  map: done(lines((g) => {
    for (const x0 of [34, 64, 94]) {
      const ph = (i / GLOOM_FRAMES) * Math.PI * 2
      g.moveTo(x0 + Math.sin(-ph) * 7, 16)
      for (let y = 16; y <= 110; y += 4) g.lineTo(x0 + Math.sin((y - 16) / 13 - ph) * 7, y)
    }
  }, '#6a62a8', 9)),
  transparent: true, depthWrite: false, depthTest: false,
}))
/** (item 1551) the little z's rising off one dozing, one after another (a single z, its own sticker) */
const ZZ_MAT = new THREE.SpriteMaterial({ map: done(sticker((g) => zAt(g, 16, 10, 1.2), DOZE_BLUE)), transparent: true, depthWrite: false, depthTest: false })
/** (item 1612) and as each fades away at the top, ZZ_FADES steps of it (the same picture, less of it each): each z its own as it goes, a
 * material at a time (the sprites' one program, nothing made as they show) */
const ZZ_FADES = 8
const ZZ_FADE = Array.from({ length: ZZ_FADES }, (_, i) => (i === ZZ_FADES - 1 ? ZZ_MAT : new THREE.SpriteMaterial({ map: ZZ_MAT.map, transparent: true, depthWrite: false, depthTest: false, opacity: (i + 1) / ZZ_FADES })))
/** (item 1612) the sticker sprite while the Zz shows: not drawn, only the room the three take (game/staff/zzChain's ZZ_ALL) among the marks
 * the page's bubbles and badges keep clear of (StaffWords' marksOnPage), one still box for them (the three on the move, a badge kept clear
 * of each in turn would hop about after them) */
const ZZ_ROOM = new THREE.SpriteMaterial({ visible: false })
/** (item 1612) the room's camera (StaffFigure sets it each frame): the Zz laid out in its picture's plane, its right and up. None yet, the
 * figure's own (as item 1551's) */
export const EMOTE_VIEW: { cam: THREE.Camera | null } = { cam: null }
const ZZ_INV = new THREE.Matrix4(), ZZ_RIGHT = new THREE.Vector3(), ZZ_UP = new THREE.Vector3(), ZZ: Zz = { x: 0, y: 0, size: 0, fade: 0 }
const ZZ_HEAD = new THREE.Vector3(), ZZ_M = new THREE.Vector3(), ZZ_SCALE = new THREE.Vector3()
const shownUp = (o: THREE.Object3D | null) => {
  for (; o; o = o.parent) if (!o.visible) return false
  return true
}
/**
 * (item 1612, 「不蓋住別人頭上的符號」) which side of the head the Zz rises on: the camera's right if it's clear there of the other marks over
 * heads (OVERHEAD_MARKS: the others' emotes, a customer's anger mark), else its left if that is, else as it was (`cur`). Each box in the
 * camera's view over its depth (sprites face the camera: as they're drawn); the Zz's the room its three take (ZZ_ALL) off the head's top of
 * `g` at `s` its size (the group's own units)
 */
function zzSideClear(g: THREE.Object3D, cam: THREE.Camera, top: number, s: number, own: THREE.Object3D, cur: number) {
  ZZ_HEAD.set(0, top, 0).applyMatrix4(g.matrixWorld).applyMatrix4(cam.matrixWorldInverse)
  const d = -ZZ_HEAD.z
  if (d < 0.05) return cur
  const k = (s * ZZ_SCALE.setFromMatrixScale(g.matrixWorld).x) / d, x0 = ZZ_HEAD.x / d, y0 = ZZ_HEAD.y / d
  const b = y0 + ZZ_ALL.b * k, t = y0 + ZZ_ALL.t * k
  let hitR = false, hitL = false
  for (const m of OVERHEAD_MARKS) {
    if (m === own || !m.parent || !shownUp(m)) continue
    ZZ_M.setFromMatrixPosition(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse)
    const md = -ZZ_M.z
    if (md < 0.05) continue
    ZZ_SCALE.setFromMatrixScale(m.matrixWorld)
    const hx = (ZZ_SCALE.x * MARK_SHARE) / 2 / md, hy = (ZZ_SCALE.y * MARK_SHARE) / 2 / md, mx = ZZ_M.x / md, my = ZZ_M.y / md
    if (hx <= 0 || my + hy < b || my - hy > t) continue
    if (mx + hx > x0 + ZZ_ALL.l * k && mx - hx < x0 + ZZ_ALL.r * k) hitR = true
    if (mx + hx > x0 - ZZ_ALL.r * k && mx - hx < x0 - ZZ_ALL.l * k) hitL = true
  }
  return !hitR ? 1 : !hitL ? -1 : cur
}
// (steam off the top when cross: bursts of cartoon puffs, a customer's alike (scene/angerPuffs, item 534); they were soft white dots)
if (typeof document !== 'undefined') { const g = new THREE.Group(); g.add(new THREE.Sprite(MAT.alarm)); warmLater(g) }

/** an emote's way of popping up: from nothing, past its size, back (s since it began) */
const pop = (s: number) => (s >= 0.32 ? 1 : s <= 0 ? 0 : 1 + 2.4 * Math.pow(s / 0.32 - 1, 3) + 1.4 * Math.pow(s / 0.32 - 1, 2))

/** (item 1221: `main`, the sticker showing, among the marks the page's bubbles keep clear of: scene/people/overheadMarks) */
export type Emote = { g: THREE.Group; main: THREE.Sprite; update: (t: number, e: CrewEmote, level: number) => void }

/** (item 388) an emote's sticker as a picture for a page (the game's guide shows each by what it means, as it is over their heads): its
 * data URL; none drawn (no page), '' */
export function emotePicture(kind: Exclude<CrewEmote, 'none'>): string {
  const c = TEX[kind]?.image as HTMLCanvasElement | undefined
  try { return c?.toDataURL() ?? '' } catch { return '' }
}

/**
 * One figure's emotes, over a head whose top is `top` up in its own frame (and `side` out to its side for those beside the head): the one
 * showing now and its little bits (the sweat flying off, the sparkles round, the steam). `update` each frame: what shows (game/crewMood's
 * emote), how strongly (0..1), the time (s)
 */
export function makeEmote(top: number, side: number, size = top * 0.24): Emote {
  const g = new THREE.Group()
  g.name = 'crew-emote'
  const main = new THREE.Sprite(MAT.alarm)
  main.renderOrder = 21
  const bits = [0, 1, 2].map(() => { const s = new THREE.Sprite(MAT.sweat); s.renderOrder = 21; return s })
  // (the steam's puffs, from just over the head's top, as big and as far as a customer's for an emote this size)
  const steam = puffBurst(7, top + 0.02, size / 0.3, size / 0.3)
  g.add(main, ...bits, ...steam.sprites)
  g.visible = false
  let was: CrewEmote = 'none', since = 0, goneAt = -1
  /** (item 1612) the Zz: the side each z was born on (1 the camera's right, -1 its left), each one's last time along its life, the side clear now */
  const zzSide = [1, 1, 1], zzQ = [-1, -1, -1]
  let zzWant = 1
  /** the one on the sprite (kept as it shrinks away) */
  let cur: Kind = 'alarm'
  const update = (t: number, e: CrewEmote, level: number) => {
    if (e !== was) {
      // (gone: a moment shrinking away, the last one kept on the sprite)
      if (e === 'none') goneAt = t
      else { since = t; goneAt = -1; cur = e; main.material = MAT[e]; zzQ.fill(-1) }
      was = e
    }
    const k = e === 'none' ? Math.max(0, 1 - (t - goneAt) / 0.15) : pop(t - since)
    g.visible = k > 0.01
    if (cur !== 'anger' || !g.visible) steam.update(t, false, 0)
    if (!g.visible) return
    const s = size * (0.85 + 0.15 * level) * k
    for (const b of bits) b.visible = false
    switch (cur) {
      case 'alarm':
        // (over the head, a quick shake as it pops)
        main.position.set(Math.sin(t * 40) * 0.012 * Math.max(0, 1 - (t - since) * 2), top + size * 0.75, 0)
        main.scale.setScalar(s * 1.1)
        break
      case 'anger': {
        // (at the head's top corner, throbbing, swelling up to each burst of steam and giving as it goes; the steam bursting off the top
        // (scene/angerPuffs), more and oftener as it's stronger)
        steam.update(t, level > 0.5 && k >= 1, Math.min(1, Math.max(0, (level - 0.5) / 0.5)))
        const beat = Math.max(0, Math.sin(t * 8))
        main.position.set(side, top - size * 0.1, 0)
        main.scale.setScalar(s * (1 + 0.12 * beat + 0.22 * steam.windUp(t) - 0.1 * steam.give(t)))
        break
      }
      case 'shy':
        // (on the cheek's side, a little pulse)
        main.position.set(side * 0.9, top - size * 0.95, 0)
        main.scale.setScalar(s * (0.9 + 0.08 * Math.sin(t * 5)))
        break
      case 'sparkle':
        // (a star by the head, two smaller twinkling round it in turn)
        main.position.set(side, top + size * 0.15, 0)
        main.scale.setScalar(s * (0.85 + 0.2 * Math.max(0, Math.sin(t * 6))))
        bits.slice(0, 2).forEach((b, i) => {
          b.material = MAT.sparkle
          const q = (t * 1.3 + i * 0.5) % 1
          b.visible = k >= 1
          b.position.set(-side * (0.55 + 0.3 * i), top + size * (0.5 - 0.6 * i), 0)
          b.scale.setScalar(size * 0.55 * Math.sin(Math.PI * q))
        })
        break
      case 'heart': {
        // (item 1960: one off the top of the head, rising, swaying a little as it goes, and another after it, smaller; each born small and gone at the top)
        const beat = 1 + 0.07 * Math.max(0, Math.sin(t * 7))
        main.position.set(side * 0.25 + 0.02 * Math.sin(t * 2.2), top + size * 0.55, 0)
        main.scale.setScalar(s * 0.95 * beat)
        bits.slice(0, 2).forEach((b, i) => {
          const q = ((t - since) * 0.62 + i * 0.5) % 1
          b.material = MAT.heart
          b.visible = k >= 1 && t - since > i * 0.8
          b.position.set((i ? -1 : 1) * side * (0.55 + 0.2 * q) + 0.03 * Math.sin(q * 9 + i * 2), top + size * (0.1 + 1.5 * q), 0)
          b.scale.setScalar(size * 0.5 * Math.min(1, q * 5) * Math.min(1, (1 - q) * 4))
        })
        break
      }
      case 'gloom':
        // (hanging over the head, swaying slowly, drooping; its lines' waves running down them, a drawing at a time (item 1081))
        main.material = GLOOM_MAT[Math.floor(t * GLOOM_FPS) % GLOOM_FRAMES]
        main.position.set(Math.sin(t * 1.6) * 0.015, top + size * 0.55 - 0.02 * Math.sin(t * 1.1), 0)
        main.scale.set(s * 1.15, s * (1 + 0.06 * Math.sin(t * 2.2)), 1)
        break
      case 'sweat': {
        // (a drop on the head's side, sliding a little; more flying off as they're pressed harder, out and falling)
        main.position.set(side, top - size * 0.2 - 0.025 * ((t * 0.8) % 1), 0)
        main.scale.setScalar(s * 0.85)
        const n = level > 0.8 ? 3 : level > 0.6 ? 2 : 1
        bits.forEach((b, i) => {
          b.material = MAT.sweat
          if (i >= n || k < 1) return
          const q = (t * 1.6 + i / n) % 1
          const dir = i % 2 ? -1 : 1
          b.visible = true
          b.position.set(dir * (side * 0.6 + 0.25 * q), top + 0.04 + 0.16 * q - 0.42 * q * q, 0)
          b.scale.setScalar(size * 0.5 * (1 - 0.6 * q))
        })
        break
      }
      case 'note': {
        // (rising from over the head and swaying, again and again)
        const q = (t * 0.8) % 1
        main.position.set(side * 0.4 + Math.sin(q * Math.PI * 2) * 0.05, top + size * (0.3 + 0.9 * q), 0)
        main.scale.setScalar(s * Math.min(1, 4 * (1 - q)) * Math.min(1, q * 6 + 0.2))
        break
      }
      case 'doze': {
        // (item 1551: z's rising off the head's top. Item 1612, the owner's 「這Zz看起來有重疊」: three, one after another, each born small just
        // off the head's top to the right, drifting up and out as it grows and fading at the top as the next is born under it, never one over
        // another (game/staff/zzChain); in the picture's plane, the camera's right and up taken into this group's frame, so it's the same
        // whichever way they face (in the figure's own frame they rose out to its side: turned side on, the three stood in one column))
        const cam = EMOTE_VIEW.cam
        if (cam) {
          ZZ_INV.copy(g.matrixWorld).invert()
          ZZ_RIGHT.setFromMatrixColumn(cam.matrixWorld, 0).transformDirection(ZZ_INV)
          ZZ_UP.setFromMatrixColumn(cam.matrixWorld, 1).transformDirection(ZZ_INV)
        } else { ZZ_RIGHT.set(1, 0, 0); ZZ_UP.set(0, 1, 0) }
        // (and clear of the others' marks over their heads (「不蓋住別人頭上的符號」): each z born on the side of the head that's clear then
        // (zzSideClear), kept on it as it rises (none jumps across); the next ones on the other side if it changes)
        if (cam) zzWant = zzSideClear(g, cam, top, size * k, main, zzWant)
        let onR = false, onL = false
        bits.forEach((b, i) => {
          const q = zzLife(t - since, i)
          if (q < 0) return
          if (zzQ[i] < 0 || q < zzQ[i]) zzSide[i] = zzWant
          zzQ[i] = q
          zzAt(q, ZZ)
          b.visible = ZZ.size > 0.01 && ZZ.fade > 0.5 / ZZ_FADES
          b.material = ZZ_FADE[Math.min(ZZ_FADES - 1, Math.max(0, Math.round(ZZ.fade * ZZ_FADES) - 1))]
          b.position.set(0, top, 0).addScaledVector(ZZ_RIGHT, ZZ.x * size * zzSide[i]).addScaledVector(ZZ_UP, ZZ.y * size)
          // (the whole of it popping up as they nod off and gone as they come to, k)
          b.scale.setScalar(ZZ.size * size * k)
          if (b.visible) { if (zzSide[i] > 0) onR = true; else onL = true }
        })
        // (the room the three take, for the page: the box round them (on both sides of the head while they change sides), a sticker's share
        // of the sprite as StaffWords takes it)
        const lo = onL ? -ZZ_ALL.r : ZZ_ALL.l, hi = onR || !onL ? ZZ_ALL.r : -ZZ_ALL.l
        main.material = ZZ_ROOM
        main.position.set(0, top, 0).addScaledVector(ZZ_RIGHT, ((lo + hi) / 2) * size).addScaledVector(ZZ_UP, ((ZZ_ALL.b + ZZ_ALL.t) / 2) * size)
        main.scale.set(((hi - lo) * size * k) / MARK_SHARE, ((ZZ_ALL.t - ZZ_ALL.b) * size * k) / MARK_SHARE, 1)
        break
      }
    }
  }
  return { g, main, update }
}
