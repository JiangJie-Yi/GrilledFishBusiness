// (item 1960, the owner's 「打情罵俏->曖昧->發展出戀情…三角關係…處不來，爭執的問題，就有可能中途搬離」) How it goes between them all, as the app has it: a day of it taken as each business day ends (autoPilot; the
// rules game/staff/heartDay), said in the day's log at its turns, and what the player does about it from the relations chart: the two of a quarrel sat down for a talk, the owner's own answer when
// two of them put it to him.
import { CANDIDATES } from '@/game/staff/hiring'
import type { Worker } from '@/data/staff'
import type { Lang } from '@/data/i18n'
import { personName } from '@/data/people'
import { bondLogged, bondOf, pairKey, pairNow } from '@/game/staff/affinity'
import { charmOf } from '@/game/staff/charm'
import { OWNER, type Three } from '@/game/staff/courtship'
import { mayTalk, talkOdds, talkedTo } from '@/game/staff/friction'
import { TURNS, dayOfHearts, didForHer, mateOf, ownerChooses, withSore, type HeartMate, type HeartNews, type HeartOut } from '@/game/staff/heartDay'
import { newsSays, talkedSays } from '@/game/staff/heartSay'
import { natureOf } from '@/game/staff/nature'
import { nerveOf } from '@/game/staff/nerve'
import type { Ties } from '@/game/staff/romance'
import type { Rota } from '@/game/staff/shifts'
import { moodFor } from '@/game/world/shopState'
import { AT_HOME } from '@/shops/grill/rooms/dorm/homeNow'
import type { AskLink } from '@/ui/kit/officeFocus'
import type { ChatCore } from '@/app/core/chat'

type Hired = Record<string, Record<string, Rota>>
type Ref<T> = { current: T }
type Set_<T> = (f: T | ((was: T) => T)) => void
const whoIs = (id: string): Worker | undefined => { for (const l of Object.values(CANDIDATES)) { const w = l.find((x) => x.id === id); if (w) return w } return undefined }
const everyone = (hired: Hired) => Object.values(hired).flatMap((ws) => Object.entries(ws)).flatMap(([id, r]) => { const w = whoIs(id); return w ? [{ w, r }] : [] })
/** those taken on, as the rules have them: `bond` with the owner (as it stands, or as the day leaves it), who worked the day */
export const matesNow = (hired: Hired, day: number, bond?: (id: string) => number | undefined, without?: ReadonlySet<string>): HeartMate[] =>
  everyone(hired).filter(({ w }) => !without?.has(w.id)).map(({ w, r }) => mateOf(w, r, bond?.(w.id) ?? bondOf(r.bond), r.last === day))

/** the day's end: what's between them all a day on. `bond` each one's with the owner as the day leaves it; `leaving` those who've handed in their notice; `night` who he was up there with last night */
export function endHearts(i: { day: number; hired: Hired; pairs: Record<string, number>; ties: Ties; three: Three | null; bond: (id: string) => number | undefined; leaving: ReadonlySet<string>; night: string | null }): HeartOut {
  // (what two of them did together upstairs since the last day's end, as it was seen; and what the owner did for each)
  const did: Record<string, number> = { ...AT_HOME.did }
  for (const k of Object.keys(AT_HOME.did)) delete AT_HOME.did[k]
  for (const { w, r } of everyone(i.hired)) { const n = didForHer(r.bondLog, i.day); if (n) { const k = pairKey(OWNER, w.id); did[k] = (did[k] ?? 0) + n } }
  return dayOfHearts({ day: i.day, crew: matesNow(i.hired, i.day, i.bond, i.leaving), pairs: i.pairs, ties: i.ties, three: i.three, did, night: i.night })
}
/** a turn of it in the day's log, with a button to where the player can do something about it */
export function sayHearts(news: readonly HeartNews[], lang: Lang, talk: ChatCore['talk']) {
  const name = (id: string) => { const w = whoIs(id); return w ? personName(w, lang) : id }, charm = (id: string) => { const w = whoIs(id); return w ? charmOf(w) : 50 }
  for (const n of news) {
    if (!TURNS.has(n.k)) continue
    const link: AskLink | undefined = n.k === 'showdown' && n.x === OWNER ? { staff: n.a, ask: 'three' } : n.k === 'row' || n.k === 'omen' ? { staff: n.a, ask: 'row', other: n.b } : undefined
    talk('staff', newsSays(n, lang, name, charm), undefined, undefined, link)
  }
}

