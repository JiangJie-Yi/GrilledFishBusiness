// The counter's sounds besides the register's own (cashRegister's beep and chime), item 1409: an invoice coming out of a printer, one torn off
// it, the scanner reading a barcode, a card gone through, the tablet's glass touched. Their noise from the shop's bank of takes (sounds/noiseBank).
import type * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'
import { noiseBuffer } from '@/shops/grill/sounds/noiseBank'

/** (how loud and which side, from where it's seen; null not heard) */
function ear(p: THREE.Vector3) {
  const h = heard(p)
  return h.near > 0.02 ? h : null
}
/** a burst of noise through a filter, from `at` */
function hiss(ac: AudioContext, to: AudioNode, key: string, len: number, shape: (x: number) => number, type: BiquadFilterType, f: number, q: number, gain: number, at: number) {
  const n = ac.createBufferSource(), bf = ac.createBiquadFilter(), g = ac.createGain()
  n.buffer = noiseBuffer(ac, len, shape, 0, { key: `till-${key}`, ways: 3 })
  bf.type = type
  bf.frequency.value = f
  bf.Q.value = q
  g.gain.value = gain
  n.connect(bf).connect(g).connect(to)
  n.start(at)
  return { n, bf }
}
/** where a sound comes out: as loud and to the side it's heard from */
function out(ac: AudioContext, h: { near: number; pan: number }, gain: number) {
  const g = ac.createGain(), p = ac.createStereoPanner()
  g.gain.value = gain * (0.35 + 0.65 * h.near)
  p.pan.value = h.pan
  g.connect(p).connect(ac.destination)
  return g
}

/** (the feed's noise is made this long and cut off as the paper stops) */
const FEED_LONG = 0.7
/**
 * an invoice printed, `seconds` long: a thermal printer's stepping motor (a low buzz, its pitch up as it starts and down as it stops, and the
 * same an octave and a fifth over it) and the paper's hiss past the head, a line at a time
 */
export function printSound(p: THREE.Vector3, seconds: number) {
  const h = ear(p)
  if (!h || !gate('till-print', 120)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.005, len = Math.min(FEED_LONG, Math.max(0.16, seconds)), to = out(ac, h, 0.5)
    for (const [f, g, type] of [[196, 0.05, 'sawtooth'], [588, 0.016, 'square']] as [number, number, OscillatorType][]) {
      const o = ac.createOscillator(), v = ac.createGain()
      o.type = type
      o.frequency.setValueAtTime(f * 0.7, t)
      o.frequency.linearRampToValueAtTime(f, t + 0.03)
      o.frequency.setValueAtTime(f, t + len - 0.04)
      o.frequency.linearRampToValueAtTime(f * 0.6, t + len)
      v.gain.setValueAtTime(0.0001, t)
      v.gain.exponentialRampToValueAtTime(g, t + 0.015)
      v.gain.setValueAtTime(g, t + len - 0.03)
      v.gain.exponentialRampToValueAtTime(0.0001, t + len)
      o.connect(v).connect(to)
      o.start(t)
      o.stop(t + len + 0.02)
    }
    // (a line of print every 11 ms: the hiss comes and goes with it)
    const { n } = hiss(ac, to, 'feed', FEED_LONG, (x) => { const l = ((x * FEED_LONG) / 0.011) % 1; return (l < 0.6 ? 1 : 0.35) * Math.min(1, x * 30) }, 'bandpass', 3400, 0.9, 0.22, t)
    n.stop(t + len)
  } catch { /* (no sound to be had) */ }
}

/** a slip torn off at the printer's teeth: the paper's rip, quick, its pitch up as it goes across, and the snap as it comes away */
export function tearSound(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !gate('till-tear', 150)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.005, to = out(ac, h, 0.55)
    const { bf } = hiss(ac, to, 'tear', 0.13, (x) => (0.45 + 0.55 * Math.random()) * Math.sin(Math.PI * Math.min(1, 0.15 + x * 0.9)), 'bandpass', 2400, 0.8, 0.6, t)
    bf.frequency.setValueAtTime(1900, t)
    bf.frequency.exponentialRampToValueAtTime(5200, t + 0.12)
    hiss(ac, to, 'snap', 0.03, (x) => (1 - x) ** 4, 'highpass', 2800, 0.7, 0.4, t + 0.12)
  } catch { /* (no sound to be had) */ }
}

