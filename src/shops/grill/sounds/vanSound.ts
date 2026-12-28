// (item 1977) A supplier's small truck come with what was ordered (guestbar/delivery), made on the spot with WebAudio (no recordings): its little three-cylinder engine
// (a putter under a low growl, quicker as it goes faster, the tyres over it), the beeps as it backs up, its doors shut, its horn; the boxes as they're set down.
// Heard from where it is (sfx's heard), duller and quieter from inside, through the shop's front (`wall` 1).
import * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'
import { replaces } from '@/scene/kit/hot'
import type { BoxKind } from '@/game/stock/deliveries'

let ac: AudioContext | null = null
/** the game's one context, only once it's running */
function ctx() {
  try { ac ??= sharedAudio() } catch { ac = null }
  return ac?.state === 'running' ? ac : null
}
/** through the shop's front: what's left of it, and what's left of its top */
const through = (wall: number) => 1 - 0.6 * Math.min(1, Math.max(0, wall))
const dulled = (wall: number) => 1 - 0.55 * Math.min(1, Math.max(0, wall))
function noise(a: AudioContext, len: number, fall: (x: number) => number) {
  const b = a.createBuffer(1, Math.max(1, Math.round(a.sampleRate * len)), a.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * fall(i / d.length)
  const s = a.createBufferSource()
  s.buffer = b
  return s
}
function out(a: AudioContext, gain: number, pan: number) {
  const g = a.createGain(), p = a.createStereoPanner()
  g.gain.value = gain; p.pan.value = pan
  g.connect(p).connect(a.destination)
  return g
}
/** a low knock: a note dropping and dying */
function knock(a: AudioContext, to: AudioNode, t: number, from: number, down: number, len: number, gain: number) {
  const v = a.createOscillator(), g = a.createGain()
  v.type = 'sine'
  v.frequency.setValueAtTime(from, t); v.frequency.exponentialRampToValueAtTime(down, t + len)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  v.connect(g).connect(to)
  v.start(t); v.stop(t + len + 0.02)
}

/** the engine's parts, made the first time one runs and kept */
let run: { putt: OscillatorNode; growl: OscillatorNode; low: BiquadFilterNode; level: GainNode; tyres: GainNode; road: AudioBufferSourceNode; pan: StereoPannerNode } | null = null
const said = { level: 0, revs: 0 }
/** the engine as it is, each frame: `revs` 0 off, 1 ticking over, more under way; `v` how fast it's going (the floor's units a second) */
export function engineRunning(revs: number, v: number, at: THREE.Vector3, wall = 0) {
  if (revs <= 0 && said.level <= 0) return
  const a = ctx()
  if (!a) return
  const { near, pan } = heard(at), level = revs > 0 ? near * through(wall) : 0
  if (Math.abs(level - said.level) < 0.008 && Math.abs(revs - said.revs) < 0.02 && !(level === 0 && said.level > 0)) return
  said.level = level; said.revs = revs
  if (!run) {
    if (level <= 0) return
    const putt = a.createOscillator(), growl = a.createOscillator(), low = a.createBiquadFilter(), level0 = a.createGain(), tyres = a.createGain(), p = a.createStereoPanner(), g2 = a.createGain()
    putt.type = 'sawtooth'; growl.type = 'triangle'
    low.type = 'lowpass'; low.frequency.value = 240; low.Q.value = 0.9
    level0.gain.value = 0; tyres.gain.value = 0; g2.gain.value = 0.8
    putt.connect(low); growl.connect(g2).connect(low)
    low.connect(level0).connect(p)
    const n = Math.floor(a.sampleRate * 1.7), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0)
    let last = 0
    for (let i = 0; i < n; i++) { last = last * 0.82 + (Math.random() * 2 - 1) * 0.18; d[i] = last }
    const m = Math.floor(a.sampleRate * 0.05)
    for (let i = 0; i < m; i++) d[n - m + i] = d[n - m + i] * (1 - i / m) + d[i] * (i / m)
    const road = a.createBufferSource()
    road.buffer = b; road.loop = true
    road.connect(tyres).connect(p)
    p.connect(a.destination)
    putt.start(); growl.start(); road.start()
    run = { putt, growl, low, level: level0, tyres, road, pan: p }
  }
  const t = a.currentTime
  run.putt.frequency.setTargetAtTime(24 + 17 * revs, t, 0.12)
  run.growl.frequency.setTargetAtTime(49 + 35 * revs, t, 0.12)
  run.low.frequency.setTargetAtTime((190 + 130 * revs) * dulled(wall), t, 0.1)
  run.level.gain.setTargetAtTime(0.05 * level * (revs > 0 ? 0.7 + 0.3 * revs : 0), t, revs > 0 ? 0.08 : 0.12)
  run.tyres.gain.setTargetAtTime(0.11 * level * Math.min(1, v / 2.4), t, 0.1)
  run.pan.pan.setTargetAtTime(pan, t, 0.1)
}
// (let go of when a hot update swaps this module for a new copy)
replaces(import.meta.hot, () => {
  if (!run) return
  try { run.putt.stop(); run.growl.stop(); run.road.stop() } catch { /* (already stopped) */ }
  run.pan.disconnect()
  run = null
})