export type HeartsPart = {
  /** the two of a quarrel sat down with the owner: how it went (0: nothing to talk over, or once today already) */
  talkTo: (a: string, b: string) => 1 | -1 | 0
  /** the owner's answer to the two after him ('none': neither), or, after somebody himself, stepping back ('bow') */
  chooseThree: (pick: string) => void
}
/** what the player does about it */
export function heartsPart(i: { today: () => number; langRef: Ref<Lang>; talk: ChatCore['talk']; hiredNow: Ref<Hired>; setHired: Set_<Hired>; pairsNow: Ref<Record<string, number>>; setPairs: Set_<Record<string, number>>;
  tiesNow: Ref<Ties>; setTies: Set_<Ties>; threeNow: Ref<Three | null>; setThree: Set_<Three | null> }): HeartsPart {
  const name = (id: string) => { const w = whoIs(id); return w ? personName(w, i.langRef.current) : id }
  const rota = (id: string) => { for (const ws of Object.values(i.hiredNow.current)) if (ws[id]) return ws[id]; return undefined }
  const pairs = (p: Record<string, number>) => { i.pairsNow.current = p; i.setPairs(p) }, ties = (t: Ties) => { i.tiesNow.current = t; i.setTies(t) }
  return {
    talkTo(a, b) {
      const k = pairKey(a, b), t = i.tiesNow.current[k], A = whoIs(a), B = whoIs(b), day = i.today()
      if (!t || !A || !B || !mayTalk(t, day)) return 0
      const over = t.over, r = talkedTo(t, k, day, talkOdds(bondOf(rota(a)?.bond), bondOf(rota(b)?.bond), Math.min(nerveOf(A), nerveOf(B))))
      ties({ ...i.tiesNow.current, [k]: withSore(t, r.sore) })
      pairs({ ...i.pairsNow.current, [k]: Math.max(0, Math.min(100, pairNow(i.pairsNow.current, a, b, natureOf(A), natureOf(B)) + r.bond)) })
      for (const id of [a, b]) moodFor(id, r.well ? 'shy' : 'mad', 3200, { size: 0 })
      i.talk('staff', talkedSays(a, b, over, r.well, i.langRef.current, name))
      return r.well ? 1 : -1
    },
    chooseThree(pick) {
      const three = i.threeNow.current, day = i.today()
      if (!three) return
      const r = ownerChooses({ day, crew: matesNow(i.hiredNow.current, day), pairs: i.pairsNow.current, ties: i.tiesNow.current, three }, pick)
      pairs(r.pairs); ties(r.ties)
      i.threeNow.current = r.three; i.setThree(r.three)
      if (Object.keys(r.bonds).length || r.parts) i.setHired((h) => Object.fromEntries(Object.entries(h).map(([shop, ws]) => [shop, Object.fromEntries(Object.entries(ws).map(([id, x]) => [id, heartsOn(x, id, r, day)]))])))
      sayHearts(r.news, i.langRef.current, i.talk)
    },
  }
}
/** one's rota with what the day (or the owner's answer) did to it: their bond with him, noted; his companion no longer; out of the room upstairs */
export function heartsOn(r: Rota, id: string, o: Pick<HeartOut, 'bonds' | 'parts'> & Partial<Pick<HeartOut, 'goes'>>, day: number): Rota {
  let out = r
  const v = o.bonds[id]
  if (v) { const was = bondOf(out.bond), bond = Math.max(0, Math.min(100, was + v)); out = { ...out, bond, bondLog: bondLogged(out.bondLog, { d: day, k: 'heart', v: bond - was }) } }
  if (o.parts === id) out = { ...out, companion: false }
  if (o.goes?.id === id) out = { ...out, lives: false, companion: false, lodgeNo: day }
  return out
}
