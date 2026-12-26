// The kitchen's cassette torch (item 1562, the owner's 「然後烤台桌上增加噴燈，如果人多炭火生太慢，老闆或二廚會用噴燈加熱。」): the trigger's
// piezo click and the gas catching with a soft whump, then its roar (a jet of burning gas: a broad hiss over a low rumble, a little ragged),
// let die as the trigger's let go. Made as they're heard, in the one AudioContext (scene/interact/sfx), as loud as the fire's own sounds and
// the order printer's, heard from where the torch is.
import type * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'
import { noiseBuffer } from '@/shops/grill/sounds/noiseBank'

function ear(p: THREE.Vector3) {
  const h = heard(p)
  return h.near > 0.02 ? h : null
}
function out(ac: AudioContext, h: { near: number; pan: number }, gain: number) {
  const g = ac.createGain(), pan = ac.createStereoPanner()
  g.gain.value = gain * (0.35 + 0.65 * h.near)
  pan.pan.value = h.pan
  g.connect(pan).connect(ac.destination)
  return g
}
/** a burst of noise through a filter from `at`, `len` long, shaped by `shape` (its takes kept: `key`) */
function burst(ac: AudioContext, to: AudioNode, key: string, len: number, shape: (x: number) => number, type: BiquadFilterType, f: number, q: number, gain: number, at: number) {
  const n = ac.createBufferSource(), bf = ac.createBiquadFilter(), g = ac.createGain()
  n.buffer = noiseBuffer(ac, len, shape, 0, { key: `torch-${key}`, ways: 3 })
  bf.type = type
  bf.frequency.value = f
  bf.Q.value = q
  g.gain.value = gain
  n.connect(bf).connect(g).connect(to)
  n.start(at)
  return bf
}

/** the trigger squeezed: the piezo's sharp tick (a snap of high noise and a short bright ring), and a hair later the gas catching, a soft
 * low whump */
export function torchClick(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !gate('torch-click', 250)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.005, to = out(ac, h, 0.55)
    burst(ac, to, 'tick', 0.012, (x) => (1 - x) ** 6, 'highpass', 3800, 0.8, 0.7, t)
    const o = ac.createOscillator(), v = ac.createGain()
    o.type = 'triangle'
    o.frequency.value = 2900
    v.gain.setValueAtTime(0.0001, t)
    v.gain.exponentialRampToValueAtTime(0.05, t + 0.002)
    v.gain.exponentialRampToValueAtTime(0.0001, t + 0.035)
    o.connect(v).connect(to)
    o.start(t)
    o.stop(t + 0.05)
    const bf = burst(ac, to, 'whump', 0.16, (x) => Math.min(1, x * 12) * (1 - x) ** 2, 'lowpass', 260, 0.9, 0.9, t + 0.03)
    bf.frequency.setValueAtTime(260, t + 0.03)
    bf.frequency.exponentialRampToValueAtTime(900, t + 0.12)
  } catch { /* (no sound to be had) */ }
}

