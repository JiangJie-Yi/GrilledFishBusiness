// (item 2032, the owner's 「老闆會騎著機車外出採買生鮮食」) The owner's scooter as it's heard, made on the spot with WebAudio (no recordings): its one-cylinder engine (a run of single putts, a little
// uneven, quicker and higher as it's revved), and all that he does at it: his helmet's strap, the stand's clack, the curb under a wheel, the kick, the box's lid. Heard from where it is (sfx's
// heard), duller and quieter from inside, through the shop's front (`wall` 1), as the suppliers' truck is (sounds/vanSound).
import * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'
import { replaces } from '@/scene/kit/hot'

let ac: AudioContext | null = null
/** the game's one context, only once it's running */
function ctx() {
  try { ac ??= sharedAudio() } catch { ac = null }
  return ac?.state === 'running' ? ac : null
}
/** through the shop's front: what's left of it, and what's left of its top */
const through = (wall: number) => 1 - 0.55 * Math.min(1, Math.max(0, wall)), dulled = (wall: number) => 1 - 0.55 * Math.min(1, Math.max(0, wall))

// ---- its engine
/** ticking over: so many putts a second, and so many of them in the loop */
const IDLE = 11.5, PUTTS = 8
let run: { loop: AudioBufferSourceNode; low: BiquadFilterNode; level: GainNode; pan: StereoPannerNode } | null = null
const said = { level: 0, revs: 0 }
function putts(a: AudioContext) {
  const each = Math.floor(a.sampleRate / IDLE), b = a.createBuffer(1, each * PUTTS, a.sampleRate), d = b.getChannelData(0)
  for (let k = 0; k < PUTTS; k++) {
    // (no two quite as loud, nor quite on the beat)
    const loud = 0.82 + 0.18 * Math.sin(k * 2.4 + 0.7), at = k * each + Math.floor(each * 0.05 * (1 + Math.sin(k * 3.7)))
    for (let i = 0; i < each && at + i < d.length; i++) {
      const t = i / a.sampleRate
      d[at + i] += loud * (0.95 * Math.exp(-t * 46) * Math.sin(2 * Math.PI * 92 * t) + 0.34 * Math.exp(-t * 60) * Math.sin(2 * Math.PI * 214 * t + 0.6) + 0.3 * Math.exp(-t * 210) * (Math.random() * 2 - 1))
    }
  }
  return b
}
/** the engine as it is, each frame: `revs` 0 off, 1 ticking over, about 3 flat out; `loud` how much of it's left, further down the road than `at` (0..1) */
export function scooterEngine(revs: number, at: THREE.Vector3, wall = 0, loud = 1) {
  if (revs <= 0 && said.level <= 0) return
  const a = ctx()
  if (!a) return
  const { near, pan } = heard(at), level = revs > 0 ? near * through(wall) * loud : 0
  if (Math.abs(level - said.level) < 0.008 && Math.abs(revs - said.revs) < 0.02 && !(level === 0 && said.level > 0)) return
  said.level = level; said.revs = revs
  if (!run) {
    if (level <= 0) return
    const loop = a.createBufferSource(), low = a.createBiquadFilter(), gain = a.createGain(), p = a.createStereoPanner()
    loop.buffer = putts(a); loop.loop = true
    low.type = 'lowpass'; low.frequency.value = 700; low.Q.value = 0.8
    gain.gain.value = 0
    loop.connect(low).connect(gain).connect(p).connect(a.destination)
    loop.start()
    run = { loop, low, level: gain, pan: p }
  }
  const t = a.currentTime
  run.loop.playbackRate.setTargetAtTime(revs > 0 ? 0.62 + 0.38 * revs : 0.5, t, revs > 0 ? 0.07 : 0.16)
  run.low.frequency.setTargetAtTime((520 + 420 * revs) * dulled(wall), t, 0.1)
  run.level.gain.setTargetAtTime(0.17 * level * (revs > 0 ? 0.62 + 0.2 * revs : 0), t, revs > 0 ? 0.05 : 0.1)
  run.pan.pan.setTargetAtTime(pan, t, 0.1)
}
// (let go of when a hot update swaps this module for a new copy)
replaces(import.meta.hot, () => {
  if (!run) return
  try { run.loop.stop() } catch { /* (already stopped) */ }
  run.pan.disconnect()
  run = null
})

