// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) The things of the room upstairs as they are just now (game/staff/dormThings has the rules): the lamp, the window, the kettle, whose puddings
// are left, how full the bath is. Kept at the save points with the rest of the game (ROOM_KEY, game/system/savePoint); gone on with while the room's looked at (rooms/dorm/homeNow, a frame at a
// time), made up for as it's next gone up to. A module of its own that imports little: read by the room, those in it and the start-over button.
import { keep } from '@/game/system/hotKeep'
import { keepsInSave } from '@/game/system/savePoint'
import { AROUND, newThings, readThings, thingsText, type Around, type Deed, type Rang, type Things } from '@/game/staff/dormThings'
import { keptText } from '@/ui/kit/saveStore'

export const ROOM_KEY = 'jgs-room-1'
/** a lie-down in the day (the clock's minutes) */
export const NAP = 40
export const ROOM = keep(import.meta.hot, 'ROOM_2031', {
  t: newThings() as Things, a: { ...AROUND } as Around, read: false,
  /** those having a lie-down in the day as the player's asked them to: till when (the clock's minutes in all; up again from then on) */
  naps: new Map<string, number>(),
  /** the light's to be turned down for the night: how long that's been waited for (s) */
  bedFor: 0,
  /** when the lamp's cord was last pulled (performance.now()), when the clock was last asked the time, the owner's ledger last looked into */
  tugged: -1e9, chimed: -1e9, booksAt: -1e9,
  /** something done to one of them by somebody there (whose hand), or to be heard from one of them: told to the room on the screen (rooms/dorm/RoomThings) */
  heard: null as ((what: Deed | Rang, who: string) => void) | null,
})
if (!ROOM.read && typeof localStorage !== 'undefined') {
  ROOM.read = true
  try { ROOM.t = readThings(keptText(ROOM_KEY)) } catch { /* (storage blocked: as a new room has them) */ }
}
keepsInSave(ROOM_KEY, () => thingsText(ROOM.t))
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __room: ROOM })