/** backing up: one of its beeps */
export function backingBeep(at: THREE.Vector3, wall = 0) {
  const a = ctx(), { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('van-beep', 300)) return
  const t = a.currentTime, o = out(a, 0.05 * near * through(wall), pan), v = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter()
  v.type = 'square'; v.frequency.value = 1180
  lp.type = 'lowpass'; lp.frequency.value = 2600 * dulled(wall)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.012); g.gain.setValueAtTime(0.5, t + 0.25); g.gain.linearRampToValueAtTime(0, t + 0.28)
  v.connect(lp).connect(g).connect(o)
  v.start(t); v.stop(t + 0.3)
}
/** a door of its: the cab's (`big` 0) or the box's (1), shut with a tinny slam, or its catch let go as it's opened */
export function vanDoor(shut: boolean, big: boolean, at: THREE.Vector3, wall = 0) {
  const a = ctx(), { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate(shut ? 'van-slam' : 'van-catch', 160)) return
  const t = a.currentTime, o = out(a, (shut ? 0.2 : 0.09) * near * through(wall), pan)
  const n = noise(a, shut ? 0.09 : 0.03, (x) => Math.pow(1 - x, 3)), bp = a.createBiquadFilter(), g = a.createGain()
  bp.type = 'bandpass'; bp.frequency.value = (shut ? (big ? 520 : 760) : 2100) * dulled(wall); bp.Q.value = 0.8
  g.gain.value = shut ? 0.8 : 0.9
  n.connect(bp).connect(g).connect(o)
  n.start(t)
  if (shut) knock(a, o, t, big ? 118 : 150, big ? 62 : 80, 0.16, 0.9)
  else knock(a, o, t + 0.05, 420, 260, 0.05, 0.25)
}
/** its horn, a small truck's, two notes at once: two short toots; (item 2022) a long one; at night a small short one, hardly touched */
const TOOTS = { short: [[0, 0.11], [0.19, 0.2]], long: [[0, 0.62]], hush: [[0, 0.075]] } as const
export function vanHorn(at: THREE.Vector3, wall = 0, kind: keyof typeof TOOTS = 'short') {
  const a = ctx(), { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('van-horn', 900)) return
  const t = a.currentTime, o = out(a, (kind === 'hush' ? 0.03 : 0.075) * near * through(wall), pan), lp = a.createBiquadFilter()
  lp.type = 'lowpass'; lp.frequency.value = (kind === 'hush' ? 1200 : 1900) * dulled(wall)
  lp.connect(o)
  if (import.meta.env?.DEV && typeof window !== 'undefined') ((window as unknown as { __horns?: object[] }).__horns ??= []).push({ at: performance.now(), audio: t, kind, toots: TOOTS[kind] })
  for (const [at0, len] of TOOTS[kind]) for (const f of [415, 523]) {
    const v = a.createOscillator(), g = a.createGain()
    v.type = 'sawtooth'; v.frequency.value = f
    g.gain.setValueAtTime(0, t + at0); g.gain.linearRampToValueAtTime(0.4, t + at0 + 0.012); g.gain.setValueAtTime(0.4, t + at0 + len - 0.03); g.gain.linearRampToValueAtTime(0, t + at0 + len)
    v.connect(g).connect(lp)
    v.start(t + at0); v.stop(t + at0 + len + 0.02)
  }
}
/** a box set down (or `up`: slid out of the truck): the dull squeak of foam, the thud of a carton, the bottles in a crate, the water in its bottle */
export function boxDown(kind: BoxKind, at: THREE.Vector3, wall = 0, up = false) {
  const a = ctx(), { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('van-box', 140)) return
  const t = a.currentTime, o = out(a, (up ? 0.07 : 0.15) * near * through(wall), pan)
  const heavy = kind === 'coal' || kind === 'jug'
  knock(a, o, t, heavy ? 105 : 140, heavy ? 58 : 82, 0.13, up ? 0.35 : 0.9)
  const n = noise(a, 0.08, (x) => Math.pow(1 - x, 2.4)), lp = a.createBiquadFilter(), g = a.createGain()
  lp.type = kind === 'foam' ? 'bandpass' : 'lowpass'; lp.frequency.value = (kind === 'foam' ? 1700 : 820) * dulled(wall); lp.Q.value = kind === 'foam' ? 2.2 : 0.7
  g.gain.value = kind === 'foam' ? 0.35 : 0.5
  n.connect(lp).connect(g).connect(o)
  n.start(t)
  // (a crate's bottles against one another: three or four thin high notes, a moment apart)
  if (kind === 'crate') for (let k = 0; k < 4; k++) {
    const v = a.createOscillator(), q = a.createGain(), s = t + 0.012 + k * 0.022 + Math.random() * 0.012
    v.type = 'sine'; v.frequency.value = 2300 + Math.random() * 1500
    q.gain.setValueAtTime(0.0001, s); q.gain.exponentialRampToValueAtTime((up ? 0.1 : 0.17) * dulled(wall), s + 0.002); q.gain.exponentialRampToValueAtTime(0.0001, s + 0.09)
    v.connect(q).connect(o)
    v.start(s); v.stop(s + 0.1)
  }
}
