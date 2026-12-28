// (item 2025, the owner's 「感覺變得很優雅」) What making the hearth ready sounds like, made on the spot with WebAudio as the room's others are (riceSound.ts): the spade pushed into the salt and
// turned over, a lump of charcoal or baked salt let fall in the iron pail, the pipe knocked clear and rubbed with a cloth, the sieve shaken, the scissors through a sack's top, the salt running
// out of it, the block set down and drawn, the rake's five tines round the pipe, the guard wiped. All of it dry and quiet, each a stroke's length: heard, not noticed. As loud as the hearth's
// near the view, off to its side.
import * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'
import { noiseBuffer } from './noiseBank'

export type HearthSound = 'spade' | 'coal' | 'lump' | 'knock' | 'cloth' | 'sieve' | 'snip' | 'sack' | 'pour' | 'block' | 'rake' | 'wipe' | 'wood' | 'pipe' | 'crackle'
let ac: AudioContext | null = null
function ctx() {
  if (ac) return ac.state === 'running' ? ac : null
  try { ac = sharedAudio() } catch { ac = null }
  if (ac?.state === 'suspended') void ac.resume()
  return ac?.state === 'running' ? ac : null
}
const AT = new THREE.Vector3()
/** a swell and away again; one that comes at once and dies */
const swell = (x: number) => Math.sin(Math.PI * x) ** 1.2, struck = (x: number) => (1 - x) ** 2.4

