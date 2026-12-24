// The wall fan's sounds (item 1884), made on the spot with WebAudio (no recordings) as the hood's are (hoodSound): its switch, a chain's rattle and a
// ratchet's clack at each pull; and while it runs, its wind: soft air in a band, beaten by its four blades going by (slower and plainer at its lowest
// speed), over its motor's low hum. Quiet: under the room's murmur, and only as near as it is to the view.
import { replaces } from '@/scene/kit/hot'
import { gate, sharedAudio } from '@/scene/interact/sfx'

let ac: AudioContext | null = null
function ctx() {
  if (ac) return ac.state === 'running' ? ac : null
  try { ac = sharedAudio() } catch { ac = null }
  if (ac?.state === 'suspended') void ac.resume()
  return ac?.state === 'running' ? ac : null
}
/** a cord's pull: the chain run out of its guide, and the switch's ratchet over; the swing's knob lighter (`soft`) */
export function fanPullSound(near = 1, soft = false) {
  const a = ctx()
  if (!a || near <= 0 || !gate('fanPull', 90)) return
  const t = a.currentTime, out = a.createGain()
  out.gain.value = Math.min(1, 0.3 + 0.7 * near) * (soft ? 0.7 : 1)
  out.connect(a.destination)
  const tick = (at: number, gain: number, cut: number, ms: number) => {
    const n = Math.max(8, Math.floor((a.sampleRate * ms) / 1000)), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
    s.buffer = b
    f.type = 'bandpass'; f.frequency.value = cut; f.Q.value = 1.4
    g.gain.value = gain
    s.connect(f).connect(g).connect(out)
    s.start(at)
  }
  for (let k = 0; k < 4; k++) tick(t + k * 0.014, 0.05, 5200 - k * 300, 3)
  tick(t + 0.062, 0.3, 1900, 6)
  tick(t + 0.074, 0.2, 900, 9)
}

/** its running sound's parts, made the first time it runs and kept */
let run: { air: GainNode; band: BiquadFilterNode; beat: OscillatorNode; depth: GainNode; hum: GainNode; motor: OscillatorNode; loop: AudioBufferSourceNode } | null = null
const said = { level: -1, spin: -1 }
/** the fan as it runs, each frame: `spin` how fast its blades go (0..1), `near` how near it's heard (0..1). Set only as either moves on a little */
export function fanRunning(spin: number, near: number) {
  const level = Math.max(0, Math.min(1, spin)) * Math.max(0, Math.min(1, near))
  if (Math.abs(level - said.level) < 0.01 && Math.abs(spin - said.spin) < 0.01 && !(level === 0 && said.level > 0)) return
  const a = ctx()
  if (!a) return
  said.level = level
  said.spin = spin
  if (!run) {
    if (level <= 0) return
    const n = Math.floor(a.sampleRate * 2.3), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0)
    let last = 0
    for (let i = 0; i < n; i++) { last = last * 0.7 + (Math.random() * 2 - 1) * 0.3; d[i] = last }
    // (its two ends run into each other, no click as it loops)
    const m = Math.floor(a.sampleRate * 0.05)
    for (let i = 0; i < m; i++) d[n - m + i] = d[n - m + i] * (1 - i / m) + d[i] * (i / m)
    const loop = a.createBufferSource(), band = a.createBiquadFilter(), air = a.createGain(), beaten = a.createGain()
    loop.buffer = b
    loop.loop = true
    band.type = 'bandpass'; band.frequency.value = 420; band.Q.value = 0.6
    air.gain.value = 0
    beaten.gain.value = 0.8
    // (its blades going by: the air's loudness up and down as each passes)
    const beat = a.createOscillator(), depth = a.createGain()
    beat.frequency.value = 12
    depth.gain.value = 0.2
    beat.connect(depth).connect(beaten.gain)
    loop.connect(band).connect(beaten).connect(air).connect(a.destination)
    const motor = a.createOscillator(), low = a.createBiquadFilter(), hum = a.createGain()
    motor.type = 'triangle'; motor.frequency.value = 90
    low.type = 'lowpass'; low.frequency.value = 220
    hum.gain.value = 0
    motor.connect(low).connect(hum).connect(a.destination)
    loop.start(); beat.start(); motor.start()
    run = { air, band, beat, depth, hum, motor, loop }
  }
  const t = a.currentTime
  run.air.gain.setTargetAtTime(0.085 * level, t, 0.15)
  run.band.frequency.setTargetAtTime(260 + 520 * spin, t, 0.15)
  run.beat.frequency.setTargetAtTime(5 + 19 * spin, t, 0.15)
  run.depth.gain.setTargetAtTime(0.42 - 0.3 * spin, t, 0.15)
  run.hum.gain.setTargetAtTime(0.012 * level, t, 0.15)
  run.motor.frequency.setTargetAtTime(48 + 52 * spin, t, 0.15)
}
// (let go of when a hot update swaps this module for a new copy: its loop and its oscillators, not the context (every sound's))
replaces(import.meta.hot, () => {
  if (!run) return
  try { run.loop.stop(); run.motor.stop(); run.beat.stop() } catch { /* (already stopped) */ }
  run.air.disconnect()
  run.hum.disconnect()
  run = null
})
