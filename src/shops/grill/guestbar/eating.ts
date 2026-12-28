// (item 1947, the owner's 「明明是在喝飲品，但食物卻在減少」) Each customer's meal a frame on (game/guests/meal): what's before them told it, whether their hands are free for the next
// mouthful, their drink and their soup had in between two of them, and nothing else less meanwhile. What's left of their rice, their soup and their dishes is
// told those who draw them (LEFT: SideBowls, Stove), and where the next mouthful's to be taken up from, their figure (scene/people/tips); what's off the fire is
// Roasting's (roasting/morsel). GuestBar3D calls it once a frame, after it's been round its customers.
import * as THREE from 'three'
import { CRUMBS, DRY, LEFT, MEALS, PICK_K, SUP_DRY, between, byHand, dishAt, drank, drinkFits, handDish, hushed, newMeal, nextOf, riceSeen, serve, sideSeen, soupSeen, stepMeal, supped, toEat, waitsDue, type Meal, type Table } from '@/game/guests/meal'
import { CHOP_HOLDS, DRINK_DUE, chopsOut, chopsReady } from '@/game/guests/chopHold'
import { gasshoOn } from '@/game/guests/pairTalk'
import { SHOP } from '@/game/world/shopState'
import { TIPS } from '@/scene/people/tips'
import { BOWLS, DASHING, KITCHEN } from '@/shops/grill/bar'
import { riceFace } from '@/shops/grill/kitchen/SideBowls'
import { DISH_SCALE } from '@/shops/grill/kitchen/dishEaten'
import { SOUP_SIP_S } from './service'
import { TABLE_AT, aimAt, mouthfulOf, onDish, sideBitesFrame } from './sideBite'
import type { Shown } from './seats'

/** a place's keys, made once */
type Keys = { rice: string; soup: string; dish: string[] }
const KEYS: Keys[] = []
const keysOf = (seat: number) => (KEYS[seat] ??= { rice: `rice:${seat}`, soup: `soup:${seat}`, dish: Array.from({ length: 6 }, (_, i) => `dish:${seat}:${i}`) })

/** the soup's time at the lips, of the whole of a mouthful of it (FolkFigure's): from and how long */
const SOUP_LIPS = 0.42, SOUP_DOWN = 0.26
/** how far that mouthful's gone down (0..1; below nought, not there yet) */
export const soupLips = (s: Pick<Shown, 'soupSipAt'>, clock: number) => (s.soupSipAt === undefined ? -1 : ((clock - s.soupSipAt) / SOUP_SIP_S - SOUP_LIPS) / SOUP_DOWN)

/** food before them, nothing else in hand, and still no chopsticks in it after this long (s): on with it all the same (a figure not drawn, or kept from them) */
const STUCK_S = 6
/** the tips down into the rice, this far over where its heap stands (the bar's frame) */
const HEAP_UP = 0.012
const NO_DISHES: readonly string[] = []
const TABLE: Table = { ready: false, wait: false, hurry: false }, SCALE = new THREE.Vector3()

/** nothing but the soup left before them, a mouthful of it this soon after the last (s) */
export const SOUP_AGAIN_S = 1.2
/** whether a sip of their drink fits now, or a mouthful of their soup: between two mouthfuls, and with something to wash down */
export const sipFits = (id: number) => drinkFits(MEALS.get(id), DRY)
export const soupFits = (id: number) => drinkFits(MEALS.get(id), SUP_DRY)
/** and whether what they've had of their soup leaves any; whether there's nothing else before them to eat (it's drunk up sooner) */
export const soupLeft = (seat: number) => (LEFT.get(keysOf(seat).soup) ?? 1) > CRUMBS
export const onlySoup = (id: number) => !toEat(MEALS.get(id))
/** nothing in their tips or their hand (a rice ball's held till it's eaten) */
export const handEmpty = (id: number) => between(MEALS.get(id))

const tell = (key: string, left: number) => { if (LEFT.get(key) !== left) LEFT.set(key, left) }