// ---- what he does at it, each made of a few of these: a low knock (from one note down to another), a breath of noise through a band, a thin ring of metal. All: s after, .., s long, how loud
type Part = ['knock', number, number, number, number, number] | ['noise', number, number, number, number, number] | ['ring', number, number, number, number]
const SOUNDS = {
  strap: [['ring', 0, 3100, 0.03, 0.16], ['noise', 0, 3400, 3, 0.02, 0.5], ['ring', 0.045, 2500, 0.05, 0.2]],
  toss: [['noise', 0, 900, 0.7, 0.24, 0.16]],
  pok: [['knock', 0, 460, 300, 0.07, 0.75], ['noise', 0, 1500, 1.4, 0.03, 0.4], ['knock', 0.012, 230, 150, 0.09, 0.4]],
  upright: [['knock', 0.05, 120, 74, 0.13, 0.35], ['noise', 0, 620, 1.2, 0.1, 0.18], ['ring', 0.09, 1240, 0.08, 0.05]],
  stand: [['ring', 0, 2140, 0.09, 0.22], ['ring', 0.004, 3320, 0.06, 0.12], ['noise', 0, 2600, 1.6, 0.03, 0.55], ['knock', 0.006, 210, 120, 0.08, 0.6]],
  bump: [['knock', 0, 128, 62, 0.15, 0.95], ['noise', 0, 460, 0.9, 0.06, 0.4], ['ring', 0.03, 1780, 0.05, 0.07], ['ring', 0.075, 1960, 0.05, 0.05]],
  hop: [['knock', 0, 104, 60, 0.14, 0.7], ['noise', 0.01, 540, 1, 0.09, 0.26]],
  kick: [['noise', 0, 1250, 1.8, 0.05, 0.5], ['knock', 0.02, 170, 84, 0.12, 0.8], ['noise', 0.075, 780, 1.6, 0.06, 0.4], ['knock', 0.1, 128, 70, 0.1, 0.5]],
  catch: [['knock', 0, 150, 66, 0.2, 1], ['noise', 0, 520, 0.8, 0.14, 0.55]],
  off: [['noise', 0.12, 1900, 2, 0.03, 0.2], ['ring', 0.12, 2600, 0.03, 0.08]],
  heave: [['knock', 0, 118, 66, 0.12, 0.75], ['ring', 0.018, 1820, 0.05, 0.07], ['noise', 0, 700, 1, 0.06, 0.3]],
  open: [['noise', 0, 2700, 0.9, 0.09, 0.34], ['noise', 0.24, 620, 0.9, 0.09, 0.34], ['knock', 0.26, 150, 96, 0.08, 0.3]],
  shut: [['knock', 0, 134, 82, 0.12, 0.7], ['noise', 0, 520, 0.8, 0.08, 0.5], ['noise', 0.05, 2600, 1, 0.05, 0.18]],
  hair: [['knock', 0.06, 250, 420, 0.13, 0.2]],
} satisfies Record<string, Part[]>
export type ScooterSound = keyof typeof SOUNDS

/** its horn, a small one's one flat buzzing note: a short toot; at night (`hush`) hardly touched */
export function scooterHorn(at: THREE.Vector3, wall = 0, hush = false) {
  const a = ctx(), { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('scooter-horn', 700)) return
  const t = a.currentTime, len = hush ? 0.07 : 0.15, all = a.createGain(), p = a.createStereoPanner(), low = a.createBiquadFilter(), g = a.createGain()
  all.gain.value = (hush ? 0.028 : 0.065) * near * through(wall); p.pan.value = pan
  low.type = 'lowpass'; low.frequency.value = (hush ? 1100 : 1700) * dulled(wall)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.012); g.gain.setValueAtTime(0.5, t + len - 0.03); g.gain.linearRampToValueAtTime(0, t + len)
  g.connect(low).connect(all).connect(p).connect(a.destination)
  for (const f of [466, 471]) {
    const v = a.createOscillator()
    v.type = 'sawtooth'; v.frequency.value = f
    v.connect(g)
    v.start(t); v.stop(t + len + 0.02)
  }
}

export function scooterSound(what: ScooterSound, at: THREE.Vector3, wall = 0, loud = 1) {
  const a = ctx(), { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate(`scooter-${what}`, 90)) return
  const t0 = a.currentTime, all = a.createGain(), p = a.createStereoPanner(), top = a.createBiquadFilter()
  all.gain.value = 0.17 * loud * near * through(wall); p.pan.value = pan
  top.type = 'lowpass'; top.frequency.value = 7000 * dulled(wall) ** 2
  top.connect(all).connect(p).connect(a.destination)
  for (const part of SOUNDS[what] as readonly Part[]) {
    const g = a.createGain(), t = t0 + part[1]
    g.connect(top)
    if (part[0] === 'noise') {
      const [, , hz, q, len, gain] = part, b = a.createBuffer(1, Math.max(1, Math.round(a.sampleRate * len)), a.sampleRate), d = b.getChannelData(0), s = a.createBufferSource(), bp = a.createBiquadFilter()
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2.4
      bp.type = 'bandpass'; bp.frequency.value = hz; bp.Q.value = q
      s.buffer = b; g.gain.value = gain * 1.6
      s.connect(bp).connect(g)
      s.start(t)
    } else {
      const [len, gain] = part[0] === 'knock' ? [part[4], part[5]] : [part[3], part[4]], v = a.createOscillator()
      v.type = part[0] === 'knock' ? 'sine' : 'triangle'
      v.frequency.setValueAtTime(part[2], t)
      if (part[0] === 'knock') v.frequency.exponentialRampToValueAtTime(part[3], t + len)
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
      v.connect(g)
      v.start(t); v.stop(t + len + 0.02)
    }
  }
}
