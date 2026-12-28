// (item 1694, the owner's 「員工表現不好的時候，老闆會念他，而且這會影響老闆和員工之間的關係。」) The owner's telling-off of one of his staff
// and his thanks after a rush, as shops/grill/staff/BossScold saw the moment (game/staff/scold's BOSS_TELL): whether he says anything (once
// or twice a day each, not two in a row), their bond with him moved by it (game/staff/affinity's BOND_DELTA), his word and theirs over
// their heads and in the log, their face, their head hung (SCOLD_NOW, StaffFigure)
import { useEffect, type MutableRefObject } from 'react'
import { bondAfter, bondLogged, bondOf, BOND_DELTA } from '@/game/staff/affinity'
import { bondWith, natureBy } from '@/game/staff/nature'
import { BOSS_TELL, cheerOk, HANG_AT, SCOLD_NOW, scoldGapOk, scoldKind, scoldsAfter, SORE_S, type BossSaw } from '@/game/staff/scold'
import type { Rota } from '@/game/staff/shifts'
import { CREW_ROLES, dutyDay, moodFor, OWNER_AT, SHOP, STAFF_GAZE, STAFF_TIRED } from '@/game/world/shopState'
import { BOSS_CHEER, BOSS_SCOLD, cheerLog, scoldLog, STAFF_CHEERED, STAFF_SCOLDED } from '@/data/scoldLines'
import { PART_SCOLDED } from '@/data/partLines'
import { CANDIDATES } from '@/game/staff/hiring'
import { personName } from '@/data/people'
import type { ChatCore } from '@/app/core/chat'
import type { ShopCore } from '@/app/core/shop'
import type { Lang } from '@/data/i18n'

type Say = MutableRefObject<(id: string, pool: Record<Lang, readonly string[]>, day: number, k?: number) => void>
type Hired = Record<string, Record<string, Rota>>

/** the shop and the record of someone hired (by id) */
const findRota = (h: Hired, id: string): [string, Rota] | null => {
  for (const [shop, ws] of Object.entries(h)) if (ws[id]) return [shop, ws[id]]
  return null
}
const nameOf = (shop: string, id: string, lang: Lang) => {
  const w = (CANDIDATES[shop] ?? []).find((x) => x.id === id)
  return w ? personName(w, lang) : id
}
const signed = (v: number) => (v > 0 ? `+${v}` : `−${-v}`)

export function useBossTell(chatCore: ChatCore, shopCore: ShopCore, hiredNow: MutableRefObject<Hired>, sayStaff: Say) {
  const { lang, talk } = chatCore
  const { ai, setHired } = shopCore
  useEffect(() => {
    const timers = new Set<number>()
    const later = (ms: number, f: () => void) => { const t = window.setTimeout(() => { timers.delete(t); f() }, ms); timers.add(t) }
    BOSS_TELL.tell = (e: BossSaw) => {
      if (!ai) return
      const now = performance.now(), today = dutyDay(ai)
      if (e.kind === 'scold') {
        if (!scoldGapOk(BOSS_TELL.last, now)) return
        const found = findRota(hiredNow.current, e.id)
        if (!found) return
        const [shop, r] = found
        const kind = scoldKind(e.why, STAFF_TIRED.has(e.id), today, r.scolds)
        if (!kind) return
        BOSS_TELL.last = now
        // (item 1969: the harder on one who takes it to heart: natureBy)
        const v = bondAfter(r.bond, kind, natureBy(e.id)) - bondOf(r.bond)
        setHired((h) => {
          const x = h[shop]?.[e.id]
          if (!x) return h
          const bond = bondAfter(x.bond, kind, natureBy(e.id))
          return { ...h, [shop]: { ...h[shop], [e.id]: { ...x, bond, scolds: scoldsAfter(x.scolds, today),
            bondLog: bondLogged(x.bondLog, { d: today, k: kind, v: bond - bondOf(x.bond) }) } } }
        })
        SCOLD_NOW.set(e.id, { at: now, why: e.why, kind })
        const k = Math.floor(Math.random() * 3)
        sayStaff.current('owner', kind === 'nag' ? BOSS_SCOLD.nag : kind === 'chide' ? BOSS_SCOLD.chide : BOSS_SCOLD[e.why], SHOP.day, k)
        moodFor(e.id, 'surprised', HANG_AT * 1000)
        // (a look round at him as he says it, then their head goes down (StaffFigure, by SCOLD_NOW))
        STAFF_GAZE.set(e.id, { x: OWNER_AT.x, z: OWNER_AT.z, from: now + 150, until: now + HANG_AT * 1000 })
        later(HANG_AT * 1000, () => {
          // (item 2029: a part-timer flusters: the first telling-off of a thing, not the nagging)
          sayStaff.current(e.id, kind === 'scold' && CREW_ROLES.get(e.id) === 'part' ? PART_SCOLDED : STAFF_SCOLDED[kind], SHOP.day, k)
          // (sore after it, a telling-off; worn out and spoken to, sheepish)
          // (item 1969: the longer on their face, the harder they take it; past the crying (moodCues' TOLD_CRY) the face alone)
          moodFor(e.id, kind === 'chide' ? 'shy' : 'mad', SORE_S * 1000, { act: null })
          talk('staff', scoldLog(lang, nameOf(shop, e.id, lang), e.why, signed(v)))
        })
        return
      }
      // (a rush got through: those on today he hasn't thanked yet)
      const who = e.ids.map((id) => [id, findRota(hiredNow.current, id)] as const).filter((x): x is readonly [string, [string, Rota]] => !!x[1] && cheerOk(x[1][1].cheered, today))
      if (!who.length) return
      setHired((h) => {
        let out = h
        for (const [id, [shop]] of who) {
          const x = out[shop]?.[id]
          if (!x) continue
          const bond = bondAfter(x.bond, 'cheer', natureBy(id))
          out = { ...out, [shop]: { ...out[shop], [id]: { ...x, bond, cheered: today, bondLog: bondLogged(x.bondLog, { d: today, k: 'cheer', v: bond - bondOf(x.bond) }) } } }
        }
        return out
      })
      const k = Math.floor(Math.random() * 3)
      sayStaff.current('owner', BOSS_CHEER, SHOP.day, k)
      for (const [id] of who) moodFor(id, 'happy', 3600)
      const [first] = who[Math.floor(Math.random() * who.length)]
      later(1100, () => {
        sayStaff.current(first, STAFF_CHEERED, SHOP.day, k)
        const by = who.map(([id]) => bondWith(natureBy(id), 'cheer', BOND_DELTA.cheer)), lo = Math.min(...by), hi = Math.max(...by)
        talk('staff', cheerLog(lang, who.map(([id, [s]]) => nameOf(s, id, lang)), lo === hi ? signed(lo) : `${signed(lo)}～${signed(hi)}`))
      })
    }
    // (in development, `__scold(id, 'pass')`, `__cheer()`: as if the owner had seen it just now, to try what follows)
    if (import.meta.env.DEV) Object.assign(window, {
      __scold: (id: string, why: 'doze' | 'pass' = 'pass') => { BOSS_TELL.last = -Infinity; BOSS_TELL.tell({ kind: 'scold', id, why }) },
      __cheer: (ids?: string[]) => BOSS_TELL.tell({ kind: 'cheer', ids: ids ?? Object.values(hiredNow.current).flatMap((ws) => Object.keys(ws)) }),
    })
    return () => { BOSS_TELL.tell = () => {}; timers.forEach((t) => window.clearTimeout(t)); timers.clear() }
  }, [ai, lang, talk, setHired, hiredNow, sayStaff])
}
