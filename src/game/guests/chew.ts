// (item 1933, the owner's 「吃東西的聲音不太像，包含一些細節咀嚼之類的。」) A mouthful, from the teeth through it to its going down: what it's like between them (a
// crust cracks, squid springs back, rice hardly sounds), how many times it's chewed and when, and when it's swallowed. The jaw that's seen going
// (scene/people/FolkFigure, the owner's in staff/Boss) and what's heard of it (sounds/chewSound) both go by this, so that a crunch falls as the teeth
// meet. It was a munch every quarter of a second whatever was eaten, the jaw on a beat of its own; and a customer's meal hadn't a sound at all.
// Pure: Roasting tells the owner's on and GuestBar3D the customers', each in the shop's seconds.

/** what's between the teeth: a crust or a stalk that cracks; meat or fish that pulls apart; squid or rice cake that gives and springs back; rice, egg, tofu */
export type Bite = 'crisp' | 'tender' | 'chewy' | 'soft'
const LIKE: Record<Exclude<Bite, 'tender'>, readonly string[]> = {
  crisp: ['Shishamo', 'Sausage', 'GrilledCorn', 'Asparagus', 'Onion', 'Negi', 'Carrot', 'Gobo', 'Daikon', 'Cucumber', 'Piman', 'Paprika', 'Okra', 'Shishito', 'Fries', 'Tempura', 'Tsukemono'],
  chewy: ['Squid', 'NetMochi', 'BloodCake', 'KingOyster', 'GrilledShiitake'],
  soft: ['Onigiri', 'Potato', 'SweetPotato', 'Eggplant', 'Tomato', 'Tamagoyaki', 'Omurice', 'HandRoll', 'EggDropSoup', 'MisoSoup', 'Hiyayakko', 'Edamame'],
}
const FEEL = new Map<string, Bite>(Object.entries(LIKE).flatMap(([k, ids]) => ids.map((id) => [id, k as Bite] as const)))
/** a food's; what's burnt cracks, whatever it was (fish and meat: tender) */
export const feelOf = (id: string, burnt = false): Bite => (burnt ? 'crisp' : FEEL.get(id) ?? 'tender')

/** how many times it's chewed before it goes down, and how far apart (s) */
export const CHEWS: Record<Bite, { n: number; gap: number }> = { crisp: { n: 4, gap: 0.33 }, tender: { n: 4, gap: 0.35 }, chewy: { n: 4, gap: 0.37 }, soft: { n: 3, gap: 0.36 } }
/** how long the teeth are together in one (s) */
export const CHEW_SHUT = 0.17
/** how long from the bite till it's gone down (s) */
export const downAt = (feel: Bite) => CHEWS[feel].gap * (CHEWS[feel].n + 0.75)

/** what one has in their mouth: how long since they bit it off (s; less than 0: nothing), what it's like, how much of it has been heard (beats), and which bite
 * it was by what they're counted by (`lipsAt`) */
export type Mouthful = { s: number; feel: Bite; heard: number; n: number; by: string }
export const emptyMouth = (): Mouthful => ({ s: -1, feel: 'tender', heard: 0, n: 0, by: '' })
/** another bite in it (one not yet gone down goes with it) */
export function bitten(m: Mouthful, feel: Bite) { m.s = 0; m.feel = feel; m.heard = 0 }
/** how many bites have come to their lips so far (`n`), and what counts them (`by`: the dish, their own pace; '' while they aren't eating): one more, and it's
 * bitten off; begun again as what counts them changes, so nobody bites on nothing as a dish is done or their chopsticks are taken up again */
export function lipsAt(m: Mouthful, by: string, n: number, feel: () => Bite) {
  if (by && m.by === by && n > m.n) bitten(m, feel())
  m.by = by; m.n = n
}
/** a sound of it: the bite, its `k`th chew (0 the first), the swallow */
export type Beat = { is: 'bite' | 'chew' | 'swallow'; k: number }
const beatsBy = (s: number, feel: Bite) => { const { n, gap } = CHEWS[feel]; return s < 0 ? 0 : s >= downAt(feel) ? n + 2 : 1 + Math.min(n, Math.floor(s / gap + 1e-6)) }
const BEAT: Beat = { is: 'bite', k: 0 }
/** `dt` seconds on: the beat that's come of it since, or none; of several gone by at once (the shop's clock at a run) the last. The one object, told afresh */
export function munch(m: Mouthful, dt: number): Beat | null {
  if (m.s < 0) return null
  const first = m.heard === 0, { n } = CHEWS[m.feel]
  if (!first) m.s += dt
  const by = beatsBy(m.s, m.feel)
  if (m.s > downAt(m.feel) + 0.3) m.s = -1
  if (by <= m.heard) return null
  m.heard = by
  BEAT.is = by === 1 ? 'bite' : by === n + 2 ? 'swallow' : 'chew'; BEAT.k = Math.max(0, by - 2)
  return BEAT
}
/** the jaw: how far shut (1 the teeth together), and how far the head goes with it (0..1, a chew's little dip, the swallow's deeper one); `chewing`: something's
 * in their mouth still */
