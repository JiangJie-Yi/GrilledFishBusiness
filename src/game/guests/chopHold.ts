// (item 1565, the owner's 「有時候會不曉得客人在幹嘛，像是在吸拇指，筷子也沒拿。」) A customer's chopsticks, as a customer at a Japanese
// counter has them: lying on their rest at the place till there's something to eat, picked up off it then (the hand out to them, closed on
// them, lifted and turned into the hand to eat with), and laid back on it when they've done, or before a sip of their drink or a mouthful of
// their soup (a drink taken up with the chopsticks still in that hand is the bad manners 持ち箸, and the hand at the mouth with nothing in it
// read as sucking a thumb), picked up again after. The pair was in the hand from the first frame their food was there and gone from the rest
// that frame; a sip had them gone from the hand the frame it began.
// Pure: scene/people/FolkFigure moves the hand through the beats, GuestBar3D lays the pair on the rest or not by them and holds back a sip,
// the soup and the tissue for their wiping their mouth till the pair's down.
//
// - `chopStep` a frame on: the beat after `dt` seconds of the game's, `want`ing them in hand or not.
// - `wantsChops` whether they want them in hand this frame (food before them and nothing else for that hand).
// - `chopsUp` the pair off the rest (the hand's), from the moment it's closed on it till it's laid down again.
// - `chopsOut` the hand about them at all (reaching for them, holding them, laying them down): what waits for the hand waits for it.
import { keep } from '@/game/system/hotKeep'

/** at rest on the rest; the hand out for them and taking them up; in hand; the hand taking them back and laying them down */
export type ChopBeat = 'rest' | 'take' | 'hold' | 'put'
/** where a customer is with their chopsticks: the beat, and how far through it (0..1; a take's or a put's) */
export type ChopHold = { beat: ChopBeat; k: number }
/** how long taking them up takes (s): out to them over the bar and onto them, closed on them, up and turned into the hand over the plate */
export const TAKE_S = 0.85
/** how long laying them down takes (s): back to the rest with them and down onto it, let go, the hand off them */
export const PUT_S = 0.75
/** how far through a take the hand's closed on them (the pair off the rest from here), and through a put they're laid on it (let go of) */
export const GRASP_K = 0.45
export const LAY_K = 0.6

export const newChopHold = (): ChopHold => ({ beat: 'rest', k: 0 })

/** a frame on (written into `h`, returned): wanted and on the rest, the hand goes out for them; not wanted in hand, they're laid down.
 * Changed part way: a reach not yet closed on them is let go (the pair never left the rest); one closed on them goes to laying them down
 * again; laying them down and wanted again before they're let go, they're lifted again from there (never put down to be picked up) */
export function chopStep(h: ChopHold, want: boolean, dt: number): ChopHold {
  const step = Math.max(0, dt)
  switch (h.beat) {
    case 'rest':
      if (want) { h.beat = 'take'; h.k = 0 }
      break
    case 'take':
      if (!want) {
        if (h.k < GRASP_K) { h.beat = 'rest'; h.k = 0 } else { h.beat = 'put'; h.k = 0 }
        break
      }
      h.k += step / TAKE_S
      if (h.k >= 1) { h.beat = 'hold'; h.k = 0 }
      break
    case 'hold':
      if (!want) { h.beat = 'put'; h.k = 0 }
      break
    case 'put':
      if (want) {
        // (still in the hand: up again from where it is; let go already: out for them again)
        h.beat = 'take'
        h.k = h.k < LAY_K ? GRASP_K : 0
        break
      }
      h.k += step / PUT_S
      if (h.k >= 1) { h.beat = 'rest'; h.k = 0 }
      break
  }
  return h
}
/** at once on the rest (up off their stool, their figure gone: no time to lay them down) */
export function chopsDown(h: ChopHold): ChopHold {
  h.beat = 'rest'
  h.k = 0
  return h
}

/** what a seated customer's right hand is about this frame, for whether the chopsticks are wanted in it */
export type ChopWant = {
  /** food before them to eat (a dish off the grill, their rice) */
  eating: boolean
  /** sat at their place (not walking, not up and away) */
  sat: boolean
  /** a sip of their drink or a mouthful of their soup due, held back till the chopsticks are down (GuestBar3D's DRINK_DUE) */
  drinkDue: boolean
  /** a sip or a mouthful of soup under way */
  sipping: boolean
  /** their hands together for their food (いただきます) */
  praying: boolean
  /** wiping their mouth to go */
  wiping: boolean
}
/**
 * (item 1947) A cheer as their food's put before them, a rage at how it was: their hands are at that first, but not for long: over to the chopsticks this soon into it, by the clock of
 * whoever's watching (which those go by, scene/people/moodPose) or by the shop's, whichever comes first; the rest of it's in their face and their head as they eat. Cross all
 * through their dinner, or glad of it in a shop run at five times the pace, they'd sat with their hands in their lap and the fish going down before them.
 */
export const ACT_FIRST_S = 0.9, ACT_FIRST_SHOP_S = 2
export const actFirst = (seen: number, shop: number) => seen < ACT_FIRST_S && shop < ACT_FIRST_SHOP_S

/** in hand while there's food to eat and the hand's for nothing else */
export const wantsChops = (w: ChopWant) => w.eating && w.sat && !w.drinkDue && !w.sipping && !w.praying && !w.wiping

/** the pair off the rest: from the hand closing on it in a take, through holding it, till it's laid on the rest in a put */
export const chopsUp = (h: ChopHold | undefined) => !!h && (h.beat === 'hold' || (h.beat === 'take' && h.k >= GRASP_K) || (h.beat === 'put' && h.k < LAY_K))
/** the hand about them (out for them, holding them, laying them down): not free for a drink, the soup or a tissue */
export const chopsOut = (h: ChopHold | undefined) => !!h && h.beat !== 'rest'
/** in hand and ready to eat with */
export const chopsReady = (h: ChopHold | undefined) => !!h && h.beat === 'hold'
/** being taken up off the rest or laid back on it just now: what's on the plate isn't bitten meanwhile (Roasting holds the bites, as while
 * they're off their stool). Never for long (a take's TAKE_S, a put's PUT_S), so the kitchen's timing stands */
export const chopsMoving = (h: ChopHold | undefined) => !!h && (h.beat === 'take' || h.beat === 'put')

/** each seated customer's chopsticks as their figure has them (scene/people/FolkFigure keeps its own there, let go of with it): read by the
 * bar for the pair on the rest or not, and for holding back a sip, the soup and the tissue till they're down. A dish's bites don't wait for
 * them but while they're being taken up or laid down (chopsMoving, a moment): the hand's beats go with the bites once they're in it */
export const CHOP_HOLDS = keep(import.meta.hot, 'CHOP_HOLDS', new Map<number, ChopHold>())
/** those whose sip or mouthful of soup is due and held back for their chopsticks to be put down first (GuestBar3D, each frame) */
export const DRINK_DUE = keep(import.meta.hot, 'DRINK_DUE', new Set<number>())
