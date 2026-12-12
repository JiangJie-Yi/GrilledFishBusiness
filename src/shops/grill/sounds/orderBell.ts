// The kitchen's order printer (item 1539, the owner's 「接單的時候也得有鈴聲、互動」): its bell as an order comes in, the ticket printed (an
// impact printer's, as kitchens keep: the heat of a grill darkens a thermal roll), torn off, clipped on the rail. Made as they're heard, in
// the one AudioContext (scene/interact/sfx), as loud as the till's printer and the phone, heard from where the printer is.
import type * as THREE from 'three'
import { gate, heard, inView, sharedAudio } from '@/scene/interact/sfx'
import { noiseBuffer } from '@/shops/grill/sounds/noiseBank'

/** (how loud and which side, from where it's heard; null not heard) */
function ear(p: THREE.Vector3) {
  const h = heard(p)
  return h.near > 0.02 ? h : null
}
/** where a sound comes out: as loud and to the side it's heard from */
function out(ac: AudioContext, h: { near: number; pan: number }, gain: number) {
  const g = ac.createGain(), pan = ac.createStereoPanner()
  g.gain.value = gain * (0.35 + 0.65 * h.near)
  pan.pan.value = h.pan
  g.connect(pan).connect(ac.destination)
  return g
}
/** a burst of noise through a filter, from `at` (its takes kept: `key`) */
function hiss(ac: AudioContext, to: AudioNode, key: string, len: number, shape: (x: number) => number, type: BiquadFilterType, f: number, q: number, gain: number, at: number) {
  const n = ac.createBufferSource(), bf = ac.createBiquadFilter(), g = ac.createGain()
  n.buffer = noiseBuffer(ac, len, shape, 0, { key: `kitchen-${key}`, ways: 3 })
  bf.type = type
  bf.frequency.value = f
  bf.Q.value = q
  g.gain.value = gain
  n.connect(bf).connect(g).connect(to)
  n.start(at)
  return { n, bf }
}
/** a clear beep at `f`, `len` long, from `t`: the printer's buzzer, a triangle's soft edge, not a square's */
function pip(ac: AudioContext, to: AudioNode, f: number, len: number, gain: number, t: number) {
  const o = ac.createOscillator(), v = ac.createGain()
  o.type = 'triangle'
  o.frequency.value = f
  v.gain.setValueAtTime(0.0001, t)
  v.gain.exponentialRampToValueAtTime(gain, t + 0.005)
  v.gain.setValueAtTime(gain, t + len - 0.02)
  v.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(v).connect(to)
  o.start(t)
  o.stop(t + len + 0.02)
}

/** the bell as an order comes in: the printer's two quick beeps (ピピッ), the second a touch longer; heard wherever the printer's heard from
 * (an order's come in, the printer out of sight or not) */
export function orderBell(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !gate('kitchen-bell', 400)) return
  try {
    const ac = sharedAudio(), to = out(ac, h, 0.6), t = ac.currentTime + 0.005
    pip(ac, to, 2093, 0.075, 0.1, t)
    pip(ac, to, 2093, 0.11, 0.1, t + 0.13)
  } catch { /* (no sound to be had) */ }
}

/** a kitchen impact printer's lines a second (the head across and back, the paper on a line) */
const LINE_S = 0.15
/**
 * a ticket printed, `ms` long: line after line, the needles' rasp as the head goes across (noise struck through at the needles' rate) over
 * the carriage's motor (a low buzz, up as it starts each line and down as it stops), and the paper's knock on to the next line between them
 */
export function orderPrint(p: THREE.Vector3, ms: number) {
  const h = ear(p)
  if (!h || !gate('kitchen-print', 120)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.01, len = Math.max(0.3, ms / 1000), lines = Math.max(2, Math.round(len / LINE_S)), to = out(ac, h, 0.5)
    // (the needles: each line's three quarters a rasp, struck at 640 a second, its last quarter the paper moving on; a few takes of each
    // length kept, a ticket's lines being only so many)
    const raspLen = lines * LINE_S
    const { n } = hiss(ac, to, `rasp${lines}`, raspLen, (x) => {
      const s = x * raspLen, inLine = (s / LINE_S) % 1
      if (inLine > 0.74) return 0
      return (((s * 640) % 1) < 0.42 ? 1 : 0.18) * Math.min(1, inLine * 14) * Math.min(1, (0.74 - inLine) * 14)
    }, 'bandpass', 2300, 1.3, 0.34, t)
    n.stop(t + raspLen)
    // (the head's motor: a low buzz each line, swelling and stopping)
    const o = ac.createOscillator(), lp = ac.createBiquadFilter(), v = ac.createGain()
    o.type = 'sawtooth'
    o.frequency.value = 340
    lp.type = 'lowpass'
    lp.frequency.value = 900
    v.gain.setValueAtTime(0.0001, t)
    for (let i = 0; i < lines; i++) {
      const a = t + i * LINE_S
      v.gain.setValueAtTime(0.0001, a)
      v.gain.exponentialRampToValueAtTime(0.03, a + 0.02)
      v.gain.setValueAtTime(0.03, a + LINE_S * 0.68)
      v.gain.exponentialRampToValueAtTime(0.0001, a + LINE_S * 0.74)
      // (and the paper's knock on to the next line)
      hiss(ac, to, 'feed', 0.03, (x) => (1 - x) ** 5, 'bandpass', 900, 1.1, 0.4, a + LINE_S * 0.78)
    }
    o.connect(lp).connect(v).connect(to)
    o.start(t)
    o.stop(t + raspLen + 0.02)
  } catch { /* (no sound to be had) */ }
}

/** the ticket torn off at the printer's teeth, as the second cook takes it: the paper's rip, its pitch up as it goes across, and the snap */
export function ticketTear(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !inView(p, 1.2) || !gate('kitchen-tear', 150)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.005, to = out(ac, h, 0.5)
    const { bf } = hiss(ac, to, 'tear', 0.12, (x) => (0.45 + 0.55 * Math.random()) * Math.sin(Math.PI * Math.min(1, 0.15 + x * 0.9)), 'bandpass', 2000, 0.8, 0.55, t)
    bf.frequency.setValueAtTime(1600, t)
    bf.frequency.exponentialRampToValueAtTime(4300, t + 0.11)
    hiss(ac, to, 'snap', 0.03, (x) => (1 - x) ** 4, 'highpass', 2600, 0.7, 0.35, t + 0.11)
  } catch { /* (no sound to be had) */ }
}

/** the ticket slid into the rail's grip: a small bright click of the steel ball over it */
export function ticketClip(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !inView(p, 1.2) || !gate('kitchen-clip', 150)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.005, to = out(ac, h, 0.5)
    hiss(ac, to, 'clip', 0.025, (x) => (1 - x) ** 6, 'bandpass', 4200, 2, 0.5, t)
    for (const [f, g, d] of [[3150, 0.05, 0.05], [5120, 0.025, 0.035]] as const) {
      const o = ac.createOscillator(), v = ac.createGain()
      o.frequency.value = f
      v.gain.setValueAtTime(0.0001, t)
      v.gain.exponentialRampToValueAtTime(g, t + 0.002)
      v.gain.exponentialRampToValueAtTime(0.0001, t + d)
      o.connect(v).connect(to)
      o.start(t)
      o.stop(t + d + 0.01)
    }
  } catch { /* (no sound to be had) */ }
}
