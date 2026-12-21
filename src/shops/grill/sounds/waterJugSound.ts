// (item 1777) The water dispenser's bottle's sounds, made on the spot with WebAudio as the room's others are (candleSound.ts): the glug of
// air going up into the bottle as water comes down from it into the tank (a hollow bloop, its pitch rising as the bubble breaks away from the
// neck, a low knock of the water under it); a tap pushed with the tank dry (the paddle's click, a breath of air, nothing running); the bottle
// set down on the floor or onto the seat (a full one's dull heavy thud, an empty one's hollow plastic bonk). Each as loud as the dispenser's
// near the view, off to its side; the small ones only with the dispenser in the view (item 1466: heard from nowhere, they're noise).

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
function burst(a: AudioContext, seconds: number, shape: (t: number) => number, smooth: number, key: string) {
  const s = a.createBufferSource()
  s.buffer = noiseBuffer(a, seconds, shape, smooth, { key, ways: 3 })
  return s
}
/** a sine that slides from one pitch to another over `len`, its loudness up fast and down slower */
function bloop(a: AudioContext, o: AudioNode, t: number, from: number, to: number, len: number, peak: number) {
  const s = a.createOscillator(), g = a.createGain()
  s.type = 'sine'
  s.frequency.setValueAtTime(from, t)
  s.frequency.exponentialRampToValueAtTime(to, t + len * 0.7)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  s.connect(g).connect(o)
  s.start(t)
  s.stop(t + len + 0.02)
}

/** a glug: one big bubble up into the bottle (`big`) or a small one after it */
export function jugGlugSound(at: THREE.Vector3, big: boolean) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.03 || !inView(at) || !gate(big ? 'jug-glug' : 'jug-glug-s', big ? 140 : 60)) return
  const t = a.currentTime, o = out(a, (big ? 0.2 : 0.09) * near, pan)
  // (the bubble's ring rising as it breaks off, and the water's knock under it)
  const f = big ? 190 + Math.random() * 50 : 380 + Math.random() * 120
  bloop(a, o, t, f, f * (big ? 2.1 : 1.7), big ? 0.16 : 0.08, 0.9)
  if (big) {
    const k = burst(a, 0.05, (x) => (1 - x) ** 2, 0.5, 'jug-knock')
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420
    const g = a.createGain(); g.gain.value = 0.9
    k.connect(lp).connect(g).connect(o); k.start(t)
  }
}

/** a tap pushed with nothing in the tank: the paddle's click and a little breath of air out of the nozzle */
export function tapDrySound(at: THREE.Vector3) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.03 || !inView(at) || !gate('jug-dry', 400)) return
  const t = a.currentTime, o = out(a, 0.16 * near, pan)
  const k = burst(a, 0.014, (x) => (1 - x) ** 3, 0.15, 'jug-click')
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 2.5
  k.connect(bp).connect(o); k.start(t)
  const h = burst(a, 0.22, (x) => Math.sin(Math.PI * x) * (1 - x), 0.1, 'jug-air')
  const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800
  const g = a.createGain(); g.gain.value = 0.25
  h.connect(hp).connect(g).connect(o); h.start(t + 0.03)
}

/** the bottle set down (on the floor, onto the seat): a full one's heavy thud, an empty one's hollow bonk */
export function jugSetSound(at: THREE.Vector3, full: boolean) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.03 || !gate(full ? 'jug-set' : 'jug-set-e', 250)) return
  const t = a.currentTime, o = out(a, (full ? 0.3 : 0.2) * near, pan)
  const k = burst(a, full ? 0.06 : 0.04, (x) => (1 - x) ** 3, full ? 0.6 : 0.35, full ? 'jug-thud' : 'jug-bonk')
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = full ? 300 : 900
  k.connect(lp).connect(o); k.start(t)
  bloop(a, o, t, full ? 95 : 310, full ? 70 : 260, full ? 0.14 : 0.2, full ? 0.7 : 0.45)
}