/** a clear beep at `f`, `len` long, from `t` */
function pip(ac: AudioContext, to: AudioNode, f: number, len: number, gain: number, t: number) {
  const o = ac.createOscillator(), v = ac.createGain()
  o.type = 'triangle'
  o.frequency.value = f
  v.gain.setValueAtTime(0.0001, t)
  v.gain.exponentialRampToValueAtTime(gain, t + 0.004)
  v.gain.setValueAtTime(gain, t + len - 0.02)
  v.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(v).connect(to)
  o.start(t)
  o.stop(t + len + 0.02)
}
/** the tablet's glass touched by whoever's at the counter: a fingertip's short muffled tick, its low knock under it */
export function glassSound(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !gate('till-glass', 50)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.005, to = out(ac, h, 0.5)
    hiss(ac, to, 'glass', 0.03, (x) => (1 - x) ** 6, 'bandpass', 2600, 0.9, 0.34, t)
    const o = ac.createOscillator(), v = ac.createGain()
    o.frequency.setValueAtTime(320, t)
    o.frequency.exponentialRampToValueAtTime(140, t + 0.03)
    v.gain.setValueAtTime(0.07, t)
    v.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
    o.connect(v).connect(to)
    o.start(t)
    o.stop(t + 0.05)
  } catch { /* (no sound to be had) */ }
}

/** a short knock of something small and hard: a tick of noise at `f` and the low thump under it */
function tock(ac: AudioContext, to: AudioNode, key: string, f: number, low: number, gain: number, t: number) {
  hiss(ac, to, key, 0.035, (x) => (1 - x) ** 5, 'bandpass', f, 1.6, 0.5 * gain, t)
  const o = ac.createOscillator(), v = ac.createGain()
  o.frequency.setValueAtTime(low, t)
  o.frequency.exponentialRampToValueAtTime(low * 0.55, t + 0.04)
  v.gain.setValueAtTime(0.11 * gain, t)
  v.gain.exponentialRampToValueAtTime(0.0001, t + 0.06)
  o.connect(v).connect(to)
  o.start(t)
  o.stop(t + 0.07)
}
/** (item 1399) a drawer's lock turned: the plug's small click, then the bolt across, or back */
export function boltSound(p: THREE.Vector3, locking: boolean) {
  const h = ear(p)
  if (!h || !gate('till-bolt', 100)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.005, to = out(ac, h, 0.6)
    tock(ac, to, 'plug', 4200, 520, 0.5, t)
    tock(ac, to, 'bolt', locking ? 1900 : 2500, locking ? 230 : 300, 1, t + 0.12)
  } catch { /* (no sound to be had) */ }
}
/** (item 1399) a locked drawer pulled at: it knocks against its bolt, twice */
export function heldSound(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !gate('till-held', 150)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.005, to = out(ac, h, 0.6)
    tock(ac, to, 'held', 1300, 170, 1, t)
    tock(ac, to, 'held', 1150, 150, 0.7, t + 0.13)
  } catch { /* (no sound to be had) */ }
}

/** a barcode read: the scanner's one clear beep */
export function scanSound(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !gate('till-scan', 200)) return
  try { const ac = sharedAudio(); pip(ac, out(ac, h, 0.6), 2730, 0.11, 0.11, ac.currentTime + 0.005) } catch { /* (no sound to be had) */ }
}
/** a card gone through: the reader's two, lower */
export function approveSound(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !gate('till-card', 200)) return
  try {
    const ac = sharedAudio(), to = out(ac, h, 0.6), t = ac.currentTime + 0.005
    pip(ac, to, 1760, 0.08, 0.09, t)
    pip(ac, to, 2217, 0.12, 0.09, t + 0.1)
  } catch { /* (no sound to be had) */ }
}
