// (item 2031) Which word the tip has for one of the room's things upstairs as it is just now, and for what a click on it's come to (data/dormThingsText has them in three languages). Pure.
import type { Lang } from '@/data/i18n'
import { LONG, THING_BY_HAND, THING_DONE, THING_HINT, THING_LATER, THING_NAME, THING_NOBODY, type Three } from '@/data/dormThingsText'
import { OPEN_AT } from '@/game/world/hours'
import { UP_FUTONS } from './bossBedUp'
import { BOIL, FILL, SPIN, type Around, type Pressed, type ThingId, type Things } from './dormThings'
import { sinceTen } from './dormWash'

export type Tip = { title: string; hint: string }
const K: Readonly<Record<Lang, 0 | 1 | 2>> = { zh: 0, ja: 1, en: 2 }
const say = (w: Three, l: Lang, of: Readonly<Record<string, string | number>> = {}) => { const s = w[K[l]].replace(/\{(\w+)\}/g, (_, k: string) => String(of[k] ?? '')); return l === 'en' ? s.replace(/\b1 (cup|pudding)s\b/, '1 $1') : s }
const clockOf = (m: number) => `${Math.floor(((m % 1440) + 1440) % 1440 / 60)}:${String(Math.floor(((m % 60) + 60) % 60)).padStart(2, '0')}`
function longOf(min: number, l: Lang) { const h = Math.floor(min / 60), m = Math.round(min % 60); return say(h && m ? LONG.hm : h ? LONG.h : LONG.m, l, { h, m }) }
const left = (n: number) => Math.max(1, Math.ceil(n))
/** from ten in the morning till the day's getting ready (half an hour before opening), the clock's own way on goes to that: the owner off to bed then has a nap till it, at any other hour he's off to bed */
const NAP_FOR = OPEN_AT - 30 - 600
const placeOf = (id: ThingId) => +id.slice(3)

