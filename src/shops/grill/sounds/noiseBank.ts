// The shop's sounds' bursts of noise (item 1345; restroomSound's own since item 374): the samples worked out once for a sound heard over and
// over and played again, a take of a few picked at random each time.

/**
 * A burst of noise's samples, shaped by `shape` (0 to 1 through it), `smooth` how much of each sample is the last one's (0 white, toward 1
 * duller). `pool`: a sound heard over and over while the shop's busy, made `ways` ways the first times and then one of those picked each time
 * (its pitch, loudness and side, set on its nodes, still each time's own). Made afresh each time, each of its 300 to 80,000 samples'
 * Math.random() was a number put on the heap and thrown away at once (code run too seldom to be made fast boxes it): the bar's swing door, a
 * stool, the cold cabinets' doors, the owner's bites and munches and the seasonings' were most of what the page's own code made in a rush
 * (item 1345's measure)
 */
const POOLS = new Map<string, AudioBuffer[]>()
export function noiseBuffer(a: BaseAudioContext, seconds: number, shape: (t: number) => number, smooth: number,
  pool?: { key: string; ways: number }): AudioBuffer {
  let kept = pool ? POOLS.get(pool.key) : undefined
  if (pool && !kept) POOLS.set(pool.key, (kept = []))
  // (made at another rate: made again)
  if (kept?.length && kept[0].sampleRate !== a.sampleRate) kept.length = 0
  if (pool && kept && kept.length >= pool.ways) return kept[Math.floor(Math.random() * kept.length)]
  const n = Math.max(1, Math.floor(a.sampleRate * seconds))
  const b = a.createBuffer(1, n, a.sampleRate)
  const d = b.getChannelData(0)
  let last = 0
  for (let i = 0; i < n; i++) { last = last * smooth + (Math.random() * 2 - 1) * (1 - smooth); d[i] = last * shape(i / n) }
  kept?.push(b)
  return b
}
