// The hood over the hearth's sounds (item 1655), made on the spot with WebAudio (no recordings): its switch, a rocker on the hood's side (a
// dry clack, a hair deeper and fuller than the room's light switch, the relay's little thump under it), and while it runs, its fan: a soft
// rush of air through it (noise in a band, a slow swell in it) over the motor's low hum, both rising in pitch and loudness as it spins up
// (game/kitchen/hood's spinLook) and falling as it runs down; as loud as the hood is near the view, and quiet: under the room's murmur.

import { replaces } from '@/scene/kit/hot'
import { gate, sharedAudio } from '@/scene/interact/sfx'

let ac: AudioContext | null = null
function ctx() {
  if (ac) return ac.state === 'running' ? ac : null
  // (the game's one context (item 576))
  try { ac = sharedAudio() } catch { ac = null }
  if (ac?.state === 'suspended') void ac.resume()
  return ac?.state === 'running' ? ac : null
}

/** the switch pressed: on, a clack and the relay's thump as the motor's fed; off, the clack alone, a little softer (not twice within 0.12 s:
 * sfx's gate, which counts it in development, `__sfx.played.hoodSwitch`) */
export function hoodSwitchSound(on: boolean, near = 1) {
  const a = ctx()
  if (!a || near <= 0 || !gate('hoodSwitch', 120)) return
  const t = a.currentTime
  const out = a.createGain()
  out.gain.value = Math.min(1, 0.35 + 0.65 * near)
  out.connect(a.destination)
  const click = (at: number, gain: number, cut: number, ms: number) => {
    const n = Math.max(8, Math.floor((a.sampleRate * ms) / 1000))
    const b = a.createBuffer(1, n, a.sampleRate)
    const d = b.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3
    const s = a.createBufferSource()
    s.buffer = b
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = cut; f.Q.value = 0.9
    const g = a.createGain(); g.gain.value = gain
    s.connect(f).connect(g).connect(out)
    s.start(at)
  }
  click(t, 0.16, 2600, 4)
  click(t + 0.016, on ? 0.24 : 0.18, on ? 1500 : 1300, 7)
  if (on) {
    // (the relay closing, the motor taking its current: a low soft thump)
    const o = a.createOscillator(), g = a.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(140, t + 0.03)
    o.frequency.exponentialRampToValueAtTime(70, t + 0.16)
    g.gain.setValueAtTime(0.0001, t + 0.03)
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.045)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2)
    o.connect(g).connect(out)
    o.start(t + 0.03)
    o.stop(t + 0.22)
  }
}

/** (item 1881) the duct's belly singing along with the fan for a moment, and its knock: two rings of thin tin, one close on the other (a
 * short clank, high and dry), over a buzz of its sheet that swells and is gone */
export function hoodKnock(near = 1) {
  const a = ctx()
  if (!a || near <= 0 || !gate('hoodKnock', 1500)) return
  const t = a.currentTime, out = a.createGain()
  out.gain.value = near
  out.connect(a.destination)
  const ring = (at: number, hz: number, gain: number, len: number) => {
    const o = a.createOscillator(), g = a.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(hz, at)
    o.frequency.exponentialRampToValueAtTime(hz * 0.94, at + len)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(gain, at + 0.003)
    g.gain.exponentialRampToValueAtTime(0.0001, at + len)
    o.connect(g).connect(out)
    o.start(at)
    o.stop(at + len + 0.02)
  }
  for (const [at, k] of [[t, 1], [t + 0.085, 0.45]]) { ring(at, 410, 0.05 * k, 0.13); ring(at, 1130, 0.022 * k, 0.07); ring(at, 2470, 0.01 * k, 0.04) }
  const o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter()
  o.type = 'sawtooth'
  o.frequency.value = 96
  f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2.5
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(0.018, t + 0.12)
  g.gain.linearRampToValueAtTime(0.0001, t + 0.5)
  o.connect(f).connect(g).connect(out)
  o.start(t)
  o.stop(t + 0.52)
}

/** its running sound's parts, made the first time it runs and kept (a loop and an oscillator, their loudness set as it runs) */
let run: { air: GainNode; band: BiquadFilterNode; hum: GainNode; motor: OscillatorNode; loop: AudioBufferSourceNode } | null = null
const said = { level: -1, spin: -1 }
/**
 * The fan as it runs, each frame: `spin` how far it's spun up as it sounds (0 at rest .. 1 full: spinLook), `near` how near the hood is
 * heard (0..1). Set only as either moves on a little (its loudness and pitch glide there: setTargetAtTime), nothing made after its first run
 */
export function hoodRunning(spin: number, near: number) {
  const level = Math.max(0, Math.min(1, spin)) * Math.max(0, Math.min(1, near))
  if (Math.abs(level - said.level) < 0.01 && Math.abs(spin - said.spin) < 0.01 && !(level === 0 && said.level > 0)) return
  const a = ctx()
  if (!a) return
  said.level = level
  said.spin = spin
  if (!run) {
    if (level <= 0) return
    // (the air: rough noise, a slow swell through it, looped)
    const n = Math.floor(a.sampleRate * 2.6)
    const b = a.createBuffer(1, n, a.sampleRate)
    const d = b.getChannelData(0)
    let last = 0
    for (let i = 0; i < n; i++) { last = last * 0.55 + (Math.random() * 2 - 1) * 0.45; d[i] = last * (0.85 + 0.15 * Math.sin((i / n) * Math.PI * 2 * 3)) }
    const loop = a.createBufferSource()
    loop.buffer = b
    loop.loop = true
    const band = a.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 500; band.Q.value = 0.7
    const air = a.createGain(); air.gain.value = 0
    loop.connect(band).connect(air).connect(a.destination)
    // (the motor: a soft buzz, its upper partials taken off)
    const motor = a.createOscillator()
    motor.type = 'sawtooth'
    motor.frequency.value = 40
    const low = a.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 260; low.Q.value = 0.5
    const hum = a.createGain(); hum.gain.value = 0
    motor.connect(low).connect(hum).connect(a.destination)
    loop.start()
    motor.start()
    run = { air, band, hum, motor, loop }
  }
  const t = a.currentTime
  run.air.gain.setTargetAtTime(0.07 * level, t, 0.12)
  run.band.frequency.setTargetAtTime(380 + 620 * spin, t, 0.12)
  run.hum.gain.setTargetAtTime(0.03 * level, t, 0.12)
  // (item 1881: from a low growl, the motor taking hold, up to its hum)
  run.motor.frequency.setTargetAtTime(24 + 76 * spin, t, 0.12)
}

// (let go of when a hot update swaps this module for a new copy: its loop and its motor, not the context (every sound's))
replaces(import.meta.hot, () => {
  if (!run) return
  try { run.loop.stop(); run.motor.stop() } catch { /* (already stopped) */ }
  run.air.disconnect()
  run.hum.disconnect()
  run = null
})
