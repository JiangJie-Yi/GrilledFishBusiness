// (item 2027) A shop's nights in outline, for what the sake offered at its shrine comes to: they come, order, wait, eat, write it up by the shop's own rules (game/guests, game/kitchen, game/play/
// blessing); a kitchen in place of the crew (`KITCHEN`), as slow as a night's was measured (docs/DETAILS.md, items 1107, 1902: 34 to 37 sat in, about a hundred dishes, 53 to 93 minutes to the
// table, NT$18,500 to 22,000). The blessing on all night, or never. Seeded: the same nights every time.
import { DISHES } from '@/data/menu'
import { comesAlone, drinksAlcohol, kindOf } from '@/data/guests'
import { RICE_SIDE } from '@/data/sides'
import { crowdCap, crowdMask, mayComeIn } from '@/game/guests/crowdCap'
import { dishCap, FLOWS, hourGap, wantOf } from '@/game/guests/flow'
import { eatsUp } from '@/game/guests/leftovers'
import { okawariChance } from '@/game/guests/okawari'
import { orderBy, readyIn } from '@/game/guests/phoneOrders'
import { flowOf, visitStars, writesReview, type Visit } from '@/game/guests/reputation'
import { treatIn } from '@/game/guests/purse'
import { EAT_MINUTES, gaveUpOnNext, overstayed } from '@/game/guests/stay'
import { takeoutGap, TAKEOUT_MAX, takeoutSize, type OrderBy } from '@/game/guests/takeout'
import { appetite, likes, worthTo } from '@/game/guests/tastes'
import { entryPull, mainPull, pickOrders, takesAt, tooDear } from '@/game/kitchen/orderPick'
import { SAKE_SIDE } from '@/game/kitchen/sakeStand'
import { hasDish, sideChance } from '@/game/kitchen/sides'
import { SOUP_SIDE } from '@/game/kitchen/soup'
import { blessBuffs, blessDish, blessEased, blessPull, blessTick, blessedFor, BLESSED_AT, BLESS_MORE, type BlessSpan } from '@/game/play/blessing'
import { DRINKS } from '@/shops/grill/bar'

const SEATS = 10, BENCH = 6, BENCH_WAIT = 90, PATIENCE = 150, TICK = 0.8
/** how many things it has on the go, how long each takes to the table (half of it the crew's hands and feet, half the fire's own time), a stool's clearing, and paying and going (the shop's minutes) */
const KITCHEN = { hands: 18, dish: [62, 90], clear: 26, pay: 6 } as const
/** a takeaway's own way (phoneOrders' readyIn: about as long on the fire, half of what's on the go still to get to it), and its fetching */
const FIRE_MIN = 12, FETCHED = 5
const DISH = DISHES[0], SIDES = new Set(['Rice', 'MisoSoup', 'Sake']), priceOf = (id: string) => DISH.items.find((x) => x.id === id)!.price
// (item 2024: none of the lobster and the kinki, dear as they are: one or two of a night have them, those with an occasion for it (game/guests/purse), the blessing on the shop or not)
const MENU = [...DISH.items.filter((x) => !SIDES.has(x.id) && !treatIn([{ id: x.id }])).map((x) => ({ parts: [{ id: x.id }], price: x.price })),
  ...DISH.bases.map((b) => ({ parts: Object.keys(b.includes ?? {}).map((id) => ({ id })), price: b.price }))]

type Dish = { price: number; ready: number }
type Sat = { id: number; seat: number; since: number; dishes: Dish[]; ate: number; first: number; last: number; taste: number; bill: number; drinks: number; next: number; rice: boolean }
export type Nights = Record<OrderBy, number> & { sat: number; fed: number; spent: number; dishes: number; most: number; left: number; waits: number; walked: number; awaySpent: number; visits: Visit[] }

/** how long a dish takes with the crew at the blessing's pace, of what it does */
const brisk = (on: boolean) => 0.5 + 0.5 / blessBuffs(on).pace

