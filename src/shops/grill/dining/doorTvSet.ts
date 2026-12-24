// The TV over the way in as it's switched: on or off, and the player's own switch, by the set itself (doorTv) or by its remote on the till (till/TvRemote).
import { SHOP } from '@/game/world/shopState'
import { showName, tvClicked, tvSet, tvShowAt, tvWish, type TvHold } from '@/game/world/doorTv'
import { tvSwitchSound } from '@/shops/grill/sounds/restroomSound'

/** the set: on or off, and the player's switch holding against the shop's wish (game/staff/dormTv's hold) */
export const TV = { on: false, hold: { manual: null, wish: false } as TvHold }
export const wishNow = () => tvWish(SHOP.open, SHOP.leaving)
/** the player's switch: the other way from how it is, held against the shop's wish as it stands */
export function toggleTv() {
  const wish = wishNow()
  const set = tvSet(tvClicked(TV.on, wish), wish)
  TV.hold = set.hold
  TV.on = set.on
  tvSwitchSound(TV.on)
}
/** what's on it, by the clock (the tip's) */
export const onNow = (minute: number) => showName(tvShowAt(minute), minute, 'zh')