export type Jaw = { shut: number; dip: number; chewing: boolean }
const bump = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x) ** 2)
export function jawAt(m: Mouthful | undefined, out: Jaw): Jaw {
  out.shut = 1; out.dip = 0; out.chewing = false
  if (!m || m.s < 0) return out
  const { n, gap } = CHEWS[m.feel], down = downAt(m.feel), i = Math.floor(m.s / gap + 1e-6), u = m.s - i * gap
  if (m.s >= down) { out.dip = bump((m.s - down) / 0.3); return out }
  out.chewing = true
  // (the teeth just meeting as the chew begins, together a sixth of a second, open again till the next)
  out.shut = i > n ? 1 : u < CHEW_SHUT ? 1 : 1 - bump((u - CHEW_SHUT) / (gap - CHEW_SHUT))
  out.dip = i > n ? 0 : 0.5 * bump(u / CHEW_SHUT)
  return out
}

/** (item 1933) a mouthful's face: 'open' as the food comes up to the lips, 'good' while its bite and the first chew are at it (the eyes shut over it), 'chew' after: the eyes
 * open again, the lips together, going from side to side with the jaw; 'none' with nothing in the mouth. `up`, the food at the lips */
export type ChewFace = 'open' | 'good' | 'chew' | 'none'
export const chewFace = (m: Mouthful, up: boolean): ChewFace => {
  const s = m.s
  if (up && !(s >= 0 && s < 0.3)) return 'open'
  if (s < 0 || s >= downAt(m.feel)) return 'none'
  return s < CHEWS[m.feel].gap ? 'good' : 'chew'
}

/** where in a customer's bite of a dish its food's at their mouth (Roasting's phase, in bites, a bite taken off the plate as it passes x.65) */
export const AT_MOUTH = 0.9
/** how many bites of the dish have come to their mouth by `phase` */
export const bitesIn = (phase: number) => Math.max(0, Math.floor(phase + 1 - AT_MOUTH + 1e-6))
/** eating with no dish of the fire's to go by (their rice, a small dish): a bite each 2 to 2.8 s, their own pace, every third or fourth a longer chew; `n`
 * which one and `q` how far round it (0..1; the tips in the food at 0.27, at the mouth at OWN_MOUTH) by `t` (s); `hash` a number 0..1 of two */
export const OWN_MOUTH = 0.52
export function ownBite(id: number, t: number, hash: (a: number, b: number) => number, out: { n: number; q: number }) {
  const secs = 2 + 0.8 * hash(id, 21), x = (t + id * 1.7) / secs
  out.n = Math.floor(x); out.q = x - out.n
  if (hash(id * 5 + out.n, 9) > 0.72) out.q = Math.min(1, out.q / 0.6)
  return out
}

/** the owner tasting a dish: how long he takes over it (s), and how many of its four bites he's had by `x` (0..1 of that): one after another, chewed three
 * times between, the last early enough to be chewed and swallowed before he says what he thinks. (It was three seconds, four bites of it: the last had
 * 0.3 s to go down in) */
export const TASTE_S = 5.6
const TASTE_FROM = 0.07, TASTE_EVERY = 0.2
export const tasteBites = (x: number, bites = 4) => Math.min(bites, Math.max(0, Math.floor((x - TASTE_FROM) / TASTE_EVERY + 1e-6) + 1))
const eased = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }
/** how far up from his bowl to his mouth his chopsticks are by then (0..1): up over a third of a second for each bite, there as he takes it, down again */
export function tasteLift(x: number, bites = 4) {
  let up = 0
  for (let k = 0; k < bites; k++) {
    const s = (x - TASTE_FROM - k * TASTE_EVERY) * TASTE_S
    up = Math.max(up, s < 0 ? eased(1 + (s + 0.04) / 0.32) : eased(1 - (s - 0.12) / 0.4))
  }
  return up
}
