// The stray cats' voices (item 1204, the owner's 「會有貓咪在門口喵喵叫」), made on the spot with WebAudio (no recordings): a meow, and the
// little rolled chirp a cat gives as the one it's been calling for comes up to it; (item 1208, 「貓咪偶爾會在外面打架」) two squaring up
// to each other: the yowl, the growl, the hiss and the spit, and the screaming of the scuffle. Heard from where the cat is (sfx's heard: as
// loud as it's near the view, to the side it's on).

import * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'

let ac: AudioContext | null = null
/** the game's one context (item 576), only once it's running (no sound asked of a suspended one) */
function ctx() {
  try { ac ??= sharedAudio() } catch { ac = null }
  return ac?.state === 'running' ? ac : null
}
function out(a: AudioContext, gain: number, pan = 0) {
  const g = a.createGain()
  g.gain.value = gain
  if (pan) { const p = a.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(a.destination) } else g.connect(a.destination)
  return g
}
/**
 * (item 1263, the owner's 「貓咪打架也太大聲了」) how a fight's voices are heard: as the shop's other sounds are (sfx's heard), squared, so
 * they fall away faster the further off it is (from the room's views a fight in the street was 0.45 to 0.8 near: 0.2 to 0.65 now). Each
 * voice's gain (below) brought down to the shop's own level with it: at the view its loudest 50 ms about a meow's (-30 dBFS) and its peak
 * under -17; till then the scream peaked at -6.7, the growl and the hiss at -11, and a fight heard from the views at -12 to -16 (the room
 * with a crowd in it -17.5, the music -10.5)
 */
function fightHeard(at: THREE.Vector3) {
  const h = heard(at)
  return { near: h.near * h.near, pan: h.pan }
}
/**
 * (item 1465, the owner's 「沒見貓咪卻一直有喵喵叫的聲音」) a cat out on the street heard by one inside the shop (`wall` 1: the view's middle
 * behind the building's front, strayCat's wallOf): through the front's wood and its closed door, a third as loud (-10 dB) and dull, its high
 * half gone (the mouth's brightness and the breath); it was heard as if beside them, anywhere in the shop
 */
const THROUGH = { gain: 0.32, top: 0.55 }
const through = (wall: number) => 1 - (1 - THROUGH.gain) * Math.min(1, Math.max(0, wall))
/** a breath of noise `len` long, shaped by `shape` (0..1 along it) */
function breath(a: AudioContext, len: number, shape: (x: number) => number) {
  const b = a.createBuffer(1, Math.max(1, Math.round(a.sampleRate * len)), a.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * shape(i / d.length)
  const s = a.createBufferSource()
  s.buffer = b
  return s
}

/**
 * A meow, from the cat at `at` (the world's): a voice (a sawtooth, its harmonics shaped by two resonances, the mouth's) sliding up and down
 * over half a second or so, the resonances opening "mi" to "a" and closing to "ow" with it, a little waver in it, a breath under it.
 * `pitch` about 1 (each cat its own, a little either way), `long` 0..1 (a short questioning mew to a long drawn-out call); `eager` the
 * quicker, higher calls once it sees him coming.
 */
export function meowSound(at: THREE.Vector3, pitch = 1, long = 0.5, eager = false, wall = 0) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('meow', 350)) return
  const t = a.currentTime
  const len = (eager ? 0.36 : 0.5) + 0.32 * Math.min(1, Math.max(0, long))
  const f0 = 520 * pitch * (eager ? 1.12 : 1)
  const o = out(a, (eager ? 0.2 : 0.16) * near * through(wall), pan)
  const dull = 1 - THROUGH.top * wall
  // (the voice: up from where it starts to its top a third of the way in, then down past where it began)
  const v = a.createOscillator()
  v.type = 'sawtooth'
  v.frequency.setValueAtTime(f0 * 0.86, t)
  v.frequency.linearRampToValueAtTime(f0 * 1.32, t + len * 0.34)
  v.frequency.linearRampToValueAtTime(f0 * 1.18, t + len * 0.6)
  v.frequency.exponentialRampToValueAtTime(f0 * 0.74, t + len)
  // (a waver in it)
  const lfo = a.createOscillator(), dep = a.createGain()
  lfo.frequency.value = 6.5 + Math.random()
  dep.gain.value = f0 * 0.018
  lfo.connect(dep).connect(v.frequency)
  // (its loudness: in quickly, held, away at the end)
  const env = a.createGain()
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(1, t + 0.045)
  env.gain.setValueAtTime(1, t + len * 0.62)
  env.gain.exponentialRampToValueAtTime(0.0001, t + len)
  v.connect(env)
  // (the mouth: two resonances in parallel, "mi" to "a" to "ow")
  const f1 = a.createBiquadFilter(), f2 = a.createBiquadFilter(), g1 = a.createGain(), g2 = a.createGain()
  f1.type = f2.type = 'bandpass'
  f1.Q.value = 4.5; f2.Q.value = 6
  f1.frequency.setValueAtTime(650, t); f1.frequency.linearRampToValueAtTime(1250, t + len * 0.35); f1.frequency.linearRampToValueAtTime(720, t + len)
  f2.frequency.setValueAtTime(1900, t); f2.frequency.linearRampToValueAtTime(2700, t + len * 0.3); f2.frequency.linearRampToValueAtTime(1150, t + len)
  g1.gain.value = 1; g2.gain.value = 0.55
  // (and softened: the sawtooth's buzz taken off over the top)
  const lp = a.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(1100 * dull, t); lp.frequency.linearRampToValueAtTime(4200 * dull, t + len * 0.3); lp.frequency.linearRampToValueAtTime(1600 * dull, t + len)
  env.connect(f1).connect(g1).connect(lp)
  env.connect(f2).connect(g2).connect(lp)
  lp.connect(o)
  // (a breath under it)
  const br = breath(a, len, (x) => Math.min(1, x * 10) * (1 - x) * 0.18 * (1 - wall))
  const bf = a.createBiquadFilter()
  bf.type = 'bandpass'; bf.frequency.value = 3200; bf.Q.value = 0.8
  br.connect(bf).connect(o)
  v.start(t); lfo.start(t); br.start(t)
  v.stop(t + len + 0.05); lfo.stop(t + len + 0.05)
}

