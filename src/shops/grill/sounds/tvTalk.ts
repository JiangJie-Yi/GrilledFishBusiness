// What both televisions (the one over the way in, tvSound; the one upstairs, restroomSound's tvMurmur) have under them: someone talking, as it's heard across a room
// (game/world/murmur, worked out a little each time it's asked for, never a whole frame's worth), and the room's own echo.
import { murmur, TALK_RATE, type Talker } from '@/game/world/murmur'

/** how long each goes before it comes round (s); how many turns of it at a time (a fifth of a millisecond each) */
const LONG = 27, TURNS = 3
type Said = { by: Generator<number, Float32Array<ArrayBuffer>>; done: Float32Array<ArrayBuffer> | null; as: AudioBuffer | null }
const SAID = new Map<number, Said>()
/** `who` talking, to loop: null till it's all worked out (ask again: a second or so); `whole`: all of it now (a probe's) */
export function talk(a: BaseAudioContext, who: Talker, whole = false): AudioBuffer | null {
  let s = SAID.get(who.seed)
  if (!s) SAID.set(who.seed, (s = { by: murmur(who, LONG), done: null, as: null }))
  for (let i = 0; !s.done && (whole || i < TURNS); i++) { const r = s.by.next(); if (r.done) s.done = r.value }
  if (!s.done) return null
  if (!s.as) { s.as = a.createBuffer(1, s.done.length, TALK_RATE); s.as.copyToChannel(s.done, 0) }
  return s.as
}
/** `buffer` going round and round from `from` seconds in, `rate` times as fast (and as high) */
export function looped(a: BaseAudioContext, buffer: AudioBuffer, rate = 1, from = 0) {
  const s = a.createBufferSource()
  s.buffer = buffer; s.loop = true; s.playbackRate.value = rate
  s.start(0, from % buffer.duration)
  return s
}
/** a small room's echo: under half a second of noise dying away, its highs first */
export function roomEcho(a: BaseAudioContext) {
  const n = Math.floor(a.sampleRate * 0.45), ir = a.createBuffer(1, n, a.sampleRate), d = ir.getChannelData(0), c = a.createConvolver()
  let lp = 0
  for (let i = 0; i < n; i++) { const k = i / n; lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.42 * k); d[i] = lp * Math.exp(-6.5 * k) }
  c.buffer = ir
  return c
}
