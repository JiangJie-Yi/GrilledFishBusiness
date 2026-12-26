// (items 1933, 1934) What foodWave works out, kept as sounds the page can play: a few takes of each, one of them picked each time it's heard (its pace
// and loudness each time's own). A mouthful's are half a millisecond apiece, worked out the first times they're wanted; the fire's crackling (seven
// seconds of it) and the drips on the coals take longer, so those are worked out a little at a time while the browser's idle, begun as the page first
// makes a sound, and there's none of them till they're ready.

import { cracklingWave, dripWave } from './foodWave'

/** the rate they're worked out at: there's next to nothing over 16,000 Hz in any of them */
export const FOOD_RATE = 32000
const SECS = 7
const TAKES = new Map<string, AudioBuffer[]>()
const bufferOf = (a: BaseAudioContext, ...ears: Float32Array[]) => {
  const b = a.createBuffer(ears.length, ears[0].length, FOOD_RATE)
  ears.forEach((w, i) => b.getChannelData(i).set(w))
  return b
}
const listOf = (key: string) => { let l = TAKES.get(key); if (!l) TAKES.set(key, (l = [])); return l }
const anyOf = (l: AudioBuffer[]) => l[Math.floor(Math.random() * l.length)]
/** one of `ways` takes of a short one, `make` working one out while there are fewer */
export function takeOf(a: BaseAudioContext, key: string, ways: number, make: () => Float32Array): AudioBuffer {
  const l = listOf(key)
  if (l.length >= ways) return anyOf(l)
  const b = bufferOf(a, make())
  l.push(b)
  return b
}

const whenIdle = (f: () => void) => {
  const idle = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  if (idle) idle(f, { timeout: 4000 }); else setTimeout(f, 60)
}
/** a big drop's takes, a small one's */
const DROPS = [['big', 1], ['small', 0.3]] as const
const DROP_WAYS = 3
let begun = false, crackle: AudioBuffer | null = null
/** the fire's begun: from the page's first sound on (once) */
export function startTakes(a: BaseAudioContext) {
  if (begun) return
  begun = true
  const wave = cracklingWave(FOOD_RATE, SECS, Math.random)
  const drops = DROPS.flatMap(([key, big]) => Array.from({ length: DROP_WAYS }, () => [key, big] as const))
  const step = () => {
    const till = performance.now() + 3
    let r = wave.next()
    while (!r.done && performance.now() < till) r = wave.next()
    if (!r.done) { whenIdle(step); return }
    crackle = bufferOf(a, ...r.value)
    const drop = () => { const d = drops.pop(); if (!d) return; listOf(`drop-${d[0]}`).push(bufferOf(a, dripWave(FOOD_RATE, d[1], Math.random))); whenIdle(drop) }
    whenIdle(drop)
  }
  whenIdle(step)
}
/** food over the coals, its end running into its start; null till it's ready */
export const crackling = () => crackle
/** a drop of fat or of the glaze on the coals; null till they're ready */
export const dropOf = (size: 'big' | 'small') => { const l = TAKES.get(`drop-${size}`); return l?.length ? anyOf(l) : null }
