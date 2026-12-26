// The fire's own sound, made on the spot with WebAudio (no recordings), its loudness set each frame by game/fireSound: the charcoal's
// crackle (now and then a sharp pop, between them a soft hiss of embers) and, with food over it, the fat: (item 1934, the owner's 「烤東西滋滋作響的
// 聲音也是」) its bubbles bursting on the food's skin, coming and going in gusts (foodWave's crackling), a drop of it falling on the coals now and then
// and hissing away (滋——), a spit of it. That was a bed of bright noise, as steady as a radio between stations, little bursts of the same on it. It
// starts with the first sound the player allows (a click), comes from where the fire is, and quietens while the view is somewhere else in the shop
// (`near` 0..1).

import { replaces } from '@/scene/kit/hot'
import { sharedAudio } from '@/scene/interact/sfx'
import { crackling, dropOf, FOOD_RATE, startTakes, takeOf } from './foodTakes'
import { spitWave } from './foodWave'

let ac: AudioContext | null = null
let out: GainNode | null = null
let side: StereoPannerNode | null = null
let hiss: GainNode | null = null
let sizzle: GainNode | null = null
/** the crackling's heads going (heads()) */
let going = false
/** its loops (the fire's two, the room's murmur's six), stopped when a hot update swaps this module for a new copy */
const loops: AudioBufferSourceNode[] = []
let popAt = 0
let spitAt = 0
let dropAt = 1
const level = { crackle: 0, sizzle: 0, near: 1 }

function noiseLoop(a: AudioContext, seconds: number, shape: (i: number, n: number) => number) {
  const n = Math.floor(a.sampleRate * seconds)
  const b = a.createBuffer(1, n, a.sampleRate)
  const d = b.getChannelData(0)
  let last = 0
  for (let i = 0; i < n; i++) { last = last * 0.4 + (Math.random() * 2 - 1) * 0.6; d[i] = last * shape(i, n) }
  const s = a.createBufferSource()
  s.buffer = b
  s.loop = true
  return s
}

function start() {
  if (ac) return
  try {
    // (the game's one context (item 576))
    ac = sharedAudio()
    out = ac.createGain()
    out.gain.value = 0
    side = ac.createStereoPanner()
    out.connect(side).connect(ac.destination)
    // (the embers' hiss: soft, low)
    const h = noiseLoop(ac, 2.3, () => 1)
    const hf = ac.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 1400
    hiss = ac.createGain(); hiss.gain.value = 0
    h.connect(hf).connect(hiss).connect(out)
    h.start()
    loops.push(h)
    // (the fat: worked out from now on, a little at a time; its heads go once it's ready)
    sizzle = ac.createGain(); sizzle.gain.value = 0
    sizzle.connect(out)
    startTakes(ac)
  } catch {
    ac = null
  }
}
// (the browser lets sound start only after the player does something)
if (typeof window !== 'undefined') {
  const go = () => { start(); if (ac?.state === 'suspended') void ac.resume() }
  window.addEventListener('pointerdown', go)
  window.addEventListener('keydown', go)
  // (let go of when a hot update swaps this module for a new copy, and its sound with it: the old copy's fire went on hissing at its last
  // loudness under the new one's. Its loops stopped and its outputs (the fire's, the murmur's) let go, not the context: every sound's (item
  // 576; the Tester's: at first only the fire's were, and the murmur's six voices went on under the new copy's, doubled))
  replaces(import.meta.hot, () => {
    window.removeEventListener('pointerdown', go); window.removeEventListener('keydown', go)
    for (const s of loops) { try { s.stop() } catch { /* (already stopped) */ } }
    side?.disconnect()
    crowd?.disconnect()
  })
}

/**
 * A burst's noise, falling away fast, for a length (to 5 ms): a few of each made as they're first wanted, then one of them picked at random
 * (item 374: a buffer of fresh noise made for every pop and every spit, several a second with the fire up and food over it, was 14 MB of
 * garbage every 30 s). Each still sounds its own: its pitch, its loudness and its filter are new each time.
 */
const BURSTS = new Map<number, AudioBuffer[]>()
const BURST_WAYS = 3
function burstNoise(a: AudioContext, len: number) {
  const key = Math.max(1, Math.round(len * 200))
  let list = BURSTS.get(key)
  if (!list) BURSTS.set(key, (list = []))
  if (list.length >= BURST_WAYS) return list[Math.floor(Math.random() * list.length)]
  const n = Math.floor((a.sampleRate * key) / 200)
  const b = a.createBuffer(1, n, a.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.15))
  list.push(b)
  return b
}

/** a sharp little sound: a charcoal pop (low, woody) or a spit of fat (high, quick) */
function burst(freq: number, q: number, len: number, gain: number) {
  if (!ac || !out) return
  const s = ac.createBufferSource()
  s.buffer = burstNoise(ac, len)
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q
  const g = ac.createGain(); g.gain.value = gain
  s.connect(f).connect(g).connect(out)
  s.start()
}

/** (item 1943) a stick of charcoal just caught: a sharp, dry little snap off it, over whatever the fire's doing */
export function coalCatch() {
  burst(1300 + Math.random() * 1700, 2.6, 0.02 + Math.random() * 0.02, 0.3 + Math.random() * 0.25)
}

