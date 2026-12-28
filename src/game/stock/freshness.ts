// How fresh what's in the pantry is (0..100): new stock comes in at 100, a lot of its own (game/lots: never mixed in with what's there); it goes off
// as time passes, slowly frozen (the colder the freezer's kept, the slower: its lid left up, it warms and the frozen food goes off fast),
// faster chilled, fastest left out; the staler, the less good it tastes, and below INEDIBLE it isn't fit to eat: it tastes of it, and may
// well give whoever eats it an upset stomach (the owner's).
import { storageOf, type Storage } from '@/data/storage'

/**
 * Freshness lost a minute of its ageing, by where it's kept (the frozen at -20); a game minute ages it AGE_PER_GAME_MIN of one (app/domains/
 * stock). (Item 1469, the owner's 「目前每天支出費用很高昂，查驗一下」: they were 0.15, 0.6 and 1.2, down to INEDIBLE in two days frozen, 11.7
 * hours chilled and 5.8 at room temperature: what was bought from 15:00 went off in the night, the summer vegetables by 21:00 and the meat
 * and the chilled vegetables by 03:00, and was thrown out and bought again, NT$3,300 a night, a seventh of the takings. Now as a shop's: the
 * chilled two days (raw chicken and fish, a day or two), at room temperature a day and more (the tomatoes and aubergines in their crate),
 * frozen two weeks; what's left at closing is used at the next opening, the order of the three as it was (keepsFor))
 */
export const STALE_PER_MIN: Record<Storage, number> = { frozen: 0.02, chilled: 0.15, ambient: 0.25 }
/** (item 2024) what keeps longer than the rest where it's kept (times): the lobster comes in alive, and keeps a day more than the fish by it */
export const KEEPS_LONGER: Readonly<Record<string, number>> = { IseEbi: 1.5 }
/** a food's own pace, a minute's ageing (the frozen in a freezer at `temp`) */
const paceOf = (id: string, temp: number) => {
  const where = storageOf(id)
  return (STALE_PER_MIN[where] * (where === 'frozen' ? frozenRate(temp) : 1)) / (KEEPS_LONGER[id] ?? 1)
}
/** how much of a minute's ageing a game minute is (the stock's aged every five seconds of play, a game minute a second) */
export const AGE_PER_GAME_MIN = 1 / 6
/** below this it isn't fit to eat (不可食用) */
export const INEDIBLE = 30

/** how much faster frozen food goes off at a freezer's temperature than at -20: half as fast with every 5 degrees colder, twice with every 5
 * warmer (the lid left up, the cavity warms toward the room) */
export const frozenRate = (temp: number) => Math.pow(2, (temp + 20) / 5)

/** freshness after `mins` game-minutes kept where this food is kept (the frozen in a freezer at `temp`); down to nothing, spoiled */
export const ageFresh = (id: string, fresh: number, mins: number, temp = -20) => Math.max(0, fresh - paceOf(id, temp) * mins)

/** (item 2032) how fresh what's so many days fresher than the vans' comes in: over 100, down to it as they'd be the day after */
export const fresherBy = (id: string, days: number) => 100 + STALE_PER_MIN[storageOf(id)] * AGE_PER_GAME_MIN * 1440 * days
/** how long food fresh in (100) keeps fit to eat where it's kept (the frozen in a freezer at `temp`), in the game's hours */
export const keepsFor = (id: string, temp = -20) => (100 - INEDIBLE) / (paceOf(id, temp) * AGE_PER_GAME_MIN) / 60

/** (item 2024) how fresh a dish is that's made of these goods (`of`, their ids): as fresh as the stalest of them (`now`: how fresh each is; one not told of, fresh) */
export const stalestOf = (of: readonly string[], now: (id: string) => number | undefined) => of.reduce((n, id) => Math.min(n, now(id) ?? 100), 100)

/** how much of its taste a dish keeps at this freshness: all of it fresh, three quarters just fit to eat, falling away to a fifth spoiled through */
export const freshFactor = (fresh: number) => {
  const f = Math.max(0, Math.min(100, fresh))
  return f >= INEDIBLE ? 0.75 + (0.25 * (f - INEDIBLE)) / (100 - INEDIBLE) : 0.2 + (0.55 * f) / INEDIBLE
}

/** the chance that a dish made with food this fresh upsets its eater's stomach: none while it's fit to eat; a quarter just past it, most of the
 * time spoiled through */
export const sickChance = (fresh: number) => (fresh >= INEDIBLE ? 0 : 0.25 + (0.6 * (INEDIBLE - Math.max(0, fresh))) / INEDIBLE)

/** a word for it */
export const freshGrade = (fresh: number): 'fresh' | 'good' | 'tired' | 'spoiled' =>
  fresh >= 80 ? 'fresh' : fresh >= 50 ? 'good' : fresh >= INEDIBLE ? 'tired' : 'spoiled'