/** (item 1807) how each tap's water sounds running into a paper cup: cold thin and bright, warm between, hot low and soft (hot water runs
 * duller, its bubbles bigger) with a breath of steam: the band's middle as the cup's empty and as it's full (the air left in it shorter, its
 * note up), how wide, how loud */
const POUR = { cold: { from: 1900, to: 4200, q: 1.5, gain: 0.8 }, warm: { from: 1250, to: 2700, q: 1.3, gain: 0.95 }, hot: { from: 720, to: 1500, q: 1.1, gain: 1.25 } } as const
/** water running from a tap into a cup, `len` seconds of it */
export function tapPourSound(at: THREE.Vector3, tap: keyof typeof POUR, len: number) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.03 || !inView(at) || !gate(`jug-pour-${tap}`, 300)) return
  const t = a.currentTime, o = out(a, 0.2 * near, pan), v = POUR[tap]
  // (the run of it: noise through the cup's note, sliding up; its patter: a second, quicker one an octave over, coming and going)
  const run = (key: string, up: number, gain: number, shape: (x: number) => number, smooth: number) => {
    const n = burst(a, 2, shape, smooth, key), f = a.createBiquadFilter(), g = a.createGain()
    f.type = 'bandpass'; f.Q.value = v.q
    f.frequency.setValueAtTime(v.from * up, t)
    f.frequency.exponentialRampToValueAtTime(v.to * up, t + len)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + 0.05)
    g.gain.setValueAtTime(gain, t + Math.max(0.06, len - 0.12))
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    n.connect(f).connect(g).connect(o)
    n.start(t); n.stop(t + len + 0.02)
  }
  run('pour-run', 1, v.gain, () => 0.8, tap === 'hot' ? 0.45 : 0.2)
  run('pour-patter', 2, v.gain * 0.35, (x) => 0.35 + 0.65 * Math.abs(Math.sin(x * 41) * Math.sin(x * 17)), 0.1)
  // (hot: the steam's breath off it; cold: the tap's bright little ring as it opens)
  if (tap === 'hot') {
    const h = burst(a, 1.2, (x) => Math.sin(Math.PI * x) * (1 - x * 0.5), 0.05, 'pour-steam'), hp = a.createBiquadFilter(), g = a.createGain()
    hp.type = 'highpass'; hp.frequency.value = 5200; g.gain.value = 0.16
    h.connect(hp).connect(g).connect(o); h.start(t + 0.1)
  } else if (tap === 'cold') bloop(a, o, t, 1500, 2300, 0.07, 0.22)
}

/** (item 1807) the bottle knocked: its plastic's hollow bonk (duller the fuller it is, `level` 0..1), and the water in it slopping to and fro */
export function jugKnockSound(at: THREE.Vector3, level: number) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.03 || !gate('jug-knock-by', 180)) return
  const t = a.currentTime, o = out(a, 0.24 * near, pan), f = 300 - 150 * level
  bloop(a, o, t, f, f * 0.82, 0.13, 0.75)
  const k = burst(a, 0.03, (x) => (1 - x) ** 3, 0.3, 'jug-pat'), lp = a.createBiquadFilter()
  lp.type = 'lowpass'; lp.frequency.value = 900
  k.connect(lp).connect(o); k.start(t)
  if (level < 0.02) return
  for (const [at0, gain] of [[0.12, 0.5], [0.44, 0.34], [0.76, 0.2]] as const) {
    const s = burst(a, 0.3, (x) => Math.sin(Math.PI * x) ** 2, 0.4, 'jug-slop'), b = a.createBiquadFilter(), g = a.createGain()
    b.type = 'bandpass'; b.frequency.value = 520 + Math.random() * 160; b.Q.value = 0.8; g.gain.value = gain
    s.connect(b).connect(g).connect(o); s.start(t + at0)
  }
}
