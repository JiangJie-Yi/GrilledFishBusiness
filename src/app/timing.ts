import { getClock } from '@/ui/kit/clockStore'

/** closing up, by the game's minutes past closing time: those still in hurried out (a quarter of an hour; item 787: half an hour, and the staff went home after
 * six, an hour and a half's overtime and night pay a night); who stays how long after it, game/guests/lastOrders' staysOn */
export const CLOSE_HURRY = 15
export const gameMinutes = () => getClock().day * 1440 + getClock().minute
/** the charcoal burns down from full to out in 90 minutes (the fire level is stepped every 200ms) */
export const FIRE_BURN_PER_TICK = 1 / (90 * 60 * 5)
