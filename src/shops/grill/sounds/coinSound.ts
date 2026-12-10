// Coins knocking together: the koban heaped in the cats' stand's cupboard (item 1397).
import type * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'

/** what a thin gold plate rings at when it's struck, over its lowest (they don't fit each other, as a bell's don't: a coin's 'chink'), and how loud each */
const RINGS = [[1, 1], [1.58, 0.6], [2.37, 0.38], [3.3, 0.16]] as const
/**
 * `n` coins knocked together over `len` s at `p`, the first few quick and loud, the rest after them one by one and fainter (sliding back to
 * rest): each one's ring its own, a few of them together a jingle. `low` what they ring at (Hz: a koban's, the length of a finger, lower
 * than a small coin's)
 */
export function jingleSound(p: THREE.Vector3, n = 8, len = 0.5, gain = 1, low = 2100) {
  const h = heard(p)
  if (h.near < 0.02 || !gate('coins', 90)) return
  try {
    const ac = sharedAudio(), t0 = ac.currentTime + 0.005, pan = ac.createStereoPanner(), to = ac.createGain()
    pan.pan.value = h.pan
    to.gain.value = 0.05 * gain * (0.35 + 0.65 * h.near)
    to.connect(pan).connect(ac.destination)
    for (let i = 0; i < n; i++) {
      const k = i / Math.max(1, n - 1), t = t0 + len * k ** 1.5 + Math.random() * 0.018, f = low * (0.82 + Math.random() * 0.62), v = (1 - 0.75 * k) * (0.6 + Math.random() * 0.4)
      for (const [r, g] of RINGS) {
        const o = ac.createOscillator(), a = ac.createGain(), die = (0.05 + Math.random() * 0.12) / Math.sqrt(r)
        o.frequency.value = f * r
        a.gain.setValueAtTime(0.0001, t)
        a.gain.exponentialRampToValueAtTime(v * g, t + 0.0015)
        a.gain.exponentialRampToValueAtTime(0.0001, t + die)
        o.connect(a).connect(to)
        o.start(t)
        o.stop(t + die + 0.01)
      }
    }
  } catch { /* (no sound to be had) */ }
}
