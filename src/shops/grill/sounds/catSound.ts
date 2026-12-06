// The stray cats' voices (item 1204, the owner's 「會有貓咪在門口喵喵叫」), made on the spot with WebAudio (no recordings): a meow, and the
// little rolled chirp a cat gives as the one it's been calling for comes up to it. Heard from where the cat is (sfx's heard: as loud as it's
// near the view, to the side it's on).

import * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'

let ac: AudioContext | null = null
/** the game's one context (item 576), only once it's running (no sound asked of a suspended one) */
function ctx() {
  try { ac ??= sharedAudio() } catch { ac = null }
  return ac?.state === 'running' ? ac : null
}
function out(a: AudioContext, gain: number, pan = 0) {
  const g = a.createGain()
  g.gain.value = gain
  if (pan) { const p = a.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(a.destination) } else g.connect(a.destination)
  return g
}
/** a breath of noise `len` long, shaped by `shape` (0..1 along it) */
function breath(a: AudioContext, len: number, shape: (x: number) => number) {
  const b = a.createBuffer(1, Math.max(1, Math.round(a.sampleRate * len)), a.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * shape(i / d.length)
  const s = a.createBufferSource()
  s.buffer = b
  return s
}

/**
 * A meow, from the cat at `at` (the world's): a voice (a sawtooth, its harmonics shaped by two resonances, the mouth's) sliding up and down
 * over half a second or so, the resonances opening "mi" to "a" and closing to "ow" with it, a little waver in it, a breath under it.
 * `pitch` about 1 (each cat its own, a little either way), `long` 0..1 (a short questioning mew to a long drawn-out call); `eager` the
 * quicker, higher calls once it sees him coming.
 */
export function meowSound(at: THREE.Vector3, pitch = 1, long = 0.5, eager = false) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('meow', 350)) return
  const t = a.currentTime
  const len = (eager ? 0.36 : 0.5) + 0.32 * Math.min(1, Math.max(0, long))
  const f0 = 520 * pitch * (eager ? 1.12 : 1)
  const o = out(a, (eager ? 0.2 : 0.16) * near, pan)
  // (the voice: up from where it starts to its top a third of the way in, then down past where it began)
  const v = a.createOscillator()
  v.type = 'sawtooth'
  v.frequency.setValueAtTime(f0 * 0.86, t)
  v.frequency.linearRampToValueAtTime(f0 * 1.32, t + len * 0.34)
  v.frequency.linearRampToValueAtTime(f0 * 1.18, t + len * 0.6)
  v.frequency.exponentialRampToValueAtTime(f0 * 0.74, t + len)
  // (a waver in it)
  const lfo = a.createOscillator(), dep = a.createGain()
  lfo.frequency.value = 6.5 + Math.random()
  dep.gain.value = f0 * 0.018
  lfo.connect(dep).connect(v.frequency)
  // (its loudness: in quickly, held, away at the end)
  const env = a.createGain()
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(1, t + 0.045)
  env.gain.setValueAtTime(1, t + len * 0.62)
  env.gain.exponentialRampToValueAtTime(0.0001, t + len)
  v.connect(env)
  // (the mouth: two resonances in parallel, "mi" to "a" to "ow")
  const f1 = a.createBiquadFilter(), f2 = a.createBiquadFilter(), g1 = a.createGain(), g2 = a.createGain()
  f1.type = f2.type = 'bandpass'
  f1.Q.value = 4.5; f2.Q.value = 6
  f1.frequency.setValueAtTime(650, t); f1.frequency.linearRampToValueAtTime(1250, t + len * 0.35); f1.frequency.linearRampToValueAtTime(720, t + len)
  f2.frequency.setValueAtTime(1900, t); f2.frequency.linearRampToValueAtTime(2700, t + len * 0.3); f2.frequency.linearRampToValueAtTime(1150, t + len)
  g1.gain.value = 1; g2.gain.value = 0.55
  // (and softened: the sawtooth's buzz taken off over the top)
  const lp = a.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(1100, t); lp.frequency.linearRampToValueAtTime(4200, t + len * 0.3); lp.frequency.linearRampToValueAtTime(1600, t + len)
  env.connect(f1).connect(g1).connect(lp)
  env.connect(f2).connect(g2).connect(lp)
  lp.connect(o)
  // (a breath under it)
  const br = breath(a, len, (x) => Math.min(1, x * 10) * (1 - x) * 0.18)
  const bf = a.createBiquadFilter()
  bf.type = 'bandpass'; bf.frequency.value = 3200; bf.Q.value = 0.8
  br.connect(bf).connect(o)
  v.start(t); lfo.start(t); br.start(t)
  v.stop(t + len + 0.05); lfo.stop(t + len + 0.05)
}

/** the little rolled "mrrp" a cat gives as the one it's called comes up to it (from `at`, the world's): a short trill rising at its end */
export function chirpSound(at: THREE.Vector3, pitch = 1) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('cat-chirp', 400)) return
  const t = a.currentTime, len = 0.22
  const o = out(a, 0.13 * near, pan)
  const v = a.createOscillator()
  v.type = 'triangle'
  v.frequency.setValueAtTime(430 * pitch, t)
  v.frequency.exponentialRampToValueAtTime(760 * pitch, t + len)
  // (rolled: its loudness fluttered quickly, a cat's purring trill)
  const env = a.createGain(), roll = a.createOscillator(), rd = a.createGain()
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(0.7, t + 0.03)
  env.gain.setValueAtTime(0.7, t + len * 0.7)
  env.gain.exponentialRampToValueAtTime(0.0001, t + len)
  roll.frequency.value = 28
  rd.gain.value = 0.35
  roll.connect(rd).connect(env.gain)
  const bp = a.createBiquadFilter()
  bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 1.4
  v.connect(env).connect(bp).connect(o)
  v.start(t); roll.start(t)
  v.stop(t + len + 0.05); roll.stop(t + len + 0.05)
}
