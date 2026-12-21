// The takeaway's pulp clamshell (item 1780, kitchen/PulpBoxes): set down on the serving counter, and its lid swung shut and its tab pressed in,
// made on the spot with WebAudio as the room's others are (candleSound.ts): moulded bagasse is dry and light, a hollow papery sound, no ring
// to it. Each as loud as the counter's near the view, off to its side.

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
function burst(a: AudioContext, seconds: number, shape: (t: number) => number, smooth: number, key: string) {
  const s = a.createBufferSource()
  s.buffer = noiseBuffer(a, seconds, shape, smooth, { key, ways: 3 })
  return s
}
const AT = new THREE.Vector3()

/**
 * `down`: the empty box set down on the counter (a soft hollow tap, its card body under it); `shut`: its lid swung down onto its rim (a dry
 * papery clap) and, a beat on, its tab pressed in through the slot (a small bright click, the one that says it's shut); `snap` (item 1783):
 * a set bento's clear lid pressed on over its tray's rim (no clap: thin plastic, two hard clicks close together as its two long sides go on)
 */
export function pulpBoxSound(at: THREE.Vector3, kind: 'down' | 'shut' | 'snap') {
  const a = ctx()
  const { near, pan } = heard(AT.copy(at))
  if (!a || near < 0.02 || !gate(`pulp-${kind}`, 150)) return
  const t = a.currentTime, o = out(a, 0.2 * near, pan)
  if (kind === 'down') {
    const k = burst(a, 0.05, (x) => (1 - x) ** 3, 0.4, 'pulp-tap')
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700
    const g = a.createGain(); g.gain.value = 1.1
    k.connect(lp).connect(g).connect(o); k.start(t)
    return
  }
  if (kind === 'snap') {
    for (const [dt, g0, f] of [[0, 0.8, 3800], [0.028, 0.6, 4600]] as const) {
      const k = burst(a, 0.007, (x) => (1 - x) ** 2, 0.08, 'pulp-tick')
      const hp = a.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = f; hp.Q.value = 3
      const g = a.createGain(); g.gain.value = g0
      k.connect(hp).connect(g).connect(o); k.start(t + dt)
    }
    return
  }
  // (the lid on the rim: a wide band of noise, short, a hollow box under it)
  const clap = burst(a, 0.045, (x) => (1 - x) ** 2.5, 0.25, 'pulp-clap')
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 0.8
  const cg = a.createGain(); cg.gain.value = 1.2
  clap.connect(bp).connect(cg).connect(o); clap.start(t)
  // (the tab through its slot: two ticks close together, high and dry)
  for (const [dt, g0, f] of [[0.07, 0.7, 3200], [0.085, 0.45, 4100]] as const) {
    const k = burst(a, 0.008, (x) => (1 - x) ** 2, 0.1, 'pulp-tick')
    const hp = a.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = f; hp.Q.value = 2.5
    const g = a.createGain(); g.gain.value = g0
    k.connect(hp).connect(g).connect(o); k.start(t + dt)
  }
}
