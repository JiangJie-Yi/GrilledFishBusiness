// (item 1929, the owner's 「雨滴打在雨衣、傘或著人身上的時候都會有不同的感覺」, 「打在這些物件也會有不同變化」) The rain heard coming down on what's out in it, close by: under the
// rain's own hush (restroomSound's rainAmbience) the same whatever it fell on, before. A loop of drops for each kind of thing (patterWave), as loud as the nearest of
// it is and off to its side: guestbar/doorRain says how loud, some ten times a second. Nothing's made till it rains by one of them, one kind's wave at a time.
import { replaces } from '@/scene/kit/hot'
import { sharedAudio } from '@/scene/interact/sfx'
import { PATTERED, patterWave, type Pattered } from './patterWave'
import type { Rained } from '@/game/world/rainHit'

export { PATTERED }
/** how long each loop is (s) and its samples a second (none of it's higher than 6 kHz); how loud the loudest is, over the rain's hush; how long one nobody hears is
 * kept going (s) */
const LOOP_S = 3.5, RATE = 24000, LOUD = 0.26, KEEP_S = 4

let ac: AudioContext | null = null
function ctx() {
  if (ac) return ac.state === 'running' ? ac : null
  try { ac = sharedAudio() } catch { ac = null }
  return ac?.state === 'running' ? ac : null
}
const WAVES = new Map<Pattered, AudioBuffer>()
function waveOf(a: BaseAudioContext, on: Pattered) {
  let b = WAVES.get(on)
  if (!b) {
    const w = patterWave(on, RATE, LOOP_S, Math.random)
    b = a.createBuffer(1, w.length, RATE)
    b.getChannelData(0).set(w)
    WAVES.set(on, b)
  }
  return b
}

type Voice = { src: AudioBufferSourceNode; gain: GainNode; side: StereoPannerNode; loud: number; pan: number; quiet: number }
const voices = new Map<Pattered, Voice>()
function end(on: Pattered, v: Voice, a: BaseAudioContext) {
  voices.delete(on)
  v.gain.gain.setTargetAtTime(0, a.currentTime, 0.1)
  v.src.onended = () => { v.src.disconnect(); v.gain.disconnect(); v.side.disconnect() }
  v.src.stop(a.currentTime + 0.6)
}
export const rainPatter = {
  /** (dev, probes) how loud each is now */
  get now() { return Object.fromEntries([...voices].map(([on, v]) => [on, +v.loud.toFixed(3)])) },
  /** `on` heard `loud` (0..1), `pan` off to the side */
  set(on: Rained, loud: number, pan: number) {
    const kind = on as Pattered, a = ctx()
    if (!a || !Number.isFinite(loud) || !Number.isFinite(pan)) return
    let v = voices.get(kind)
    if (!v) {
      if (loud < 0.01) return
      const src = a.createBufferSource(), gain = a.createGain(), side = a.createStereoPanner()
      src.buffer = waveOf(a, kind); src.loop = true
      gain.gain.value = 0
      src.connect(gain).connect(side).connect(a.destination)
      // (begun somewhere in it, not at its first drop each time)
      src.start(0, Math.random() * LOOP_S)
      voices.set(kind, (v = { src, gain, side, loud: 0, pan: 0, quiet: 0 }))
    }
    if (loud < 0.01) { if (!v.quiet) v.quiet = a.currentTime; else if (a.currentTime - v.quiet > KEEP_S) { end(kind, v, a); return } } else v.quiet = 0
    if (Math.abs(loud - v.loud) > 0.01 || (loud < 0.01 && v.loud > 0)) { v.loud = loud < 0.01 ? 0 : loud; v.gain.gain.setTargetAtTime(LOUD * v.loud, a.currentTime, 0.12) }
    if (Math.abs(pan - v.pan) > 0.04) { v.pan = pan; v.side.pan.setTargetAtTime(Math.max(-0.7, Math.min(0.7, pan)), a.currentTime, 0.12) }
  },
  /** the rain over: all of them let go */
  stop() { if (voices.size && ac) for (const [on, v] of [...voices]) end(on, v, ac) },
}
// (let go of when a hot update swaps this module for a new copy)
replaces(import.meta.hot, () => rainPatter.stop())
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __patter: rainPatter })