/** the little rolled "mrrp" a cat gives as the one it's called comes up to it (from `at`, the world's): a short trill rising at its end */
export function chirpSound(at: THREE.Vector3, pitch = 1, wall = 0) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('cat-chirp', 400)) return
  const t = a.currentTime, len = 0.22
  const o = out(a, 0.13 * near * through(wall), pan)
  const v = a.createOscillator()
  v.type = 'triangle'
  v.frequency.setValueAtTime(430 * pitch, t)
  v.frequency.exponentialRampToValueAtTime(760 * pitch, t + len)
  // (rolled: its loudness fluttered quickly, a cat's purring trill)
  const env = a.createGain(), roll = a.createOscillator(), rd = a.createGain()
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(0.7, t + 0.03)
  env.gain.setValueAtTime(0.7, t + len * 0.7)
  env.gain.exponentialRampToValueAtTime(0.0001, t + len)
  roll.frequency.value = 28
  rd.gain.value = 0.35
  roll.connect(rd).connect(env.gain)
  const bp = a.createBiquadFilter()
  bp.type = 'bandpass'; bp.frequency.value = 1300 * (1 - THROUGH.top * 0.6 * wall); bp.Q.value = 1.4
  v.connect(env).connect(bp).connect(o)
  v.start(t); roll.start(t)
  v.stop(t + len + 0.05); roll.stop(t + len + 0.05)
}

/**
 * (item 1208, two toms fighting on the street) the long wavering yowl they give each other in turn as they square up (a caterwaul): a rough
 * voice (a sawtooth and a lower one under it) wandering up and down over a second or two, opening and closing "ow-aa-ow", warbling; `pitch`
 * about 1 (each cat its own), `len` s
 */
