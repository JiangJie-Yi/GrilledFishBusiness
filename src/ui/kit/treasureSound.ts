// (item 1979) The treasure chest's things heard: each taken up and laid down again by what it's made of, and those with a voice of their own (the wind chime, the
// harmonica, the abacus' beads, the marbles, the bell in the capsule's cat) as they're taken out to look at. Made on the spot, as uiSound's.
import type { Grade, Treasure } from '@/data/treasures'
import { uiAudio } from './uiSound'

/** a note dying away: how high (from, to), how loud, how long, from when */
function note(a: AudioContext, at: number, hz: number, vol: number, len: number, type: OscillatorType = 'sine', to = hz) {
  const o = a.createOscillator(), g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(hz, at)
  if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, at + len)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.linearRampToValueAtTime(vol, at + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, at + len)
  o.connect(g).connect(a.destination)
  o.start(at)
  o.stop(at + len + 0.02)
}
/** a breath of noise through a band: paper, cloth, the lining under a thing laid down */
function hush(a: AudioContext, at: number, hz: number, q: number, vol: number, len: number) {
  const n = Math.max(1, Math.floor(a.sampleRate * len)), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0)
  for (let i = 0; i < n; i++) { const x = i / n; d[i] = (Math.random() * 2 - 1) * Math.min(1, x * 12) * (1 - x) ** 2 }
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
  s.buffer = buf
  f.type = 'bandpass'
  f.frequency.value = hz
  f.Q.value = q
  g.gain.value = vol
  s.connect(f).connect(g).connect(a.destination)
  s.start(at)
}
/** one taken up (`up`) or laid down on the chest's cloth */
export function treasureSound(made: Treasure['made'], up: boolean) {
  const a = uiAudio()
  if (!a) return
  const t = a.currentTime, k = up ? 1.18 : 1
  if (!up) { hush(a, t, 520, 0.7, 0.16, 0.09); note(a, t, 150, 0.09, 0.09, 'sine', 90) }
  if (made === 'wood') { note(a, t, 430 * k, 0.09, 0.07, 'triangle', 300 * k); hush(a, t, 1500, 1.2, 0.06, 0.03) }
  else if (made === 'metal') { note(a, t, 1870 * k, 0.035, 0.24); note(a, t + 0.004, 2930 * k, 0.022, 0.16) }
  else if (made === 'paper') { hush(a, t, 3200 * k, 0.9, 0.11, 0.07); hush(a, t + 0.05, 2300 * k, 0.9, 0.05, 0.06) }
  else if (made === 'cloth') hush(a, t, 950 * k, 0.6, 0.13, 0.12)
  else if (made === 'glass') { note(a, t, 2650 * k, 0.04, 0.16); note(a, t + 0.006, 4180 * k, 0.018, 0.1) }
  else { note(a, t, 1560 * k, 0.05, 0.12); note(a, t, 2410 * k, 0.026, 0.08); hush(a, t, 2600, 2, 0.04, 0.02) }
}
/** its own voice */
export function treasureTune(tune: NonNullable<Treasure['tune']>) {
  const a = uiAudio()
  if (!a) return
  const t = a.currentTime + 0.06
  if (tune === 'bell') for (const [dt, hz, v] of [[0, 2093, 0.06], [0.34, 2349, 0.045], [0.9, 2093, 0.03]] as const) { note(a, t + dt, hz, v, 1.5); note(a, t + dt, hz * 2.76, v * 0.3, 0.7) }
  else if (tune === 'beads') for (let i = 0, at = t; i < 11; i++) { note(a, at, 1900 + (i % 3) * 260, 0.045, 0.028, 'triangle', 1300); hush(a, at, 3400, 2.5, 0.05, 0.014); at += i === 6 ? 0.17 : 0.03 + (i % 4) * 0.012 }
  else if (tune === 'clack') for (const [dt, hz] of [[0, 3050], [0.11, 3420], [0.17, 2880], [0.2, 3600]] as const) { note(a, t + dt, hz, 0.05, 0.07); note(a, t + dt, hz * 1.63, 0.02, 0.04) }
  else if (tune === 'jingle') for (const dt of [0, 0.09, 0.2, 0.27]) for (const hz of [3520, 4310, 5180]) note(a, t + dt, hz * (1 + dt * 0.05), 0.014, 0.16)
  // (the harmonica: a breath out and a breath in, three reeds each, trembling a little)
  else for (const [dt, chord] of [[0, [523, 659, 784]], [0.52, [587, 698, 880]], [0.98, [523, 659, 1047]]] as const) {
    const len = dt > 0.9 ? 0.9 : 0.46, bus = a.createGain(), soft = a.createBiquadFilter(), shake = a.createOscillator(), deep = a.createGain()
    soft.type = 'lowpass'
    soft.frequency.value = 2600
    bus.gain.setValueAtTime(0.0001, t + dt)
    bus.gain.linearRampToValueAtTime(0.032, t + dt + 0.06)
    bus.gain.setValueAtTime(0.032, t + dt + len * 0.7)
    bus.gain.exponentialRampToValueAtTime(0.0001, t + dt + len)
    shake.frequency.value = 5.6
    deep.gain.value = 0.007
    shake.connect(deep).connect(bus.gain)
    shake.start(t + dt)
    shake.stop(t + dt + len)
    bus.connect(soft).connect(a.destination)
    for (const hz of chord) for (const off of [0.997, 1.003]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz * off; o.connect(bus); o.start(t + dt); o.stop(t + dt + len) }
  }
}
/** it doesn't go there: a dull knock on the chest's board */
export function wontFitSound() {
  const a = uiAudio()
  if (!a) return
  note(a, a.currentTime, 190, 0.12, 0.1, 'triangle', 120)
  note(a, a.currentTime + 0.09, 170, 0.08, 0.1, 'triangle', 110)
}
/** one just come in: its own sound, and a few soft notes going up, one more the finer it is */
export function foundSound(made: Treasure['made'], grade: Grade) {
  const a = uiAudio()
  if (!a) return
  treasureSound(made, true)
  for (const [i, hz] of [784, 988, 1175, 1568].slice(0, 2 + grade).entries()) { note(a, a.currentTime + 0.1 + i * 0.1, hz, 0.05, 0.5); note(a, a.currentTime + 0.1 + i * 0.1, hz * 2, 0.014, 0.3) }
}
