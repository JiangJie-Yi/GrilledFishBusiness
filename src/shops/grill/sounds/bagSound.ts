// The takeaways' warm bag's sounds (item 1952), made on the spot with WebAudio as the room's others are (riceSound.ts): the hook-and-loop on its flap torn open (a quick run of tiny
// catches), its lid flopping over behind it (a soft slap of padded cloth), shut again (the slap, the hooks pressed home), a pat on it, a paper bag stood in it or drawn out (kraft paper
// against the foil). Each as loud as it is near the view, off to its side.
import * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'
import { noiseBuffer } from './noiseBank'

export type BagSound = 'rip' | 'flop' | 'shut' | 'pat' | 'paper'
let ac: AudioContext | null = null
function ctx() {
  if (ac) return ac.state === 'running' ? ac : null
  try { ac = sharedAudio() } catch { ac = null }
  if (ac?.state === 'suspended') void ac.resume()
  return ac?.state === 'running' ? ac : null
}
const AT = new THREE.Vector3()

export function bagSound(at: THREE.Vector3, kind: BagSound) {
  const a = ctx()
  const { near, pan } = heard(AT.copy(at))
  if (!a || near < 0.02 || !gate(`warmbag-${kind}`, 160)) return
  const t = a.currentTime, out = a.createGain(), side = a.createStereoPanner()
  out.gain.value = near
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
  }
  if (kind === 'rip') {
    // (catch after catch letting go, a little quicker and higher as it comes away)
    burst('warmbag-rip', 0.3, (x) => (0.25 + 0.75 * (Math.sin(x * x * 150 + x * 130) > 0 ? 1 : 0)) * Math.min(1, x * 12) * Math.min(1, (1 - x) * 5) * (0.7 + 0.3 * Math.random()), 0.12, 'bandpass', 3100, 0.55, 0.2)
    burst('warmbag-tear', 0.26, (x) => Math.sin(Math.PI * x) * (0.5 + 0.5 * Math.random()), 0.05, 'highpass', 5200, 0.4, 0.05, 0.02)
  } else if (kind === 'flop') {
    burst('warmbag-flop', 0.16, (x) => (1 - x) ** 2.4, 0.9, 'lowpass', 360, 0.5, 0.34)
    burst('warmbag-foil', 0.2, (x) => (1 - x) ** 2 * (0.3 + 0.7 * Math.random()), 0.1, 'highpass', 3400, 0.4, 0.045, 0.015)
  } else if (kind === 'shut') {
    burst('warmbag-shut', 0.15, (x) => (1 - x) ** 2.2, 0.88, 'lowpass', 430, 0.6, 0.38)
    burst('warmbag-hooks', 0.11, (x) => (1 - x) * (Math.random() > 0.45 ? 1 : 0.2), 0.12, 'bandpass', 2700, 0.7, 0.08, 0.045)
  } else if (kind === 'pat') burst('warmbag-pat', 0.11, (x) => (1 - x) ** 2.6, 0.86, 'lowpass', 520, 0.6, 0.26)
  else for (const l of [0, 0.09, 0.2]) burst('warmbag-paper', 0.13, (x) => Math.sin(Math.PI * Math.min(1, x * 1.7)) * (1 - x) * (0.4 + 0.6 * Math.random()), 0.16, 'bandpass', 2500, 0.6, 0.085, l)
}
