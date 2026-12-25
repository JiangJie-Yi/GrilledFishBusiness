// Eating, heard: (item 1933, the owner's 「吃東西的聲音不太像，包含一些細節咀嚼之類的」) a mouthful's own sounds as it's eaten (game/guests/chew's beats: the
// bite, each chew after it, the swallow), the owner's as he tastes and the customers' at the bar, by what's between the teeth (foodWave). It was one
// crunch and one munch for whatever was eaten, the owner's only; a customer's dish went without a sound. And his gulp of a drink, and the pan's
// and the fryer's sizzle.

import * as THREE from 'three'
import { replaces } from '@/scene/kit/hot'
import { gate, heard, inView, sharedAudio } from '@/scene/interact/sfx'
import type { Beat, Bite } from '@/game/guests/chew'
import { biteWave, chewWave, slurpWave, swallowWave } from './foodWave'
import { crackling, FOOD_RATE, startTakes, takeOf } from './foodTakes'
import { noiseBuffer } from './noiseBank'

let ac: AudioContext | null = null
function ctx() {
  if (ac) return ac.state === 'running' ? ac : null
  // (the game's one context (item 576))
  try { ac = sharedAudio() } catch { ac = null }
  if (ac?.state === 'suspended') void ac.resume()
  return ac?.state === 'running' ? ac : null
}
if (typeof window !== 'undefined') {
  const go = () => { const a = ac ?? ctx(); if (a?.state === 'suspended') void a.resume() }
  window.addEventListener('pointerdown', go)
  // (let go of when a hot update swaps this module for a new copy: not the context, every sound's)
  replaces(import.meta.hot, () => { window.removeEventListener('pointerdown', go) })
}

/** a burst of noise shaped by `shape` (0 to 1 through it); `pool`: a gulp's fizz, heard over and over, made a few ways and then one of those picked
 * each time (noiseBank.ts, item 1345), its pitch and loudness each time's own */
function noise(a: AudioContext, seconds: number, shape: (t: number) => number, smooth: number, pool?: { key: string; ways: number }) {
  const s = a.createBufferSource()
  s.buffer = noiseBuffer(a, seconds, shape, smooth, pool)
  return s
}

/** a take of a beat of a mouthful: four ways a bite, three each of the first chew, the second and the ones after them (its crunch less each time) */
const takeFor = (a: AudioContext, b: Beat, feel: Bite) => {
  if (b.is === 'swallow') return takeOf(a, 'swallow', 4, () => swallowWave(FOOD_RATE, Math.random))
  if (b.is === 'bite') return takeOf(a, `bite-${feel}`, 4, () => biteWave(FOOD_RATE, feel, Math.random))
  const k = Math.min(2, b.k)
  return takeOf(a, `chew-${feel}-${k}`, 3, () => chewWave(FOOD_RATE, feel, k === 2 ? 3 : k, Math.random))
}
/** `low`: how high a voice it is (game/guests/gulp's GULPER: a child's over 1): their swallow by all of it, their teeth by a part */
function play(a: AudioContext, buffer: AudioBuffer, loud: number, pan: number, rate: number) {
  const s = a.createBufferSource(), g = a.createGain(), p = a.createStereoPanner()
  s.buffer = buffer
  s.playbackRate.value = rate * (0.92 + Math.random() * 0.16)
  g.gain.value = loud * (0.85 + Math.random() * 0.3)
  p.pan.value = pan
  s.connect(g).connect(p).connect(a.destination)
  s.start()
}
/** how loud the owner's is, tasting, and a customer's, right by the ear; and how far off a customer's is still heard (the world's units: the views by the bar
 * have them 5 to 7 off, the fire's 11 to 15; not from the whole shop's, 47). (At 0.36 and 13 a customer's was lost in the shop's own murmur from the
 * nearest view of them, 0 to 10 dB over it in one band of four) */
const OWNER_LOUD = 0.42, GUEST_LOUD = 0.78, GUEST_REACH = 17
/** the owner tasting: a beat of his mouthful, `at` his mouth (world) */
export function tasteHeard(b: Beat, feel: Bite, at: THREE.Vector3) {
  const a = ctx(), { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('taste', 140)) return
  play(a, takeFor(a, b, feel), OWNER_LOUD * near, pan, b.is === 'swallow' ? 0.88 : 0.96)
}

/** the customers eating just now: how far each was from the ear at their last beat, and when. Only the nearest HEARD_MOST are heard: a full bar's
 * teeth all at once were a rattle, nobody's */