/** a frame on (`dt`, the shop's seconds; `clock`, its clock), in the bar's `frame` */
export function eatingFrame(shown: readonly Shown[], dt: number, clock: number, frame: THREE.Object3D | null) {
  for (const s of shown) {
    const sat = s.phase === 'sit'
    let m = MEALS.get(s.id)
    if (!m) { if (!sat) continue; MEALS.set(s.id, (m = newMeal())) }
    const K = keysOf(s.seat), hold = CHOP_HOLDS.get(s.id), tips = TIPS.get(s.id)
    if (sat) serve(m, BOWLS.setAt.get(K.rice), BOWLS.setAt.get(K.soup), KITCHEN.seats.get(s.seat) ?? NO_DISHES)
    // (their drink: something to eat before the next; their soup, as much gone as has gone down)
    if (s.sipAt !== undefined) drank(m)
    const down = soupLips(s, clock)
    if (s.soupSipAt !== undefined && down >= 1 && m.supAt !== s.soupSipAt) { m.supAt = s.soupSipAt; supped(m) }
    // (their hands free of all else, and what they eat with in them; out of the hand, that hand itself: a rice ball went up to the mouth of one still at their phone)
    const free = sat && s.sipAt === undefined && s.soupSipAt === undefined && !s.wipeAt && !s.leaving && !DASHING.has(s.id) && !gasshoOn(s.gassho, clock * 1000)
    const hush = hushed(m, !!tips?.talking, dt), due = waitsDue(m, DRINK_DUE.has(s.id), dt)
    TABLE.wait = hush || due
    TABLE.hurry = !!SHOP.hurry
    const act = m.of ?? nextOf(m, TABLE.hurry)
    // (their rice once the bowl's up in their other hand: gone for as it came up off the bar, the sticks went in through its foot)
    const up = act !== 'rice' || m.of !== null || !tips?.bowl || tips.up
    const got = free && up && (byHand(m) ? !chopsOut(hold) && (tips?.eats ?? true) : !hold || chopsReady(hold))
    m.stuck = got || !free || act === null || TABLE.wait ? 0 : m.stuck + dt
    TABLE.ready = got || (free && m.stuck > STUCK_S)
    if (sat || m.of !== null || m.held) stepMeal(m, dt, TABLE)
    if (!sat) continue
    if (BOWLS.setAt.has(K.rice)) tell(K.rice, riceSeen(m))
    if (BOWLS.setAt.has(K.soup)) tell(K.soup, soupSeen(m, s.soupSipAt !== undefined && m.supAt !== s.soupSipAt ? down : 0))
    for (let i = 0; i < m.ids.length && i < K.dish.length; i++) tell(K.dish[i], sideSeen(m, i))
    if (tips && frame) { tips.seat = s.seat; aim(tips, m, K, frame) }
  }
  sideBitesFrame(frame)
  // (what's been taken away: told of no more, the next one set there a full one from its first moment)
  for (const k of LEFT.keys()) if (k.startsWith('dish') ? !TABLE_AT.has(k) : !BOWLS.setAt.has(k)) LEFT.delete(k)
  for (const id of MEALS.keys()) { let here = false; for (const s of shown) if (s.id === id) { here = true; break } if (!here) MEALS.delete(id) }
}

/** where their tips go for the next of their rice or their dishes, and where their bowl of rice stands: told their figure */
function aim(t: NonNullable<ReturnType<typeof TIPS.get>>, m: Meal, K: Keys, frame: THREE.Object3D) {
  const riceAt = BOWLS.setAt.has(K.rice) ? TABLE_AT.get(K.rice) : undefined, up = frame.matrixWorld.elements[5]
  t.bowl = riceAt ? K.rice : ''
  if (riceAt) {
    frame.localToWorld(t.bowlAt.copy(riceAt.at))
    frame.getWorldQuaternion(t.bowlQ)
    t.riceUp = (riceFace(riceSeen(m), SCALE) + HEAP_UP * SCALE.y) * up
  }
  const act = m.of ?? nextOf(m)
  // (off the fire: roasting/morsel's to tell)
  if (act === 'grill') return
  const i = dishAt(m), at = act === 'rice' ? riceAt : act === 'side' ? TABLE_AT.get(K.dish[i]) : undefined
  t.ok = !!at
  if (!at || !act) { t.wide = t.past = 0; return }
  // (once it's in the tips it's told as it was picked up: guestbar/sideBite)
  if (m.of === act && m.k >= PICK_K) return
  const b = mouthfulOf(m, act, i)
  frame.localToWorld(act === 'rice' || !b ? t.food.copy(at.at) : onDish(b.at, at, t.food))
  if (act === 'rice') t.food.y += t.riceUp
  if (b) aimAt(t, b, (frame.matrixWorld.getMaxScaleOnAxis() * DISH_SCALE) / (t.hand.matrixWorld.getMaxScaleOnAxis() || 1), act === 'side' && handDish(m.ids[i]))
  if (m.of !== act) t.wide = 0
}
