// The stone lantern's candle's sounds (item 1388, the owner's 「門口石燈籠，也可手動打開，自己點蠟燭，會慢慢燒完(比照真實生活)」), made on
// the spot with WebAudio as the room's others are (restroomSound.ts): its window's little wooden door swung open and shut, a match struck
// (a rasp along the striker, the head flaring with a hiss), and a breath blowing the flame out. Each as loud as the lantern's near the view,
// off to its side; all of them only as the door's swung or the match is struck there, by the owner or the player's hand, never on their own.
// (Item 1652) the matchbox kept in it: its card drawer slid out and back, the box set down on the stone. (Item 1811) the flame pinched out
// between two fingers (no breath now), the matches rattling as the box is clicked.

import * as THREE from 'three'
import { gate, heard, sharedAudio } from '@/scene/interact/sfx'
import { noiseBuffer } from './noiseBank'

let ac: AudioContext | null = null
function ctx() {
  if (ac) return ac.state === 'running' ? ac : null
  // (the game's one context (item 576))
  try { ac = sharedAudio() } catch { ac = null }
  if (ac?.state === 'suspended') void ac.resume()
  return ac?.state === 'running' ? ac : null
}
function out(a: AudioContext, gain: number, pan = 0) {
  const g = a.createGain()
  g.gain.value = gain
  if (pan) { const p = a.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(a.destination) } else g.connect(a.destination)
  return g
}
/** a burst of noise shaped by `shape` (0 to 1 through it), one of a few made the first times and kept (noiseBank) */
function burst(a: AudioContext, seconds: number, shape: (t: number) => number, smooth: number, key: string) {
  const s = a.createBufferSource()
  s.buffer = noiseBuffer(a, seconds, shape, smooth, { key, ways: 3 })
  return s
}

/** the little door of its window swung open (a dry creak of its wooden pin, short) or shut (a soft knock of wood on its frame) */
export function lanternDoorSound(at: THREE.Vector3, opening: boolean) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate(`lantern-door${opening ? 1 : 0}`, 200)) return
  const t = a.currentTime, o = out(a, 0.22 * near, pan)
  if (opening) {
    // (the pin turning in its hole: a few dry ticks close together, under a short squeak that rises a little)
    for (let i = 0; i < 4; i++) {
      const k = burst(a, 0.012, (x) => (1 - x) ** 2, 0.2, 'lantern-tick')
      const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1600 + 260 * i; bp.Q.value = 3
      const g = a.createGain(); g.gain.value = 0.5 - 0.08 * i
      k.connect(bp).connect(g).connect(o); k.start(t + 0.035 * i)
    }
    const sq = a.createOscillator(), sg = a.createGain()
    sq.type = 'triangle'
    sq.frequency.setValueAtTime(720, t); sq.frequency.linearRampToValueAtTime(860, t + 0.16)
    sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(0.05, t + 0.03); sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
    sq.connect(sg).connect(o); sq.start(t); sq.stop(t + 0.2)
  } else {
    // (wood on wood: a knock with a little body under it, and the frame's answer a moment on, softer)
    for (const [dt, g0] of [[0, 1], [0.05, 0.35]] as const) {
      const k = burst(a, 0.03, (x) => (1 - x) ** 3, 0.35, 'lantern-knock')
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900
      const g = a.createGain(); g.gain.value = 1.4 * g0
      k.connect(lp).connect(g).connect(o); k.start(t + dt)
    }
  }
}

/** a match struck: its head rasped along the striker (a short rising scrape), then flaring (a hiss that swells and settles) */
export function matchStrikeSound(at: THREE.Vector3) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('match-strike', 400)) return
  const t = a.currentTime, o = out(a, 0.3 * near, pan)
  const rasp = burst(a, 0.11, (x) => Math.min(1, x * 6) * (1 - x) ** 0.6, 0.15, 'match-rasp')
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4
  bp.frequency.setValueAtTime(2400, t); bp.frequency.linearRampToValueAtTime(4200, t + 0.1)
  rasp.connect(bp).connect(o); rasp.start(t)
  const flare = burst(a, 0.55, (x) => Math.min(1, x * 9) * (1 - x) ** 1.8, 0.08, 'match-flare')
  const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800
  const fg = a.createGain(); fg.gain.value = 0.75
  flare.connect(hp).connect(fg).connect(o); flare.start(t + 0.07)
}