const EATERS = new Map<number, { far: number; ms: number }>()
const HEARD_MOST = 3, EATEN_MS = 2600
/** (in development, `__chews`: each customer's beats, how many of them were heard) */
const CHEWED = new Map<number, { beats: number; heard: number }>()
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __chews: CHEWED })
const chewed = (id: number, heard: boolean) => { const c = CHEWED.get(id) ?? { beats: 0, heard: 0 }; c.beats += heard ? 0 : 1; c.heard += heard ? 1 : 0; CHEWED.set(id, c) }
function amongNearest(id: number, far: number) {
  const now = performance.now(), mine = EATERS.get(id)
  let nearer = 0
  for (const [k, e] of EATERS) { if (now - e.ms > EATEN_MS) EATERS.delete(k); else if (k !== id && e.far < far) nearer++ }
  if (mine) { mine.far = far; mine.ms = now; EATERS.set(id, mine) } else EATERS.set(id, { far, ms: now })
  return nearer < HEARD_MOST
}
/** a customer's: a beat of theirs, `at` their mouth (world), in the view and near enough by; never closer together than a fifth of a second (the clock
 * at a run) */
export function chewHeard(id: number, b: Beat, feel: Bite, at: THREE.Vector3, low: number) {
  if (import.meta.env?.DEV) chewed(id, false)
  const a = ctx()
  if (!a || !inView(at)) return
  const { near, pan } = heard(at, GUEST_REACH)
  if (near < 0.05 || !amongNearest(id, 1 - near) || !gate(`chew-${id}`, 200)) return
  if (import.meta.env?.DEV) chewed(id, true)
  play(a, takeFor(a, b, feel), GUEST_LOUD * near, pan, b.is === 'swallow' ? low : 1 + (low - 1) * 0.4)
}
/** (item 1933) hot soup drawn in off its bowl's rim (ズズッ), `at` their lips; `big` how big a mouthful (0..1) */
export function slurpHeard(id: number, at: THREE.Vector3, low: number, big: number) {
  const a = ctx()
  if (!a || !inView(at)) return
  const { near, pan } = heard(at, GUEST_REACH)
  if (near < 0.05 || !gate(`slurp-${id}`, 600)) return
  play(a, takeOf(a, 'slurp', 4, () => slurpWave(FOOD_RATE, Math.random)), 0.34 * near * (0.55 + 0.45 * big), pan, 1 + (low - 1) * 0.4)
}

/** a gulp, the boss drinking (the owner's: 咕嚕): a low glug falling in pitch, and a little burst of the drink's bubble over it */
export function gulpSound() {
  const a = ctx()
  if (!a) return
  const t = a.currentTime
  const o = a.createOscillator()
  o.type = 'sine'
  o.frequency.setValueAtTime(240 + Math.random() * 40, t)
  o.frequency.exponentialRampToValueAtTime(95, t + 0.13)
  const k = a.createGain()
  k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(0.13, t + 0.012); k.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
  o.connect(k).connect(a.destination)
  o.start(t); o.stop(t + 0.18)
  const n = noise(a, 0.06, (x) => Math.sin(Math.PI * x), 0.55, { key: 'gulp-fizz', ways: 4 })
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 650 + Math.random() * 200; f.Q.value = 2.2
  const g = a.createGain(); g.gain.value = 0.06
  n.connect(f).connect(g).connect(a.destination)
  n.start(t + 0.05)
  // (item 1868: 嚕 after it, a bubble coming up, as the shop's: restroomSound's sipGulp)
  const r = a.createOscillator()
  r.type = 'sine'
  r.frequency.setValueAtTime(115, t + 0.1); r.frequency.exponentialRampToValueAtTime(260, t + 0.16); r.frequency.exponentialRampToValueAtTime(135, t + 0.23)
  const q = a.createGain()
  q.gain.setValueAtTime(0, t + 0.1); q.gain.linearRampToValueAtTime(0.08, t + 0.125); q.gain.exponentialRampToValueAtTime(0.0001, t + 0.24)
  r.connect(q).connect(a.destination)
  r.start(t + 0.1); r.stop(t + 0.26)
}

/** (items 461, 469) a sizzle: egg going into a hot pan, or what's let down into the fryer's oil (`deep`: lower and thicker, under the oil), loudest as it
 * goes in and settling over `seconds`; `loud` 0..1. (Item 1934: a stretch of the crackling over the coals, from anywhere in it; it was a hiss of
 * noise fading away) */
export function sizzleSound(seconds = 1.1, loud = 1, deep = false) {
  const a = ctx()
  if (!a) return
  startTakes(a)
  const b = crackling()
  if (!b) return
  const t = a.currentTime, s = a.createBufferSource(), g = a.createGain()
  s.buffer = b
  s.loop = true
  s.playbackRate.value = (deep ? 0.6 : 1) * (0.93 + Math.random() * 0.14)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.26 * loud, t + 0.03); g.gain.exponentialRampToValueAtTime(0.1 * loud, t + 0.4 * seconds)
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
  s.connect(g).connect(a.destination)
  s.start(t, Math.random() * (b.duration - 0.1)); s.stop(t + seconds + 0.02)
}