export function yowlSound(at: THREE.Vector3, pitch = 1, len = 1.6, who = 0) {
  const a = ctx()
  const { near, pan } = fightHeard(at)
  if (!a || near < 0.02 || !gate(`cat-yowl-${who}`, Math.round(len * 900))) return
  const t = a.currentTime, f0 = 330 * pitch
  const o = out(a, 0.15 * near, pan)
  const v = a.createOscillator(), sub = a.createOscillator()
  v.type = sub.type = 'sawtooth'
  // (its pitch: up from low, a dip, up higher, and away down at the end)
  const fq = (k: number) => [[0, 0.74], [0.22, 1.12], [0.45, 0.94], [0.72, 1.28], [1, 0.72]].map(([x, y]) => [t + x * len, f0 * y * (k === 1 ? 1 : 0.5)])
  for (const [k, osc] of [[1, v], [0.5, sub]] as const) {
    const pts = fq(k)
    osc.frequency.setValueAtTime(pts[0][1], pts[0][0])
    for (let i = 1; i < pts.length - 1; i++) osc.frequency.linearRampToValueAtTime(pts[i][1], pts[i][0])
    osc.frequency.exponentialRampToValueAtTime(pts[pts.length - 1][1], pts[pts.length - 1][0])
  }
  // (a waver in its pitch, a warble in its loudness)
  const lfo = a.createOscillator(), dep = a.createGain(), trem = a.createOscillator(), tdep = a.createGain()
  lfo.frequency.value = 5 + Math.random() * 1.5
  dep.gain.value = f0 * 0.035
  lfo.connect(dep).connect(v.frequency)
  trem.frequency.value = 7 + Math.random() * 2
  tdep.gain.value = 0.22
  const env = a.createGain()
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(0.85, t + 0.14)
  env.gain.setValueAtTime(0.85, t + len * 0.82)
  env.gain.exponentialRampToValueAtTime(0.0001, t + len)
  trem.connect(tdep).connect(env.gain)
  const sg = a.createGain()
  sg.gain.value = 0.28
  v.connect(env); sub.connect(sg).connect(env)
  // (the mouth: "ow" opening to "aa" and closing again, twice over)
  const f1 = a.createBiquadFilter(), f2 = a.createBiquadFilter(), g2 = a.createGain(), lp = a.createBiquadFilter()
  f1.type = f2.type = 'bandpass'
  f1.Q.value = 4; f2.Q.value = 5
  f1.frequency.setValueAtTime(620, t); f1.frequency.linearRampToValueAtTime(1050, t + len * 0.3); f1.frequency.linearRampToValueAtTime(700, t + len * 0.5)
  f1.frequency.linearRampToValueAtTime(1150, t + len * 0.75); f1.frequency.linearRampToValueAtTime(560, t + len)
  f2.frequency.setValueAtTime(1500, t); f2.frequency.linearRampToValueAtTime(2300, t + len * 0.3); f2.frequency.linearRampToValueAtTime(1600, t + len * 0.5)
  f2.frequency.linearRampToValueAtTime(2500, t + len * 0.75); f2.frequency.linearRampToValueAtTime(1100, t + len)
  g2.gain.value = 0.5
  lp.type = 'lowpass'; lp.frequency.value = 3000
  env.connect(f1).connect(lp)
  env.connect(f2).connect(g2).connect(lp)
  lp.connect(o)
  const end = t + len + 0.05
  for (const s of [v, sub, lfo, trem]) { s.start(t); s.stop(end) }
}

/** (item 1208) a low growl under the stare-down: a low rattling voice (its loudness fluttered quickly), muffled, a breath through it */
export function growlSound(at: THREE.Vector3, pitch = 1, len = 1.2, who = 0) {
  const a = ctx()
  const { near, pan } = fightHeard(at)
  if (!a || near < 0.02 || !gate(`cat-growl-${who}`, Math.round(len * 900))) return
  const t = a.currentTime
  const o = out(a, 0.07 * near, pan)
  const v = a.createOscillator()
  v.type = 'sawtooth'
  v.frequency.setValueAtTime(88 * pitch, t)
  v.frequency.linearRampToValueAtTime(104 * pitch, t + len * 0.4)
  v.frequency.linearRampToValueAtTime(84 * pitch, t + len)
  const env = a.createGain(), rattle = a.createOscillator(), rd = a.createGain()
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(0.7, t + 0.16)
  env.gain.setValueAtTime(0.7, t + len * 0.8)
  env.gain.exponentialRampToValueAtTime(0.0001, t + len)
  rattle.type = 'square'
  rattle.frequency.value = 24 + Math.random() * 6
  rd.gain.value = 0.45
  rattle.connect(rd).connect(env.gain)
  const lp = a.createBiquadFilter()
  lp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = 1.2
  v.connect(env).connect(lp).connect(o)
  const br = breath(a, len, (x) => Math.min(1, x * 6) * (1 - x) * 0.25)
  const bf = a.createBiquadFilter()
  bf.type = 'bandpass'; bf.frequency.value = 500; bf.Q.value = 0.9
  br.connect(bf).connect(o)
  v.start(t); rattle.start(t); br.start(t)
  v.stop(t + len + 0.05); rattle.stop(t + len + 0.05)
}

/** (item 1208) a hiss (a long breath through its teeth, high and harsh), or a spit (`spit`: sharp and short, a swat's) */
export function hissSound(at: THREE.Vector3, spit = false, who = 0) {
  const a = ctx()
  const { near, pan } = fightHeard(at)
  if (!a || near < 0.02 || !gate(`cat-hiss-${who}`, spit ? 180 : 500)) return
  const t = a.currentTime, len = spit ? 0.16 : 0.55 + Math.random() * 0.35
  const o = out(a, (spit ? 0.15 : 0.085) * near, pan)
  const n = breath(a, len, spit ? (x) => (x < 0.08 ? x / 0.08 : Math.exp(-(x - 0.08) * 9)) : (x) => Math.min(1, x * 14) * Math.min(1, (1 - x) * 4))
  const hp = a.createBiquadFilter(), bp = a.createBiquadFilter()
  hp.type = 'highpass'; hp.frequency.value = spit ? 1800 : 2600
  bp.type = 'bandpass'; bp.frequency.value = spit ? 3400 : 5200; bp.Q.value = 0.7
  n.connect(hp).connect(bp).connect(o)
  n.start(t)
}

