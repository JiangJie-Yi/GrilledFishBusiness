// The rice bin's sounds (item 1952), made on the spot with WebAudio as the room's others are (pulpSound.ts): its cedar lid lifted off and stood against it (a hollow knock), the thread
// pulled out of a sack's mouth (a run of quick clicks through paper), a sack's rice running in (a long dry hiss, hollow at first over the bin's bottom, brighter as it fills), the empty
// shaken and folded (kraft paper), the lid down on its rim (the knock lower, a puff of air under it), the measure pushed into the rice and tipped out into a bowl (a short crunch, a
// short patter). Each as loud as the bin's near the view, off to its side. (Item 2021) A sack heaved up (its rice shifting in it), set down on its foot or on another (a dull thud, the rice
// settling after it), its mouth turned down outside (paper, or jute: lower and rougher).
import * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'
import { noiseBuffer } from './noiseBank'

export type RiceSound = 'lift' | 'stand' | 'shut' | 'rip' | 'pour' | 'paper' | 'fold' | 'dip' | 'tip' | 'heave' | 'set' | 'roll'
let ac: AudioContext | null = null
function ctx() {
  if (ac) return ac.state === 'running' ? ac : null
  try { ac = sharedAudio() } catch { ac = null }
  if (ac?.state === 'suspended') void ac.resume()
  return ac?.state === 'running' ? ac : null
}
const AT = new THREE.Vector3()
/** `jute`: of a sack woven of it, not of paper; `loud`: so much of how loud it is as a rule; `runs`: how long its rice takes to run out (s, to the half: game/staff/ricePour's) */
export function riceSound(at: THREE.Vector3, kind: RiceSound, jute = false, loud = 1, runs = 2.5) {
  const a = ctx()
  const { near, pan } = heard(AT.copy(at))
  if (!a || near < 0.02 || !gate(`rice-${kind}`, 120)) return
  const t = a.currentTime, out = a.createGain(), side = a.createStereoPanner()
  out.gain.value = near * loud
  side.pan.value = pan
  out.connect(side).connect(a.destination)
  /** a burst of noise through a filter, so loud, so long after */
  const burst = (key: string, s: number, shape: (x: number) => number, smooth: number, type: BiquadFilterType, f: number, q: number, gain: number, late = 0) => {
    const n = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain()
    n.buffer = noiseBuffer(a, s, shape, smooth, { key, ways: 3 })
    b.type = type; b.frequency.value = f; b.Q.value = q
    g.gain.value = gain
    n.connect(b).connect(g).connect(out)
    n.start(t + late)
    return b
  }
  /** a wooden knock: a short low note that drops, a tap on top */
  const knock = (f: number, gain: number, late = 0) => {
    const o = a.createOscillator(), g = a.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(f * 1.25, t + late); o.frequency.exponentialRampToValueAtTime(f, t + late + 0.05)
    g.gain.setValueAtTime(0, t + late); g.gain.linearRampToValueAtTime(gain, t + late + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + late + 0.13)
    o.connect(g).connect(out)
    o.start(t + late); o.stop(t + late + 0.15)
    burst('rice-tap', 0.03, (x) => (1 - x) ** 3, 0.3, 'bandpass', f * 5, 1.2, gain * 0.9, late)
  }
  if (kind === 'lift') { knock(260, 0.05); burst('rice-rub', 0.16, (x) => Math.sin(Math.PI * x), 0.35, 'bandpass', 900, 0.9, 0.05) }
  else if (kind === 'stand') { knock(190, 0.09); knock(240, 0.05, 0.07) }
  else if (kind === 'shut') { knock(150, 0.11); burst('rice-puff', 0.12, (x) => (1 - x) ** 2, 0.8, 'lowpass', 420, 0.5, 0.16, 0.01) }
  else if (kind === 'rip') {
    // (stitch after stitch, quicker as it goes)
    for (let i = 0, at = 0; i < 22; i++) { burst('rice-stitch', 0.014, (x) => (1 - x) ** 2, 0.1, 'bandpass', 2600 + i * 60, 1.4, 0.05 + 0.02 * (i / 22), at); at += 0.036 - 0.018 * (i / 22) }
    burst('rice-tear', 0.5, (x) => 0.4 + 0.6 * Math.sin(Math.PI * x), 0.25, 'highpass', jute ? 800 : 1500, 0.4, 0.035, 0.04)
  } else if (kind === 'heave') {
    burst('rice-shift', 0.22, (x) => Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.random()), 0.3, 'bandpass', 1500, 0.6, 0.075)
    burst('rice-cloth', 0.18, (x) => Math.sin(Math.PI * x) ** 2, 0.45, 'bandpass', jute ? 520 : 1100, 0.7, 0.07, 0.03)
  } else if (kind === 'set') {
    const o = a.createOscillator(), g = a.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(128, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.09)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.2)
    o.connect(g).connect(out)
    o.start(t); o.stop(t + 0.22)
    burst('rice-thud', 0.09, (x) => (1 - x) ** 2, 0.8, 'lowpass', 520, 0.5, 0.2)
    burst('rice-settle', 0.3, (x) => (1 - x) ** 1.6 * (0.5 + 0.5 * Math.random()), 0.12, 'highpass', 2600, 0.4, 0.05, 0.03)
  } else if (kind === 'roll') {
    const f = jute ? 700 : 2100
    burst('rice-turn', 0.2, (x) => Math.sin(Math.PI * Math.min(1, x * 1.4)) * (0.55 + 0.45 * Math.random()), jute ? 0.4 : 0.16, 'bandpass', f, 0.7, 0.1)
    burst('rice-turn', 0.16, (x) => (1 - x) * (0.5 + 0.5 * Math.random()), jute ? 0.4 : 0.16, 'bandpass', f * 1.25, 0.7, 0.07, 0.19)
  } else if (kind === 'pour') {
    // (hollow over the bottom, the note of it going up as the bin fills under it)
    const RUNS = Math.max(1, Math.round(runs * 2) / 2)
    const low = burst(`rice-body-${RUNS}`, RUNS, (x) => Math.min(1, x * 14) * Math.min(1, (1 - x) * 7) * (0.86 + 0.14 * Math.random()), 0.55, 'bandpass', 620, 0.9, 0.3, 0.12)
    low.frequency.linearRampToValueAtTime(1250, t + RUNS)
    const high = burst(`rice-hiss-${RUNS}`, RUNS, (x) => Math.min(1, x * 12) * Math.min(1, (1 - x) * 8) * (0.7 + 0.3 * Math.random()), 0.05, 'highpass', 3600, 0.3, 0.075, 0.12)
    high.frequency.linearRampToValueAtTime(4800, t + RUNS)
  } else if (kind === 'paper') { for (const l of [0, 0.17, 0.36]) burst('rice-shake', 0.1, (x) => Math.sin(Math.PI * Math.min(1, x * 1.6)) * (1 - x), 0.2, 'highpass', 1700, 0.5, 0.12, l) }
  else if (kind === 'fold') { for (const l of [0, 0.3, 0.55]) burst('rice-fold', 0.16, (x) => (1 - x) * (0.35 + 0.65 * Math.random()), 0.15, 'bandpass', 2300, 0.7, 0.09, l) }
  else if (kind === 'dip') burst('rice-dip', 0.17, (x) => Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.random()), 0.18, 'bandpass', 2400, 0.7, 0.13)
  else burst('rice-tip', 0.24, (x) => Math.min(1, x * 8) * (1 - x) * (0.55 + 0.45 * Math.random()), 0.06, 'highpass', 2900, 0.4, 0.09)
}
