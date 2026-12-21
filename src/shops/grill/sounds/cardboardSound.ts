// (item 1786) the cardboard box by the steps as a kitten plays in it (guestbar/catBox, strayCat), made on the spot with WebAudio (no
// recordings): the hollow thud of it landing in it (or springing out: softer), the dry pat of a paw on its flap, the scratch of its claws on
// the cardboard as it rolls about. Heard from where the box is (sfx's heard: as loud as it's near the view, to the side it's on), through
// the shop's front from inside, as the cat's own voice is (catSound's `wall`).
import * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'

let ac: AudioContext | null = null
/** the game's one context, only once it's running */
function ctx() {
  try { ac ??= sharedAudio() } catch { ac = null }
  return ac?.state === 'running' ? ac : null
}
/** heard through the shop's front (`wall` 1: the view inside): a third as loud, as the cat's voice is */
const through = (wall: number) => 1 - 0.68 * Math.min(1, Math.max(0, wall))
/** a burst of noise `len` long, falling away as `fall` has it (0..1 along it) */
function burst(a: AudioContext, len: number, fall: (x: number) => number) {
  const b = a.createBuffer(1, Math.max(1, Math.round(a.sampleRate * len)), a.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * fall(i / d.length)
  const s = a.createBufferSource()
  s.buffer = b
  return s
}
function out(a: AudioContext, gain: number, pan: number) {
  const g = a.createGain(), p = a.createStereoPanner()
  g.gain.value = gain; p.pan.value = pan
  g.connect(p).connect(a.destination)
  return g
}

/** a kitten landing in it (`k` 1) or springing out of it (less): a soft hollow thud, the box's walls and floor booming low under a dull slap */
export function boxThump(at: THREE.Vector3, k = 1, wall = 0) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('cardboard-thump', 200)) return
  const t = a.currentTime, o = out(a, 0.16 * k * near * through(wall), pan)
  // (the box's boom: a low note dropping and dying in a tenth of a second)
  const v = a.createOscillator(), vg = a.createGain()
  v.type = 'sine'
  v.frequency.setValueAtTime(150, t); v.frequency.exponentialRampToValueAtTime(85, t + 0.12)
  vg.gain.setValueAtTime(0.0001, t); vg.gain.exponentialRampToValueAtTime(0.9, t + 0.006); vg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14)
  v.connect(vg).connect(o)
  v.start(t); v.stop(t + 0.16)
  // (the slap of its paws on the cardboard: noise, dulled)
  const n = burst(a, 0.07, (x) => Math.pow(1 - x, 3)), lp = a.createBiquadFilter(), ng = a.createGain()
  lp.type = 'lowpass'; lp.frequency.value = 900 * (1 - 0.4 * wall); lp.Q.value = 0.7
  ng.gain.value = 0.55
  n.connect(lp).connect(ng).connect(o)
  n.start(t)
}
/** a paw patting its flap: a dry little tap */
export function boxPat(at: THREE.Vector3, wall = 0) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('cardboard-pat', 120)) return
  const t = a.currentTime, o = out(a, 0.07 * near * through(wall), pan)
  const n = burst(a, 0.035, (x) => Math.pow(1 - x, 4)), bp = a.createBiquadFilter()
  bp.type = 'bandpass'; bp.frequency.value = 1500 * (1 - 0.4 * wall); bp.Q.value = 1.1
  n.connect(bp).connect(o)
  n.start(t)
}
/** its claws on the cardboard as it rolls and wriggles in it: a short scratchy rasp */
export function boxScratch(at: THREE.Vector3, wall = 0) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('cardboard-scratch', 260)) return
  const t = a.currentTime, len = 0.16, o = out(a, 0.045 * near * through(wall), pan)
  // (a rasp: noise gated quickly on and off, a claw's catches)
  const n = burst(a, len, (x) => Math.sin(Math.PI * x) * (0.55 + 0.45 * Math.sign(Math.sin(x * 90)))), bp = a.createBiquadFilter()
  bp.type = 'bandpass'; bp.frequency.value = 2600 * (1 - 0.45 * wall); bp.Q.value = 0.9
  n.connect(bp).connect(o)
  n.start(t)
}
