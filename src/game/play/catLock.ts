/**
 * (item 1979, the owner's 「招財貓拉門需用鑰匙開」) The lock on the cupboard under the beckoning cats, where the treasure chest is: one lock where its two sliding
 * doors meet, holding them both. A door clicked, or the cat's key brought to the lock, and the key goes in and turns, and the door slides; it stays in the lock
 * as long as either stands open; both shut again, it turns back, comes out and goes home to the ring. By itself too (`look`): opened, a look in, shut.
 * What's drawn of it: shops/grill/guestbar/catKey (the key and the lock), genkan's CatStandDoors (the doors).
 */
export type CatDoor = 0 | 1
/** what the key's doing: coming to the lock (from the ring, or from where the hand has it), going in, turning; turning back, drawn out, going home */
export type CatDo = 'come' | 'in' | 'turn' | 'back' | 'out' | 'go'
/** how long each takes (s) */
export const CAT_S: Readonly<Record<CatDo, number>> = { come: 0.62, in: 0.2, turn: 0.36, back: 0.3, out: 0.18, go: 0.55 }
/** the door the chest's behind (0 the front one, on the right as you face it; 1 the one behind it) */
export const CHEST_DOOR: CatDoor = 1
/** how long both have stood shut before it's locked again; how long a look in by itself leaves it open (s) */
export const CAT_REST = 0.35, LOOK_S = 2.6

export type CatRun = {
  /** where the key is: on the ring, in the player's hand, or out of both (on its way, or in the lock) */
  key: 'ring' | 'hand' | 'out'
  do: CatDo | null
  /** how far into it (s); with nothing to do, how long the doors have stood shut */
  t: number
  locked: boolean
  open: [boolean, boolean]
  /** the door to slide open as soon as it's unlocked */
  want: CatDoor | null
  /** opened by itself: how long it's to stand open yet (s); null, somebody's hand */
  stay: number | null
  /** brought to the lock in the hand: hardly any way to come */
  quick: boolean
}
export const newCatRun = (): CatRun => ({ key: 'ring', do: null, t: 0, locked: true, open: [false, false], want: null, stay: null, quick: false })

const begin = (r: CatRun, d: CatDo) => { r.do = d; r.t = 0; r.quick = false }
/** how long what it's doing takes (s) */
const lasts = (r: CatRun) => (r.quick ? CAT_S.in : CAT_S[r.do!])
/** a door slid open, the other shut (one's always before the other: item 1330's own) */
const slide = (r: CatRun, k: CatDoor) => { r.open = [k === 0, k === 1]; r.t = 0 }

/** a door clicked: the key fetched for it, or (already unlocked) it slides open or shut */
export function clickCatDoor(r: CatRun, k: CatDoor) {
  r.stay = null
  if (!r.locked && r.do === null) { if (r.open[k]) { r.open = [false, false]; r.t = 0 } else slide(r, k); return }
  r.want = k
  // (the key in the hand, or on its way home: this one's wanted of it; on the ring, off it)
  if (r.do === null) { r.key = 'out'; begin(r, 'come') }
}
/** the key taken off the ring in the hand; true if it was there to take */
export function takeCatKey(r: CatRun) {
  if (r.key !== 'ring' || r.do !== null) return false
  r.key = 'hand'
  return true
}
/** the key in the hand brought to the lock: in it goes, and the chest's door's to open */
export function touchCatLock(r: CatRun) {
  if (r.key !== 'hand') return false
  r.key = 'out'
  r.want = CHEST_DOOR
  begin(r, 'come')
  r.quick = true
  return true
}
/** let go of anywhere else: home to the ring */
export function dropCatKey(r: CatRun) { if (r.key === 'hand') { r.key = 'out'; begin(r, 'go') } }
/** the key in the lock clicked: the doors shut, and it's locked and goes home */
export function lockCat(r: CatRun) { if (!r.locked && r.do === null) { r.open = [false, false]; r.t = 0; r.stay = null } }
/** opened by itself for a moment (the owner's own look in, something new put away), if nobody's at it */
export function lookInCat(r: CatRun) {
  if (!r.locked || r.do !== null || r.key !== 'ring') return false
  clickCatDoor(r, CHEST_DOOR)
  r.stay = LOOK_S
  return true
}

/** `dt` seconds on; `shut` whether both doors are right home. What happened in it, for the sounds: the key touched the lock, turned either way, was home */
export function catTick(r: CatRun, dt: number, shut: boolean): 'in' | 'unlocked' | 'locked' | 'home' | null {
  r.t += dt
  if (r.do === null) {
    if (r.locked) return null
    if (r.open[0] || r.open[1]) {
      if (r.stay !== null && (r.stay -= dt) <= 0) lockCat(r)
      if (r.open[0] || r.open[1]) r.t = 0
      return null
    }
    if (!shut) r.t = 0
    else if (r.t >= CAT_REST) begin(r, 'back')
    return null
  }
  if (r.t < lasts(r)) return null
  switch (r.do) {
    case 'come': begin(r, 'in'); return 'in'
    case 'in': begin(r, 'turn'); return null
    case 'turn':
      r.locked = false
      r.do = null
      r.t = 0
      if (r.want !== null) slide(r, r.want)
      r.want = null
      return 'unlocked'
    // (wanted again while it was being locked: back in at once, from as far as it had got)
    case 'back': r.locked = true; begin(r, r.want !== null ? 'turn' : 'out'); return 'locked'
    case 'out': begin(r, r.want !== null ? 'in' : 'go'); return null
    case 'go':
      if (r.want !== null) { begin(r, 'come'); return null }
      r.do = null
      r.t = 0
      r.key = 'ring'
      return 'home'
  }
}
/** how far through what it's doing the key is (0 .. 1) */
export const catK = (r: CatRun) => (r.do === null ? 0 : Math.min(1, r.t / lasts(r)))
/** how long from a click to its door sliding (s) */
export const CAT_OPENS = CAT_S.come + CAT_S.in + CAT_S.turn