/** (item 1934) the one stretch of crackling, two heads going round it at paces of their own, half of it apart: it's never heard coming round */
const HEADS = [[1, 0], [0.84, 3.4]] as const
function heads() {
  const b = going ? null : crackling()
  if (!ac || !sizzle || !b) return
  going = true
  for (const [pace, from] of HEADS) {
    const s = ac.createBufferSource()
    s.buffer = b; s.loop = true; s.playbackRate.value = pace
    s.connect(sizzle)
    s.start(0, from)
    loops.push(s)
  }
}
/** one take of a thing on the fire: a drop hissing on the coals, a spit of fat */
function once(b: AudioBuffer | null, gain: number, pace: number) {
  if (!ac || !out || !b) return
  const s = ac.createBufferSource(), g = ac.createGain()
  s.buffer = b; s.playbackRate.value = pace
  g.gain.value = gain
  s.connect(g).connect(out)
  s.start()
}

/** set the fire's sound this frame (crackle and sizzle 0..1 from game/fireSound; `near`: how much of it carries to where the view is; `pan`: which side
 * the fire is, -1..1) */
export function fireAmbience(crackle: number, sizz: number, near: number, dt: number, pan = 0) {
  level.crackle = crackle
  level.sizzle = sizz
  level.near = near
  if (!ac || !out || !hiss || !sizzle || ac.state !== 'running') return
  const t = ac.currentTime
  out.gain.setTargetAtTime(0.5 * near, t, 0.3)
  hiss.gain.setTargetAtTime(0.06 * crackle, t, 0.4)
  sizzle.gain.setTargetAtTime(0.44 * sizz, t, 0.25)
  side?.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, pan)), t, 0.15)
  if (sizz > 0.02) heads()
  // (pops: more often the hotter it burns)
  popAt -= dt
  if (crackle > 0 && popAt <= 0) {
    burst(700 + Math.random() * 1600, 2.5, 0.025 + Math.random() * 0.03, 0.25 + Math.random() * 0.35 * crackle)
    popAt = (0.25 + Math.random() * 1.6) / (0.3 + crackle)
  }
  // (spits of fat, with food on; and a drop of it on the coals, more of them the more there is)
  spitAt -= dt
  dropAt -= dt
  if (sizz > 0.02 && spitAt <= 0) {
    const big = Math.random()
    once(takeOf(ac, 'spit', 6, () => spitWave(FOOD_RATE, Math.random)), 0.06 + 0.2 * big * big * (0.4 + 0.6 * sizz), 0.8 + 0.5 * Math.random())
    spitAt = (0.15 + Math.random() * 1.1) / (0.3 + sizz)
  }
  if (sizz > 0.02 && dropAt <= 0) {
    once(dropOf(Math.random() < 0.3 ? 'big' : 'small'), (0.3 + 0.4 * Math.random()) * (0.5 + 0.5 * sizz), 0.82 + 0.4 * Math.random())
    dropAt = (0.5 + Math.random() * 2) / (0.3 + sizz)
  }
}

// ---- the room's murmur while it's open: a few soft voices, each breathy noise through two speech formants, its loudness rising and falling
// in syllables and phrases, panned about the room; together, with game/fireSound's murmur, a busy hum that grows as the bar fills
type Voice = { g: GainNode; f1: BiquadFilterNode; f2: BiquadFilterNode; phase: number; rate: number; pause: number; pitch: number }
let crowd: GainNode | null = null
const voices: Voice[] = []
function startCrowd() {
  if (!ac || !out || crowd) return
  crowd = ac.createGain()
  crowd.gain.value = 0
  crowd.connect(ac.destination)
  for (let k = 0; k < 6; k++) {
    const src = noiseLoop(ac, 2 + k * 0.37, () => 1)
    const f1 = ac.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 6
    const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 8
    const g = ac.createGain(); g.gain.value = 0
    const pan = ac.createStereoPanner(); pan.pan.value = -0.8 + (1.6 * k) / 5
    const mix = ac.createGain(); mix.gain.value = 1
    src.connect(f1).connect(mix)
    src.connect(f2).connect(mix)
    mix.connect(g).connect(pan).connect(crowd)
    src.start()
    loops.push(src)
    voices.push({ g, f1, f2, phase: Math.random() * 10, rate: 4 + Math.random() * 2.5, pause: 0, pitch: k % 2 ? 1.25 : 0.9 })
  }
}

/** set the room's murmur this frame (0..1 from game/fireSound's murmur; `near` as for the fire) */
export function crowdAmbience(level: number, near: number, dt: number) {
  if (!ac || ac.state !== 'running') return
  startCrowd()
  if (!crowd) return
  const t = ac.currentTime
  crowd.gain.setTargetAtTime(0.22 * level * (0.5 + 0.5 * near), t, 0.6)
  // (how many voices are talking just now: more with more people; each speaks in phrases, a pause between)
  const talking = Math.round(level * voices.length)
  voices.forEach((v, k) => {
    v.phase += dt * v.rate
    v.pause -= dt
    if (v.pause < -2 - Math.random() * 3) v.pause = 0.6 + Math.random() * 2
    const speaking = k < talking && v.pause < 0
    // (syllables: a rounded pulse a few times a second, the vowel's formants moving as it goes)
    const syl = Math.max(0, Math.sin(v.phase * Math.PI)) ** 2
    v.g.gain.setTargetAtTime(speaking ? 0.6 * syl : 0, t, 0.03)
    const vowel = (Math.sin(v.phase * 0.7) + 1) / 2
    v.f1.frequency.setTargetAtTime((350 + 450 * vowel) * v.pitch, t, 0.05)
    v.f2.frequency.setTargetAtTime((900 + 1300 * (1 - vowel)) * v.pitch, t, 0.05)
  })
}
