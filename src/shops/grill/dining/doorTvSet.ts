// The TV over the way in as it's switched: on or off, and the player's own switch, by the set itself (doorTv) or by its remote on the till (till/TvRemote).
import { SHOP } from '@/game/world/shopState'
import { keep } from '@/game/system/hotKeep'
import { showName, tvClicked, tvSet, tvShowAt, tvWish, type TvHold } from '@/game/world/doorTv'
import { remoteSound, tvSwitchSound } from '@/shops/grill/sounds/restroomSound'

/** its sound off, as the player left it (their own way with it, kept through a new shop as the clock's mute is) */
const KEY = 'jgs-tv-muted-1'
const wasMuted = () => { try { return localStorage.getItem(KEY) === '1' } catch { return false } }
/** the set: on or off, and the player's switch holding against the shop's wish (game/staff/dormTv's hold); its sound off */
export const TV = keep(import.meta.hot, 'TV', { on: false, hold: { manual: null, wish: false } as TvHold, muted: wasMuted() })
/** (item 1921, the owner's 「並增加靜音」) its sound off, or on again: the right button on the remote or on the set, while it's on */
export function muteTv() {
  if (!TV.on) return
  TV.muted = !TV.muted
  try { localStorage.setItem(KEY, TV.muted ? '1' : '0') } catch { /* (not remembered) */ }
  remoteSound()
}
/** what the two buttons do now (the tips') */
export const tvButtons = () => (!TV.on ? '左鍵打開' : TV.muted ? '左鍵關掉、右鍵開聲音' : '左鍵關掉、右鍵靜音')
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