/** the flame pinched out between two fingers (item 1811; a breath before): the wet wick's short hiss, falling, and a small tick under it as the
 * fingers close */
export function pinchSound(at: THREE.Vector3) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('candle-snuff', 400)) return
  const t = a.currentTime, o = out(a, 0.2 * near, pan)
  const tick = burst(a, 0.014, (x) => (1 - x) ** 2, 0.35, 'candle-tick')
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400
  tick.connect(lp).connect(o); tick.start(t)
  const hiss = burst(a, 0.24, (x) => Math.min(1, x * 14) * (1 - x) ** 2.2, 0.1, 'candle-hiss')
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8
  bp.frequency.setValueAtTime(5200, t); bp.frequency.exponentialRampToValueAtTime(2600, t + 0.22)
  const g = a.createGain(); g.gain.value = 0.8
  hiss.connect(bp).connect(g).connect(o); hiss.start(t + 0.02)
}

/** (item 1811) the matchbox shaken: the matches rattling in it, a few light ticks close together, no two alike; empty, two dull taps of card */
export function matchRattleSound(at: THREE.Vector3, some: boolean) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('match-rattle', 260)) return
  const t = a.currentTime, o = out(a, 0.2 * near, pan), n = some ? 7 : 2
  for (let i = 0; i < n; i++) {
    const k = burst(a, some ? 0.02 : 0.03, (x) => (1 - x) ** 2.5, some ? 0.18 : 0.45, some ? 'match-tick' : 'match-card')
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2; bp.frequency.value = some ? 1900 + 420 * ((i * 5) % 7) : 700
    const g = a.createGain(); g.gain.value = (some ? 0.7 : 1) * (1 - 0.09 * i)
    k.connect(bp).connect(g).connect(o); k.start(t + (some ? 0.052 * i + 0.012 * ((i * 3) % 4) : 0.16 * i))
  }
}

/** (item 1652) the matchbox's drawer slid out of its sleeve (card on card: a short papery hush, rising) or pushed back in (shorter, ending in a
 * soft tick as it's home) */
export function drawerSound(at: THREE.Vector3, opening: boolean) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate(`match-drawer${opening ? 1 : 0}`, 200)) return
  const t = a.currentTime, o = out(a, 0.16 * near, pan), len = opening ? 0.2 : 0.13
  const hush = burst(a, len, (x) => Math.min(1, x * 4) * (1 - x) ** 0.8, 0.3, opening ? 'drawer-out' : 'drawer-in')
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9
  bp.frequency.setValueAtTime(opening ? 1500 : 1900, t); bp.frequency.linearRampToValueAtTime(opening ? 2300 : 1500, t + len)
  hush.connect(bp).connect(o); hush.start(t)
  if (!opening) {
    const k = burst(a, 0.015, (x) => (1 - x) ** 2, 0.25, 'drawer-tick')
    const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200
    const g = a.createGain(); g.gain.value = 0.6
    k.connect(hp).connect(g).connect(o); k.start(t + len - 0.01)
  }
}

/** (item 1652) the matchbox (or a candle) set down on the fire box's stone floor: a small dull tap */
export function boxSetSound(at: THREE.Vector3) {
  const a = ctx()
  const { near, pan } = heard(at)
  if (!a || near < 0.02 || !gate('match-box-set', 150)) return
  const t = a.currentTime, o = out(a, 0.2 * near, pan)
  const k = burst(a, 0.04, (x) => (1 - x) ** 3, 0.45, 'box-tap')
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100
  k.connect(lp).connect(o); k.start(t)
}