/** the free futon up here's the owner's (item 1557: with no more than the one living in; else his is down in the shop) */
const hisUp = (a: Around) => a.living.length < UP_FUTONS
/** its name by whose it is and by the season */
function nameFor(id: ThingId, a: Around, l: Lang, name: (id: string) => string): string {
  if (id.startsWith('bed')) { const who = a.living[placeOf(id)]; return who ? say(THING_NAME.bed, l, { of: name(who) }) : say(hisUp(a) ? THING_NAME.bedOwner : THING_NAME.bedFree, l) }
  if (id.startsWith('own')) { const who = a.living[placeOf(id)]; return who ? say(THING_NAME.own, l, { of: name(who) }) : say(THING_NAME.ownFree, l) }
  return say(THING_NAME[id === 'air' ? (a.season === 'hot' ? 'fan' : 'stove') : id], l)
}
/** pointed at. `one`: which of several it is (the puddings') */
export function thingTip(id: ThingId, t: Things, a: Around, one: number, l: Lang, named: (id: string) => string, asleep: readonly string[] = [], sleepable = true): Tip {
  const name = (who: string) => (who ? named(who) : '')
  const m = sinceTen(a.now), nap = m < NAP_FOR ? 'Nap' : '', of: Record<string, string | number> = {}
  let k: string
  switch (id) {
    case 'lamp': k = `lamp.${t.lamp}`; break
    case 'window': k = t.window === 2 && a.rain > 0.03 ? 'window.wet' : `window.${t.window}`; break
    case 'curtain': k = `curtain.${+t.curtain}`; break
    case 'closet': k = `closet.${+t.closet}`; break
    case 'bed0': case 'bed1': case 'bed2': {
      const who = a.living[placeOf(id)]
      k = !who ? (!sleepable ? 'bed.ownerNo' : hisUp(a) ? `bed.owner${nap}` : `bed.ownerDown${nap}`) : a.naps?.includes(who) ? 'bed.nap' : asleep.includes(who) ? 'bed.abed' : (a.here ?? a.living).includes(who) ? 'bed.here' : 'bed.away'
      break
    }
    case 'kettle': k = t.ring ? (t.heat >= 1 ? 'kettle.boils' : 'kettle.on') : t.heat > 0.6 ? 'kettle.hot' : 'kettle.cold'; of.n = left((1 - t.heat) * BOIL); break
    case 'snacks': k = t.snacks ? 'snacks.some' : 'snacks.none'; of.n = t.snacks; break
    case 'noodles': k = t.noodles ? 'noodles.some' : 'noodles.none'; of.n = t.noodles; break
    case 'fridge': k = t.door && !t.puddings.length ? 'fridge.none' : `fridge.${+t.door}`; of.n = t.puddings.length; break
    case 'pudding': k = 'pudding.of'; of.of = name(t.puddings[one] ?? t.puddings[0] ?? a.living[0] ?? ''); break
    case 'clock': k = 'clock.0'; of.t = clockOf(a.now); break
    case 'air': k = `air.${+t.air}`; break
    case 'washer': k = a.drum ? (!t.spin ? 'washer.full' : t.spin < SPIN ? 'washer.on' : a.out ? 'washer.air' : 'washer.done') : a.load ? 'washer.load' : `washer.${+t.hatch}`; of.n = left(SPIN - t.spin); break
    case 'tub': k = t.tub >= 1 ? 'tub.full' : t.pour ? 'tub.on' : 'tub.empty'; of.n = left((1 - t.tub) * FILL); break
    case 'plant': k = t.dry > 0.6 ? 'plant.dry' : t.bloom >= 3 ? 'plant.bloom' : 'plant.ok'; break
    case 'duty': k = a.living.length ? `duty.${+t.cleaned}` : 'duty.none'; of.of = name(t.duty); break
    case 'bin': k = t.bin >= 0.8 ? 'bin.full' : t.bin > 0.12 ? 'bin.some' : 'bin.clean'; break
    case 'vacuum': k = m < 480 ? 'vacuum.0' : 'vacuum.late'; break
    case 'radio': k = `radio.${t.radio}`; break
    case 'desk': k = `desk.${+t.desk}`; break
    case 'sink': k = t.tap ? 'sink.1' : t.cups ? 'sink.cups' : 'sink.0'; of.n = t.cups; break
    case 'own0': case 'own1': case 'own2': { const who = a.living[placeOf(id)]; k = !who ? 'own.free' : (a.here ?? a.living).includes(who) ? 'own.here' : 'own.away'; break }
    default: k = `${id}.0`
  }
  return { title: nameFor(id, a, l, name), hint: say(THING_HINT[k], l, of) }
}
/** clicked: what it's come to (`who`: whoever's on their way to it; '' somebody will by and by; null: nobody up there to). `weather`: tomorrow's, for the radio */
export function pressTip(id: ThingId, p: Pressed, t: Things, a: Around, who: string | null, l: Lang, named: (id: string) => string, weather = ''): Tip {
  const name = (x: string) => (x ? named(x) : '')
  const title = nameFor(id, a, l, name), thing = id.startsWith('bed') ? 'bed' : id.startsWith('own') ? 'own' : id, at = `${thing}.${p.did}`
  const of: Record<string, string | number> = { t: clockOf(a.now), n: id === 'tub' ? left((1 - t.tub) * FILL) : left(SPIN - t.spin), of: name(t.duty), w: weather, who: name(who || p.nap || '') }
  if (id === 'clock') { const till = OPEN_AT - (((a.now % 1440) + 1440) % 1440); if (till > 0) of.n = longOf(till, l); return { title, hint: say(THING_DONE[till > 0 ? 'clock.chime' : 'clock.open'], l, of) } }
  if (p.act && who) return { title, hint: say(THING_DONE[`${at}!`] ?? THING_DONE[at], l, of) }
  // (changed all the same, whether or not anybody's to come for it)
  const plain = THING_DONE[at]
  if (plain && !plain[0].includes('{who}')) return { title, hint: say(plain, l, of) }
  if (p.nap) return { title, hint: say(p.did === 'away' ? THING_DONE['bed.away'] : plain, l, of) }
  if (who === '') return { title, hint: say(THING_LATER, l) }
  return { title, hint: say((p.hand && THING_BY_HAND[thing]) || THING_NOBODY, l) }
}
