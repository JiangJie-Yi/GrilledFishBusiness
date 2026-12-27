// The rice-ball counter's sounds as it's put away and set out (item 1972), made on the spot with WebAudio as the room's others are (riceSound.ts): the case's glass lid let down on its frame
// (a dull ring), the cloth shaken out and tied, the cold cupboard's door (a suck, a clap), the toppings' box slid in on wood, the daikon set down, the knife into its block, the nori box's
// lid, the hand water poured out into the pail and scooped up again, its bowl stood on its rim, the cloth wiped over wood, the board stood up at the back. Item 1989: the fryer's baskets on
// their bar or the rack's wires, its steel cover down on the tank, the ladle laid by, the soup's gas shut off, its pot off its iron claws and on them again, what was left in it poured out, its
// wooden lid. Each as loud as the counter's near the view, off to its side.
import * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'
import type { CareSound } from '@/game/staff/counterRound'
import { noiseBuffer } from './noiseBank'

let ac: AudioContext | null = null
function ctx() {
  if (ac) return ac.state === 'running' ? ac : null
  try { ac = sharedAudio() } catch { ac = null }
  if (ac?.state === 'suspended') void ac.resume()
  return ac?.state === 'running' ? ac : null
}
const AT = new THREE.Vector3()

export function counterSound(at: THREE.Vector3, kind: CareSound) {
  const a = ctx()
  const { near, pan } = heard(AT.copy(at))
  if (!a || near < 0.02 || !gate(`counter-${kind}`, 90)) return
  const t = a.currentTime, out = a.createGain(), side = a.createStereoPanner()
  out.gain.value = near
  side.pan.value = pan
  out.connect(side).connect(a.destination)
  const burst = (key: string, s: number, shape: (x: number) => number, smooth: number, type: BiquadFilterType, f: number, q: number, gain: number, late = 0) => {
    const n = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain()
    n.buffer = noiseBuffer(a, s, shape, smooth, { key, ways: 3 })
    b.type = type; b.frequency.value = f; b.Q.value = q
    g.gain.value = gain
    n.connect(b).connect(g).connect(out)
    n.start(t + late)
    return b
  }
  /** a short note that dies away: wood low and dull, glass and steel high and longer */
  const note = (f: number, gain: number, s = 0.13, late = 0, type: OscillatorType = 'sine', from = 1.25) => {
    const o = a.createOscillator(), g = a.createGain()
    o.type = type
    o.frequency.setValueAtTime(f * from, t + late); o.frequency.exponentialRampToValueAtTime(f, t + late + Math.min(0.05, s / 2))
    g.gain.setValueAtTime(0, t + late); g.gain.linearRampToValueAtTime(gain, t + late + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, t + late + s)
    o.connect(g).connect(out)
    o.start(t + late); o.stop(t + late + s + 0.02)
  }
  const wood = (f: number, gain: number, late = 0) => { note(f, gain, 0.12, late); burst('counter-tap', 0.03, (x) => (1 - x) ** 3, 0.3, 'bandpass', f * 5, 1.2, gain * 0.9, late) }
  if (kind === 'glass') { note(1240, 0.035, 0.24, 0, 'sine', 1.02); note(2310, 0.016, 0.16, 0.004, 'sine', 1.02); wood(230, 0.05) }
  else if (kind === 'cloth') burst('counter-cloth', 0.2, (x) => Math.sin(Math.PI * Math.min(1, x * 1.5)) * (1 - x), 0.45, 'bandpass', 1100, 0.6, 0.11)
  else if (kind === 'tie') { for (const l of [0, 0.16]) burst('counter-knot', 0.13, (x) => (1 - x) * Math.min(1, x * 9), 0.35, 'bandpass', 1500, 0.8, 0.12, l) }
  else if (kind === 'fridge') { burst('counter-seal', 0.09, (x) => (1 - x) ** 2, 0.5, 'bandpass', 700, 1.1, 0.16); burst('counter-swing', 0.3, (x) => Math.sin(Math.PI * x), 0.8, 'lowpass', 380, 0.5, 0.07, 0.05) }
  else if (kind === 'fridgeShut') { burst('counter-puff', 0.1, (x) => (1 - x) ** 2, 0.8, 'lowpass', 360, 0.5, 0.2); wood(120, 0.09, 0.012) }
  else if (kind === 'stow') { burst('counter-slide', 0.24, (x) => Math.min(1, x * 6) * (1 - x) ** 0.5, 0.4, 'bandpass', 820, 0.8, 0.1); wood(170, 0.07, 0.22) }
  else if (kind === 'veg') { wood(140, 0.06); burst('counter-veg', 0.07, (x) => (1 - x) ** 2, 0.7, 'lowpass', 600, 0.5, 0.12) }
  else if (kind === 'knife') { burst('counter-blade', 0.16, (x) => Math.min(1, x * 5) * (1 - x), 0.05, 'highpass', 4200, 0.5, 0.045); wood(260, 0.07, 0.13) }
  else if (kind === 'lid') { burst('counter-lid', 0.13, (x) => Math.sin(Math.PI * x), 0.35, 'bandpass', 1000, 0.8, 0.06); wood(330, 0.045, 0.11) }
  else if (kind === 'water') {
    const w = burst('counter-water', 0.5, (x) => Math.min(1, x * 8) * Math.min(1, (1 - x) * 4) * (0.8 + 0.2 * Math.random()), 0.3, 'bandpass', 900, 0.7, 0.2)
    w.frequency.linearRampToValueAtTime(1500, t + 0.5)
    for (let i = 0; i < 4; i++) note(420 + 160 * Math.random(), 0.02, 0.07, 0.12 + i * 0.09, 'sine', 0.7)
  } else if (kind === 'fill') { burst('counter-fill', 0.34, (x) => Math.sin(Math.PI * x), 0.5, 'lowpass', 700, 0.7, 0.2); for (let i = 0; i < 3; i++) note(360 + 90 * i, 0.03, 0.09, 0.1 + i * 0.08, 'sine', 0.6) }
  else if (kind === 'bowl') { note(820, 0.03, 0.18, 0, 'sine', 1.03); wood(210, 0.07) }
  else if (kind === 'wipe') burst('counter-wipe', 0.34, (x) => Math.sin(Math.PI * x) * (0.8 + 0.2 * Math.random()), 0.3, 'bandpass', 1900, 0.5, 0.055)
  else if (kind === 'baskets') { for (const l of [0, 0.035, 0.09]) { note(1750 + 420 * Math.random(), 0.02, 0.13, l, 'triangle', 1.01); burst('counter-wires', 0.05, (x) => (1 - x) ** 2, 0.1, 'highpass', 3200, 0.7, 0.05, l) } }
  // (a thin steel sheet let down on steel: a dull clap under a short ring)
  else if (kind === 'cover') { note(610, 0.05, 0.34, 0, 'triangle', 1.01); note(1420, 0.022, 0.26, 0.006, 'sine', 1.01); burst('counter-sheet', 0.12, (x) => (1 - x) ** 2, 0.25, 'bandpass', 1300, 0.7, 0.16); wood(190, 0.06, 0.004) }
  else if (kind === 'ladle') { note(1980, 0.022, 0.2, 0, 'sine', 1.02); note(2900, 0.01, 0.14, 0.01, 'sine', 1.02); wood(260, 0.04) }
  else if (kind === 'gas') { burst('counter-cock', 0.03, (x) => (1 - x) ** 2, 0.1, 'bandpass', 2400, 1.2, 0.09); burst('counter-out', 0.16, (x) => (1 - x) ** 2, 0.7, 'lowpass', 420, 0.6, 0.13, 0.05) }
  else if (kind === 'potUp') { note(420, 0.03, 0.2, 0, 'triangle', 1.02); wood(150, 0.05) }
  else if (kind === 'potDown') { note(380, 0.06, 0.3, 0, 'triangle', 1.02); note(1130, 0.02, 0.2, 0.01, 'sine', 1.01); wood(120, 0.1) }
  else if (kind === 'soup') {
    // (poured out in one go, deeper than the bowl's water, falling off to a trickle)
    const w = burst('counter-soup', 1.15, (x) => Math.min(1, x * 7) * Math.min(1, (1 - x) * 2.2) * (0.78 + 0.22 * Math.random()), 0.35, 'bandpass', 520, 0.6, 0.26)
    w.frequency.linearRampToValueAtTime(980, t + 1.1)
    for (let i = 0; i < 8; i++) note(300 + 190 * Math.random(), 0.024, 0.08, 0.14 + i * 0.11, 'sine', 0.7)
  } else if (kind === 'potLid') { burst('counter-lid', 0.16, (x) => Math.sin(Math.PI * x), 0.35, 'bandpass', 760, 0.8, 0.07); wood(240, 0.08, 0.1) }
  else { wood(160, 0.09); wood(205, 0.045, 0.06) }
}
