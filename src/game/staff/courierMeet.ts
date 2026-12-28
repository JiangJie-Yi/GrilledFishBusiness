// (item 2002, the owner's 「圖5，送貨員來要有互動感，包括客人或任何人也需要，不能無視(除非同事間感情不好)。」) A supplier's driver come to the shop, and those of it he's near: who looks round at him, who nods, who has
// a word for him, and he for them. He calls hello as he comes with the first of it, goes by people, and says goodbye. One at something with their hands only looks up; one of the crew on
// their way, a tray in their hands, only gives him a glance; one with a mouthful or their phone up says nothing; one who's at odds with the shop leaves him to the others. Never a chorus: one voice of the shop's, now and then one of a customer's, no
// more than two bubbles at a time with his own. And two of the crew met for the first time that day; and the owner, with someone stood before him, doesn't talk to himself past them.
// Pure (BDD `courier-meet`); played by shops/grill/staff/CourierGreet and CrewGreet.

export type NearKind = 'owner' | 'staff' | 'guest'
/** what a customer's like, as they'd say something to him */
export type GuestKind = 'child' | 'old' | 'regular' | 'plain'
/** someone he's near: how far (the room's units), at something that has their hands and eyes, on their way somewhere, a mouthful or a phone up (a customer's), one of the crew who doesn't get on
 * with the owner (`cold`) */
export type Near = { id: string; kind: NearKind; d: number; busy?: boolean; going?: boolean; mouth?: boolean; cold?: boolean; is?: GuestKind }
/** he's come (his hello called in at the door), goes by them, or is off */
export type When = 'come' | 'by' | 'go'
/** what's said: to him, by one of the crew or a customer of each kind */
export type MeetSay = 'thanks' | 'byBy' | 'bye' | GuestKind
/** one of them: looks round at him, or a nod with it; how long after (ms); and a word */
export type MeetAct = { id: string; act: 'look' | 'nod'; at: number; say?: MeetSay }

/** how near they've to be: to have heard him call, all of the shop's own, wherever they're at in it (from the door to the owner's place at his fire it's 15.5); the customers by the door; for him
 * to be going by them */
export const HEARS = { owner: 17, staff: 17, guest: 2.6 } as const, BESIDE = 1.35
/** no more of them than this take notice at once, so many of the shop's own among them whoever else is by the door, the owner first; the first of them so long after (ms), each a little after the
 * last; a word a beat after the look */
export const MEET_MOST = 4, MEET_OWN = 2, MEET_AT = 260, MEET_NEXT = 210, WORD_AFTER = 240
/** how many bubbles at a time, his own with them */
export const VOICES = 2
/** how often a customer has a word for him as well */
export const GUEST_WORD: Readonly<Record<GuestKind, number>> = { child: 0.65, old: 0.5, regular: 0.45, plain: 0.14 }

/** who takes notice of him, and how (`seen`: those who have already, this time; `saying`: how many bubbles are up just now, his with them; `roll`: 0..1 for whether a customer says something) */
export function meets(when: When, near: readonly Near[], seen: ReadonlySet<string>, saying: number, roll: number): MeetAct[] {
  const reach = (n: Near) => (when === 'by' ? BESIDE : HEARS[n.kind])
  const all = near.filter((n) => n.d <= reach(n) && !n.cold && !seen.has(n.id)).sort((a, b) => a.d - b.d), own = all.filter((n) => n.kind !== 'guest').sort((a, b) => +(b.kind === 'owner') - +(a.kind === 'owner')).slice(0, MEET_OWN)
  const rest = all.filter((n) => !own.includes(n)).slice(0, MEET_MOST - own.length), there = all.filter((n) => own.includes(n) || rest.includes(n))
  const out: MeetAct[] = there.map((n, i) => ({ id: n.id, act: n.busy || n.mouth || (n.going && n.kind !== 'guest') ? 'look' : 'nod', at: MEET_AT + i * MEET_NEXT }))
  let room = VOICES - saying
  // (the nearest of the crew free to; all of them at something, the nearest of those over their work, so his hello and his goodbye aren't left hanging; nobody on their way)
  const free = there.findIndex((n) => n.kind !== 'guest' && !n.busy && !n.going), voice = free >= 0 || when === 'by' ? free : there.findIndex((n) => n.kind !== 'guest' && !n.going)
  if (voice >= 0 && room > 0) { out[voice].say = when === 'come' ? 'thanks' : when === 'go' ? 'bye' : 'byBy'; out[voice].at += WORD_AFTER; room-- }
  // (a customer besides, now and then: only sat or stood by him, their mouth and hands free)
  const guest = there.findIndex((n) => n.kind === 'guest' && !n.mouth && !n.busy && !n.going && roll < GUEST_WORD[n.is ?? 'plain'])
  if (guest >= 0 && room > 0 && when !== 'go') { out[guest].say = there[guest].is ?? 'plain'; out[guest].at += WORD_AFTER + (voice >= 0 ? 900 : 0) }
  return out
}
/** what he does as he goes by somebody: a nod, and with his arms full through a narrow place, or somebody come up to the door he's before, a word */
export const hisNod = (near: readonly Near[], nodded: ReadonlySet<string>): Near | null => near.filter((n) => n.d <= BESIDE && !nodded.has(n.id)).sort((a, b) => a.d - b.d)[0] ?? null
export const hisWord = (o: { carrying: boolean; inside: boolean; toDoor: boolean; saying: number }): 'letBy' | 'afterYou' | null =>
  o.saying >= VOICES ? null : o.toDoor ? 'afterYou' : o.carrying && o.inside ? 'letBy' : null

/** two of the crew met for the first time that day (nobody of them greeted the other at the door): a nod each and a hello from the one who's free; at odds, the one looks away and the other
 * leaves it. `null`: they've met already */
export const COLD_BOND = 30
export function firstMeeting(met: boolean, bond: number, atOdds: boolean): 'hello' | 'cold' | null {
  if (met) return null
  return atOdds || bond <= COLD_BOND ? 'cold' : 'hello'
}

/** someone stood before the owner: how near, and how far round from the way he faces (radians), for it to be them he's to speak to */
export const FACED = { d: 1.25, round: 1.15 } as const
/** who of these is stood before him (the room's x and z, and which way he faces), the nearest */
export function facedBy<T extends { x: number; z: number }>(me: { x: number; z: number; yaw: number }, others: readonly T[]): T | null {
  let best: T | null = null, most: number = FACED.d
  for (const o of others) {
    const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz)
    if (d > most || d < 0.05) continue
    const a = Math.atan2(dx, dz) - me.yaw
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > FACED.round) continue
    best = o; most = d
  }
  return best
}
