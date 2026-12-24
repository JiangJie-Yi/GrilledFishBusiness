// The TV over the way in as it's switched: on or off, and the player's own switch, by the set itself (doorTv) or by its remote on the till (till/TvRemote).
import { SHOP } from '@/game/world/shopState'
import { keep } from '@/game/system/hotKeep'
import { TV_LIST } from '@/data/tvChannels'
import { nextChannel } from '@/game/staff/dormTv'
import { channelWords, showOn, tvClicked, tvSet, tvWish, type TvHold } from '@/game/world/doorTv'
import { TV_SCORE } from '@/game/world/tvWatch'
import { remoteSound, tvChannelSound, tvSwitchSound } from '@/shops/grill/sounds/restroomSound'

/** its sound off, as the player left it (their own way with it, kept through a new shop as the clock's mute is) */
const KEY = 'jgs-tv-muted-1'
const wasMuted = () => { try { return localStorage.getItem(KEY) === '1' } catch { return false } }
/** the set: on or off, and the player's switch holding against the shop's wish (game/staff/dormTv's hold); its sound off */
export const TV = keep(import.meta.hot, 'TV', { on: false, hold: { manual: null, wish: false } as TvHold, muted: wasMuted(), ch: 0, chAt: -9 })
// (one kept from before it had channels)
TV.ch ??= 0; TV.chAt ??= -9
/** what's on it now, by its channel and the clock */
export const tvOn = (minute: number) => showOn(TV.ch, minute)
/** (item 1886) the next channel, by the right button on the set, as the one upstairs has it; off, it comes on. Those watching notice (tvWatch's `switched`) */
export function nextTv() {
  if (!TV.on) { toggleTv(); return }
  TV.ch = nextChannel(TV.ch)
  TV.chAt = performance.now() / 1000
  TV_SCORE.what = 'switched'
  TV_SCORE.seq++
  tvChannelSound()
}
/** (item 1921, the owner's 「並增加靜音」) its sound off, or on again: the right button on the remote, while it's on (the set's turns its channel) */
export function muteTv() {
  if (!TV.on) return
  TV.muted = !TV.muted
  try { localStorage.setItem(KEY, TV.muted ? '1' : '0') } catch { /* (not remembered) */ }
  remoteSound()
}
/** what the two buttons do on the set now (its tip's) */
export const tvButtons = () => (!TV.on ? '左鍵打開' : '左鍵關掉、右鍵換台')
export const wishNow = () => tvWish(SHOP.open, SHOP.leaving)
/** the player's switch: the other way from how it is, held against the shop's wish as it stands */
export function toggleTv() {
  const wish = wishNow()
  const set = tvSet(tvClicked(TV.on, wish), wish)
  TV.hold = set.hold
  TV.on = set.on
  tvSwitchSound(TV.on)
}
/** which channel it's on, and what's on that (its tip's) */
export const onNow = () => `第 ${TV.ch + 1} 台：${TV_LIST[TV.ch].name.zh}`
export const nowOn = (minute: number) => channelWords(TV.ch, minute, 'zh').now