export function nightsOf(nights: number, blessed: boolean, stars = 4.2, seed = 20271228): Nights {
  let s = seed
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647)
  const out: Nights = { walk: 0, call: 0, app: 0, sat: 0, fed: 0, spent: 0, dishes: 0, most: 0, left: 0, waits: 0, walked: 0, awaySpent: 0, visits: [] }
  let id = 0
  for (let n = 0; n < nights; n++) {
    const spans: BlessSpan[] = [], hands: number[] = Array(KITCHEN.hands).fill(0), stools: number[] = Array(SEATS).fill(0), bench: { id: number; since: number }[] = []
    let door = 0, away = 0, was = false, sat: Sat[] = [], boxes: number[] = []
    const order = (who: number, want: number, seated: boolean, on: boolean, now: number) => {
      const kind = kindOf(who).kind, cap = dishCap(false, seated), own = seated ? appetite(who, want, cap) : Math.min(want, cap), ids: string[] = [], dishes: Dish[] = []
      pickOrders(MENU, own + blessDish(on, rnd(), seated, eatsUp(kind, own + 1)), (e) => {
        if (rnd() > takesAt(e.price, worthTo(who, e.price))) return tooDear(ids.length, rnd())
        ids.push(...e.parts.map((x) => x.id))
        dishes.push({ price: e.price, ready: 0 })
        return true
      }, rnd, (e) => entryPull(e) * likes(kind, e.parts, e.price) * (seated ? mainPull(ids, e.parts) : 1) * blessPull(on, e.price, seated))
      for (const d of dishes) {
        const k = hands.indexOf(Math.min(...hands)), len = KITCHEN.dish[0] + rnd() * (KITCHEN.dish[1] - KITCHEN.dish[0])
        d.ready = hands[k] = Math.max(now, hands[k]) + len * brisk(on)
      }
      const rice = seated && hasDish(ids) && rnd() < sideChance('rice', ids)
      let sides = rice ? RICE_SIDE.price : 0
      if (hasDish(ids) && rnd() < (seated ? sideChance('soup', ids) : SOUP_SIDE)) sides += priceOf('MisoSoup')
      if (seated && drinksAlcohol(who) && rnd() < SAKE_SIDE * blessBuffs(on).sake) sides += priceOf('Sake')
      return { dishes, sides, rice }
    }
    const sit = (who: number, seat: number, now: number, on: boolean) => {
      const { dishes, sides, rice } = order(who, Math.max(1, wantOf('steady', rnd(), rnd())), true, on, now)
      if (!dishes.length) return
      out.sat++; out.dishes += dishes.length; out.most = Math.max(out.most, dishes.length)
      stools[seat] = Infinity
      sat.push({ id: who, seat, since: now, dishes, ate: 0, first: 0, last: 0, taste: 0, bill: sides, drinks: 0, next: now + 3, rice })
    }
    const someone = (minute: number) => { do id++; while (!comesAlone(id, minute)); return id }
    for (let now = 0; now < 780; now += TICK) {
      // (in from 16:30: the last sat down at 01:30, the last taken to go at 02:00)
      const minute = (16 * 60 + 30 + now) % 1440, open = now < 540, on = blessed && now < 600, crowd = 1 / (on ? BLESS_MORE : 1), free = () => stools.findIndex((x) => x <= now)
      blessTick(spans, now, on, was); was = on
      door += TICK; away += TICK
      for (const b of [...bench]) if (!open || now - b.since - blessEased(spans, b.since, now) > BENCH_WAIT) {
        bench.splice(bench.indexOf(b), 1)
        if (open) { out.walked++; out.visits.push({ id: b.id, taste: null, waited: now - b.since, walkedOut: true, gripes: ['wait'] }) }
      }
      if (open && bench.length && free() >= 0) sit(bench.shift()!.id, free(), now, on)
      if (open && door > (7 + rnd() * 6) * crowd * FLOWS.steady.gap(now / 540) * hourGap(minute) / flowOf(stars).more) {
        door = 0
        const cap = crowdCap(SEATS, BENCH, crowdMask({ stars, streak: 0, blessed: on, music: false, crewFull: true, menu: 24, minute, rain: false, flow: 'steady' }))
        if (mayComeIn(sat.length + bench.length, cap, rnd())) {
          const who = someone(minute)
          if (free() >= 0) sit(who, free(), now, on)
          else if (bench.length < BENCH) bench.push({ id: who, since: now })
        }
      }
      boxes = boxes.filter((t) => now < t)
      if (now < 570 && boxes.length < TAKEOUT_MAX && away > takeoutGap(!open, crowd) * (0.6 + rnd() * 0.8)) {
        away = 0
        const ahead = hands.filter((h) => h > now).length / 2
        const by = orderBy(rnd()), { dishes, sides } = order(someone(minute), takeoutSize(by === 'app', rnd()), false, on, now)
        if (dishes.length) { out[by]++; out.awaySpent += dishes.reduce((m, d) => m + d.price, sides); boxes.push(now + readyIn(dishes.map(() => FIRE_MIN), ahead) * brisk(on) + FETCHED) }
      }
      sat = sat.filter((g) => {
        // (a drink out of the fridge, and another a while after it's gone: about 1.6 a head as it is)
        if (open && now >= g.next && g.drinks < 4 && rnd() < 1 - Math.exp(-TICK * (g.drinks ? 1 / 60 : 1 / 25) * blessBuffs(on).thirst)) { g.drinks++; g.next = now + 14; g.bill += DRINKS[Math.floor(rnd() * DRINKS.length)].price }
        if (g.ate < g.dishes.length && g.dishes[g.ate].ready <= now && (!g.last || now >= g.last + EAT_MINUTES)) {
          const d = g.dishes[g.ate++]
          if (!g.first) { g.first = now; out.waits += now - g.since }
          g.last = now; g.bill += d.price; g.taste += Math.max(20, Math.min(98, 76 + 16 * (rnd() + rnd() + rnd() - 1.5)))
          if (g.rice && g.ate < g.dishes.length) { g.rice = false; if (rnd() < okawariChance((g.dishes.length - g.ate) / g.dishes.length) * blessBuffs(on).again) g.bill += RICE_SIDE.price }
        }
        const eating = g.last > 0 && now < g.last + EAT_MINUTES, ease = blessEased(spans, g.since, now)
        const fed = g.ate >= g.dishes.length && !eating
        const enough = !eating && (g.last ? gaveUpOnNext(g.last, now - blessEased(spans, g.last, now)) || overstayed(g.since, now - ease) : now - g.since - ease > PATIENCE)
        if (!fed && !enough) return true
        stools[g.seat] = now + KITCHEN.pay + KITCHEN.clear / blessBuffs(on).pace
        if (g.first) { out.fed++; out.spent += g.bill; out.left += g.dishes.length - g.ate } else out.walked++
        const gripes: Visit['gripes'] = [], waited = (g.first || now) - g.since
        if (rnd() < 0.05) gripes.push('tissue')
        if (rnd() < 0.04) gripes.push('toilet')
        if (rnd() < 0.03) gripes.push('sick')
        if (waited > 180) gripes.push('wait')
        out.visits.push({ id: g.id, taste: g.first ? g.taste / g.ate : null, waited, walkedOut: !g.first, gripes, ...(g.first && blessedFor(spans, g.since, now) >= BLESSED_AT ? { blessed: true } : {}) })
        return false
      })
    }
  }
  for (const v of out.visits) v.wrote = writesReview(v, rnd())
  return out
}

/** what's to be said of them: how many of each kind, what one sat in spends and what a takeaway comes to, the reviews' stars, how many are good (four stars and up) and five stars */
export function toldOf(o: Nights) {
  const stars = o.visits.filter((v) => v.wrote).map(visitStars), part = (f: (x: number) => boolean) => stars.filter(f).length
  return { sat: o.sat, walk: o.walk, call: o.call, app: o.app, head: o.spent / o.fed, box: o.awaySpent / (o.walk + o.call + o.app), each: o.dishes / o.sat, most: o.most, left: o.left / o.fed, wait: o.waits / o.fed,
    walked: o.walked, reviews: stars.length, stars: stars.reduce((a, b) => a + b, 0) / stars.length, good: part((x) => x >= 4), five: part((x) => x >= 4.5), poor: part((x) => x < 3) }
}
