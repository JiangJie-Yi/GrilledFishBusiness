/**
 * (item 1645, the owner's 「這邊有bug，事件就是當營運資金已經見底了，員工都會瞎等? 老闆還是再說一樣的話。這邊要怎安排?」) A night the auto-run
 * can't open (the menu's food not in and not to be had, or no cook to make one): the owner calls it off and sends those come in for it home
 * (data/commuteLines' NIGHT_OFF_CALL), not kept waiting from 15:40 till closing time at 04:30, as they were, night after night. Called no
 * sooner than half an hour past the opening (NIGHT_OFF_FROM), and only once the auto-run's looked NIGHT_OFF_TRIES times running and found
 * no way to open (buying in, a menu made, the standards put up take it a few of its steps, turned on late or not; counted in its steps, not
 * the clock's minutes, so the same at x2). With the suppliers' credit run out as well (game/money/economy's stockBudget: what it needs to
 * open costs more than is left of it, creditGone), no next night would be different: the shop closes (app/domains/autoPilot's bust). Pure
 * rules: the auto-run calls it (app/domains/autoPilot), the shop sends them home (app/domains/shopSim, game/world/shopState's NIGHT_OFF)
 */
import { OPEN_AT, inHours } from '@/game/world/hours'
import { nightMinute } from '@/game/staff/shifts'

/** the clock's minute from which a night can be called off: half an hour past the opening */
export const NIGHT_OFF_FROM = OPEN_AT + 30
/** how many of the auto-run's steps running (one each 2.5 s) it must have found no way to open, in the hours, before it's called off */
export const NIGHT_OFF_TRIES = 8

/** Whether to call the night off now: `minute` the clock's (0..1439), `ready` whether it could open (the menu made up, every dish's food in),
 * `tries` how many of the auto-run's steps running have found it couldn't, in the hours */
export function callsNightOff(s: { minute: number; ready: boolean; tries: number }) {
  if (s.ready || !inHours(s.minute)) return false
  return nightMinute(s.minute) >= NIGHT_OFF_FROM && s.tries >= NIGHT_OFF_TRIES
}

/** whether it's the money that's short: what it needs to open (its opening order, bought with no limit) costs more than the suppliers will
 * still let it have (`budget`, stockBudget's); nothing to buy (no cook to make a menu, say) isn't */
export const creditGone = (need: number, budget: number) => need > 0 && need > budget