/** (item 1208) the scuffle: both screaming at once, two harsh voices jumping about in pitch, a hiss of breath through them */
export function screechSound(at: THREE.Vector3, len = 2) {
  const a = ctx()
  const { near, pan } = fightHeard(at)
  if (!a || near < 0.02 || !gate('cat-screech', Math.round(len * 900))) return
  const t = a.currentTime
  const o = out(a, 0.06 * near, pan)
  const lp = a.createBiquadFilter(), bp = a.createBiquadFilter()
  lp.type = 'lowpass'; lp.frequency.value = 3400
  bp.type = 'peaking'; bp.frequency.value = 1500; bp.gain.value = 6; bp.Q.value = 1.2
  bp.connect(lp).connect(o)
  const end = t + len + 0.05
  for (const f0 of [620, 880]) {
    const v = a.createOscillator(), env = a.createGain()
    v.type = 'sawtooth'
    // (its pitch jumping about: a new one every 40-110 ms, slid to)
    let x = t
    v.frequency.setValueAtTime(f0, t)
    while (x < t + len) { x += 0.04 + Math.random() * 0.07; v.frequency.linearRampToValueAtTime(f0 * (0.7 + Math.random() * 0.75), x) }
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(0.5, t + 0.05)
    // (its loudness in fits)
    let y = t + 0.05
    while (y < t + len - 0.1) { y += 0.08 + Math.random() * 0.12; env.gain.linearRampToValueAtTime(0.25 + Math.random() * 0.3, y) }
    env.gain.exponentialRampToValueAtTime(0.0001, t + len)
    v.connect(env).connect(bp)
    v.start(t); v.stop(end)
  }
  const n = breath(a, len, (x) => Math.min(1, x * 10) * (1 - x) * (0.5 + 0.5 * Math.random()))
  const hp = a.createBiquadFilter()
  hp.type = 'highpass'; hp.frequency.value = 2200
  n.connect(hp).connect(o)
  n.start(t)
}

/**
 * (item 1705, a fight's scuffle a cartoon's brawl: game/world/catBrawl) its cloud bursting out round the two: a soft low thump under a
 * puff of breath falling away (a cushion hit), or (`small`) its breaking up, a breath only, softer
 */
export function poofSound(at: THREE.Vector3, small = false) {
  const a = ctx()
  const { near, pan } = fightHeard(at)
  if (!a || near < 0.02 || !gate(small ? 'cat-poof-small' : 'cat-poof', 250)) return
  const t = a.currentTime, len = small ? 0.35 : 0.5
  const o = out(a, (small ? 0.08 : 0.16) * near, pan)
  const n = breath(a, len, (x) => (x < 0.04 ? x / 0.04 : Math.exp(-(x - 0.04) * (small ? 6 : 8))))
  const lp = a.createBiquadFilter()
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(small ? 1400 : 2400, t); lp.frequency.exponentialRampToValueAtTime(300, t + len)
  n.connect(lp).connect(o)
  n.start(t)
  if (small) return
  const v = a.createOscillator(), env = a.createGain()
  v.type = 'sine'
  v.frequency.setValueAtTime(150, t); v.frequency.exponentialRampToValueAtTime(55, t + 0.18)
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(0.9, t + 0.01)
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
  v.connect(env).connect(o)
  v.start(t); v.stop(t + 0.25)
}
/** (item 1705) a blow landing in the brawl (a star out of the cloud): a quick dull thwack, a bonk falling in pitch */
export function thwackSound(at: THREE.Vector3, pitch = 1) {
  const a = ctx()
  const { near, pan } = fightHeard(at)
  if (!a || near < 0.02 || !gate('cat-thwack', 90)) return
  const t = a.currentTime
  const o = out(a, 0.11 * near, pan)
  const v = a.createOscillator(), env = a.createGain()
  v.type = 'triangle'
  v.frequency.setValueAtTime(520 * pitch, t); v.frequency.exponentialRampToValueAtTime(190 * pitch, t + 0.09)
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(0.7, t + 0.005)
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.12)
  v.connect(env).connect(o)
  v.start(t); v.stop(t + 0.14)
  const n = breath(a, 0.05, (x) => 1 - x)
  const bp = a.createBiquadFilter()
  bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.9
  n.connect(bp).connect(o)
  n.start(t)
}