/** (item 1970) a gas ring lit: its sparker's three quick ticks, the gas catching round it with a soft low whump, quieter and rounder than the torch's */
export function ringLights(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !gate('ring-lights', 300)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.005, to = out(ac, h, 0.42)
    for (let i = 0; i < 3; i++) burst(ac, to, 'tick', 0.012, (x) => (1 - x) ** 6, 'highpass', 3400, 0.8, 0.5, t + i * 0.07)
    const bf = burst(ac, to, 'catch', 0.3, (x) => Math.min(1, x * 7) * (1 - x) ** 2.4, 'lowpass', 170, 0.8, 1, t + 0.2)
    bf.frequency.setValueAtTime(170, t + 0.2)
    bf.frequency.exponentialRampToValueAtTime(520, t + 0.32)
    bf.frequency.exponentialRampToValueAtTime(240, t + 0.5)
  } catch { /* (no sound to be had) */ }
}
/** (item 1973) its can coming free of its head: the catch, and what gas was left in it let go in a short falling hiss */
export function canHiss(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !gate('torch-can', 250)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.005, to = out(ac, h, 0.4)
    burst(ac, to, 'clack', 0.02, (x) => (1 - x) ** 5, 'bandpass', 1500, 1.4, 0.8, t)
    const bf = burst(ac, to, 'hiss', 0.34, (x) => Math.min(1, x * 20) * (1 - x) ** 1.8, 'highpass', 3600, 0.6, 0.34, t + 0.03)
    bf.frequency.setValueAtTime(3600, t + 0.03)
    bf.frequency.exponentialRampToValueAtTime(6400, t + 0.3)
  } catch { /* (no sound to be had) */ }
}
/** (item 1973) a new one's catch home: a dull tin knock, the click */
export function canLocks(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !gate('torch-can', 250)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.005, to = out(ac, h, 0.5)
    burst(ac, to, 'tin', 0.05, (x) => (1 - x) ** 4, 'bandpass', 620, 3.2, 0.9, t)
    burst(ac, to, 'clack', 0.02, (x) => (1 - x) ** 5, 'bandpass', 2300, 1.4, 0.9, t + 0.06)
  } catch { /* (no sound to be had) */ }
}
/** (item 1867) put out by hand: the valve's little clack */
export function torchOut(p: THREE.Vector3) {
  const h = ear(p)
  if (!h || !gate('torch-out', 200)) return
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.005, to = out(ac, h, 0.5)
    burst(ac, to, 'clack', 0.02, (x) => (1 - x) ** 5, 'bandpass', 2100, 1.4, 0.8, t)
    burst(ac, to, 'clack', 0.02, (x) => (1 - x) ** 5, 'bandpass', 1300, 1.4, 0.5, t + 0.045)
  } catch { /* (no sound to be had) */ }
}

/** how long a take of the roar is before it's played again (looped: two seconds of it, its ends of a piece) */
const ROAR_S = 2
/**
 * Its roar from now till it's stopped: a hiss (noise through a broad band round 1.1 kHz) over a rumble (the same under 300 Hz), up over a
 * tenth of a second as the flame takes; `stop` lets it die over a fifth of a second (the trigger let go). `move` keeps it to where the torch
 * is as it's played over the coals. Nothing to stop where it isn't heard
 */
export function torchRoar(p: THREE.Vector3): { stop: () => void; move: (p: THREE.Vector3) => void } {
  const none = { stop: () => {}, move: () => {} }
  const h = ear(p)
  if (!h) return none
  try {
    const ac = sharedAudio(), t = ac.currentTime + 0.01
    const g = ac.createGain(), pan = ac.createStereoPanner()
    const level = (n: number) => 0.5 * (0.35 + 0.65 * n)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(level(h.near), t + 0.12)
    pan.pan.value = h.pan
    g.connect(pan).connect(ac.destination)
    const src = ac.createBufferSource()
    // (white, its ends faded into each other so the loop's seam isn't heard)
    src.buffer = noiseBuffer(ac, ROAR_S, (x) => 0.85 + 0.15 * Math.sin(x * Math.PI * 2 * 9) * Math.sin(x * Math.PI * 2 * 3.7), 0, { key: 'torch-roar', ways: 1 })
    src.loop = true
    const hiss = ac.createBiquadFilter(), hg = ac.createGain()
    hiss.type = 'bandpass'
    hiss.frequency.value = 1100
    hiss.Q.value = 0.55
    hg.gain.value = 0.26
    const low = ac.createBiquadFilter(), lg = ac.createGain()
    low.type = 'lowpass'
    low.frequency.value = 300
    low.Q.value = 0.7
    lg.gain.value = 0.55
    src.connect(hiss).connect(hg).connect(g)
    src.connect(low).connect(lg).connect(g)
    src.start(t, Math.random() * ROAR_S)
    let done = false
    return {
      stop: () => {
        if (done) return
        done = true
        try {
          const n = ac.currentTime
          g.gain.cancelScheduledValues(n)
          g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), n)
          g.gain.exponentialRampToValueAtTime(0.0001, n + 0.2)
          src.stop(n + 0.22)
        } catch { /* (gone already) */ }
      },
      move: (q: THREE.Vector3) => {
        if (done) return
        const e = heard(q)
        pan.pan.value = e.pan
        if (ac.currentTime > t + 0.12) g.gain.value = level(e.near)
      },
    }
  } catch { return none }
}
