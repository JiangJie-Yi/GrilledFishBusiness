// (item 1792) The paper cups' sounds, made on the spot with WebAudio as the bottle's are (waterJugSound.ts): a cup pulled out of the tube's
// foot (its rim's little pop past the lip, a dry paper scuff), the stack dropping a step (a soft papery knock); a cup dropped in the bin (a
// light hollow tap on the cups in it, or the bag's floor); a sleeve fed in at the top (its film's crackle, the cups' long hiss down the tube
// and the knock as they land); the bin's bag lifted out (a plastic rustle). Each as loud as it's near the view, off to its side; the small
// ones only with them in the view (item 1466: heard from nowhere, they're noise).

import type * as THREE from 'three'
import { gate, heard, inView, sharedAudio } from '@/scene/interact/sfx'
import { noiseBuffer } from './noiseBank'

let ac: AudioContext | null = null
function ctx() {
  if (ac) return ac.state === 'running' ? ac : null
  // (the game's one context (item 576))
  try { ac = sharedAudio() } catch { ac = null }
  if (ac?.state === 'suspended') void ac.resume()
  return ac?.state === 'running' ? ac : null
}
function out(a: AudioContext, gain: number, pan = 0) {
  const g = a.createGain()
  g.gain.value = gain
  if (pan) { const p = a.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(a.destination) } else g.connect(a.destination)
  return g
}
/** a burst of noise through a band, `len` long, its shape over it */
function band(a: AudioContext, o: AudioNode, t: number, len: number, shape: (x: number) => number, key: string, hz: number, q: number, gain: number, type: BiquadFilterType = 'bandpass') {
  const s = a.createBufferSource()
  s.buffer = noiseBuffer(a, len, shape, 0.2, { key, ways: 3 })
  const f = a.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q
  const g = a.createGain(); g.gain.value = gain
  s.connect(f).connect(g).connect(o)
  s.start(t)
}

/** the bottom cup pulled free of the tube's lip: the rim's pop, a scuff of paper on paper */
export function cupPullSound(at: THREE.Vector3) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.03 || !inView(at) || !gate('cup-pull', 300)) return
  const t = a.currentTime, o = out(a, 0.2 * near, pan)
  band(a, o, t, 0.012, (x) => (1 - x) ** 3, 'cup-pop', 1900 + Math.random() * 300, 3, 1)
  band(a, o, t + 0.006, 0.09, (x) => Math.sin(Math.PI * x) * (1 - x), 'cup-scuff', 3400, 0.9, 0.45)
}
/** the stack in the tube dropping onto the lip a step: a soft, papery knock */
export function stackDropSound(at: THREE.Vector3) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.03 || !inView(at) || !gate('cup-drop', 200)) return
  const t = a.currentTime, o = out(a, 0.12 * near, pan)
  band(a, o, t, 0.03, (x) => (1 - x) ** 2, 'cup-knock', 700, 1.4, 1, 'lowpass')
}
/** a cup dropped in the bin: a light hollow tap (on the bag's floor, emptier: lower) */
export function cupTossSound(at: THREE.Vector3, empty: boolean) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.03 || !inView(at) || !gate('cup-toss', 150)) return
  const t = a.currentTime, o = out(a, 0.16 * near, pan)
  band(a, o, t, 0.025, (x) => (1 - x) ** 2.5, 'cup-tap', empty ? 520 : 900, 2.2, 1)
  band(a, o, t + 0.01, 0.06, (x) => (1 - x) ** 2, 'cup-rattle', 2600, 1.2, 0.3)
}
/** the cups' hiss down the tube as a sleeve's let go into it (SLIDE_S long: the pooled noise is made once at its length), the knock as they land */
const SLIDE_S = 0.5
/** a sleeve fed in at the tube's top: its film's crackle as it's opened over it, then the cups' slide down and their landing */
export function sleeveFeedSound(at: THREE.Vector3) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.03 || !gate('cup-sleeve', 800)) return
  const t = a.currentTime, o = out(a, 0.18 * near, pan)
  band(a, o, t, 0.25, (x) => ((x * 9) % 1 < 0.3 ? 1 - x : 0.15 * (1 - x)), 'cup-film', 5200, 0.8, 0.5, 'highpass')
  band(a, o, t + 0.1, SLIDE_S, (x) => Math.sin(Math.PI * Math.min(1, x * 1.3)) * 0.8, 'cup-hiss', 2200, 0.6, 0.35)
  band(a, o, t + 0.1 + SLIDE_S, 0.05, (x) => (1 - x) ** 2, 'cup-land', 650, 1.2, 1, 'lowpass')
}
/** the bin's bag lifted out, or a new one shaken open into it: a plastic rustle */
export function binBagSound(at: THREE.Vector3) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.03 || !gate('cup-bag', 500)) return
  const t = a.currentTime, o = out(a, 0.15 * near, pan)
  band(a, o, t, 0.45, (x) => (0.35 + 0.65 * Math.abs(Math.sin(x * 23))) * (1 - x), 'cup-bag', 4200, 0.7, 0.8, 'highpass')
}

/** (item 1877) a paper cup set down, or come down on the boards: a light, hollow tap (`hard` 0..1: how fast it came down) */
export function cupKnockSound(at: THREE.Vector3, hard: number) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.03 || !inView(at) || !gate('cup-tok', 70)) return
  const t = a.currentTime, o = out(a, (0.07 + 0.17 * hard) * near, pan), up = 0.9 + Math.random() * 0.25
  band(a, o, t, 0.03, (x) => (1 - x) ** 2.5, 'cup-tok', 640 * up, 3.2, 1)
  band(a, o, t + 0.004, 0.05, (x) => (1 - x) ** 2, 'cup-tok-air', 1700 * up, 1.4, 0.35)
}