/** `s`: how long a stroke of it is (the long ones') */
export function hearthSound(at: THREE.Vector3, kind: HearthSound, s = 0.6) {
  const a = ctx()
  const { near, pan } = heard(AT.copy(at))
  if (!a || near < 0.02 || !gate(`hearth-${kind}`, 90)) return
  const t = a.currentTime, out = a.createGain(), side = a.createStereoPanner()
  out.gain.value = near
  side.pan.value = pan
  out.connect(side).connect(a.destination)
  /** a burst of noise through a filter, so long, so loud, so long after (kept by its length too, to the twentieth of a second) */
  const burst = (key: string, long: number, shape: (x: number) => number, smooth: number, type: BiquadFilterType, f: number, q: number, gain: number, late = 0) => {
    const n = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(), l = Math.max(1, Math.round(long * 20))
    n.buffer = noiseBuffer(a, l / 20, shape, smooth, { key: `hearth-${key}-${l}`, ways: 3 })
    b.type = type; b.frequency.value = f; b.Q.value = q
    g.gain.value = gain
    n.connect(b).connect(g).connect(out)
    n.start(t + late)
    return b
  }
  /** iron struck: a few notes that don't agree, the high ones gone first; `ring` how long it goes on */
  const iron = (f: number, gain: number, ring: number, late = 0) => {
    for (const [k, v, d] of [[1, 1, 1], [2.32, 0.55, 0.62], [3.87, 0.3, 0.36], [5.61, 0.16, 0.2]] as const) {
      const o = a.createOscillator(), g = a.createGain()
      o.type = 'sine'
      o.frequency.value = f * k * (0.995 + 0.01 * Math.random())
      g.gain.setValueAtTime(0, t + late); g.gain.linearRampToValueAtTime(gain * v, t + late + 0.002); g.gain.exponentialRampToValueAtTime(0.0002, t + late + ring * d)
      o.connect(g).connect(out)
      o.start(t + late); o.stop(t + late + ring * d + 0.02)
    }
  }
  /** wood on wood, or a block set down: one low note that drops */
  const thud = (f: number, gain: number, late = 0) => {
    const o = a.createOscillator(), g = a.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(f * 1.3, t + late); o.frequency.exponentialRampToValueAtTime(f, t + late + 0.05)
    g.gain.setValueAtTime(0, t + late); g.gain.linearRampToValueAtTime(gain, t + late + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, t + late + 0.14)
    o.connect(g).connect(out)
    o.start(t + late); o.stop(t + late + 0.16)
  }
  /** the grain of salt moved: crisp, thick or thin of it */
  const salt = (long: number, f: number, gain: number, late = 0) => {
    burst('salt', long, (x) => swell(x) * (0.55 + 0.45 * Math.random()), 0.08, 'bandpass', f, 0.7, gain, late)
    burst('fine', long, (x) => swell(x) * (0.4 + 0.6 * Math.random()), 0.02, 'highpass', 5200, 0.4, gain * 0.32, late)
  }
  switch (kind) {
    // (in with a crunch, over with a sigh)
    case 'spade': salt(0.42, 1500, 0.13); burst('turn', 0.5, (x) => (1 - x) * Math.min(1, x * 7), 0.06, 'highpass', 2600, 0.4, 0.075, 0.42); iron(1900, 0.006, 0.18, 0.04); break
    // (binchotan rings like china)
    case 'coal': iron(2450 * (0.94 + 0.12 * Math.random()), 0.02, 0.24); iron(720, 0.016, 0.3, 0.012); burst('ash', 0.2, struck, 0.5, 'lowpass', 900, 0.5, 0.06); break
    case 'lump': thud(170, 0.06); iron(560, 0.012, 0.22, 0.004); burst('crumbs', 0.32, struck, 0.12, 'bandpass', 1900, 0.8, 0.07, 0.02); break
    case 'knock': iron(980 * (0.98 + 0.04 * Math.random()), 0.03, 0.5); thud(300, 0.03); break
    case 'cloth': burst('rub', 0.45, swell, 0.35, 'bandpass', 1050, 0.8, 0.055); break
    case 'sieve': for (let i = 0, l = 0; l < s; i++, l += 0.17) salt(0.2, i % 2 ? 2500 : 2900, 0.075, l); break
    case 'snip': burst('snip', 0.05, struck, 0.05, 'highpass', 3600, 0.6, 0.1); iron(3300, 0.007, 0.09, 0.03); break
    // (kraft paper, and what's in it shifting)
    case 'sack': burst('paper', 0.2, (x) => (1 - x) * (0.4 + 0.6 * Math.random()), 0.15, 'bandpass', 2100, 0.7, 0.07); burst('weight', 0.3, swell, 0.4, 'lowpass', 520, 0.5, 0.1, 0.04); break
    case 'pour': {
      burst('run', s, (x) => Math.min(1, x * 7) * Math.min(1, (1 - x) * 5) * (0.8 + 0.2 * Math.random()), 0.05, 'highpass', 3000, 0.35, 0.09)
      const low = burst('heap', s, (x) => Math.min(1, x * 7) * Math.min(1, (1 - x) * 5), 0.5, 'bandpass', 700, 0.7, 0.16)
      low.frequency.linearRampToValueAtTime(430, t + s)
      break
    }
    case 'block': thud(105, 0.085); burst('press', s, swell, 0.3, 'bandpass', 760, 0.6, 0.085, 0.05); salt(s, 1700, 0.05, 0.05); break
    // (a fine even hiss, round and round)
    case 'rake': burst('comb', s, (x) => Math.min(1, x * 9) * Math.min(1, (1 - x) * 9) * (0.72 + 0.28 * Math.random()), 0.03, 'bandpass', 3300, 0.8, 0.07); break
    case 'wipe': { const b = burst('glass', s, swell, 0.4, 'bandpass', 1500, 1.1, 0.05); b.frequency.linearRampToValueAtTime(1900, t + s); break }
    case 'wood': thud(230, 0.035); burst('tap', 0.05, struck, 0.3, 'bandpass', 1200, 1.2, 0.04); break
    // (salt on a fire: it snaps, thick at first, a last few after)
    case 'crackle': for (let i = 0; i < 26; i++) burst('snap', 0.05, struck, 0.05, 'bandpass', 1500 + 2600 * Math.random(), 1.6, 0.05 + 0.08 * Math.random(), s * Math.random() ** 1.7); break
    case 'pipe': iron(610, 0.012, 0.35); salt(0.35, 1300, 0.05); break
  }
}
