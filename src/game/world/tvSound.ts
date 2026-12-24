// What the TV over the way in sounds like (the owner's, 12-24: 「一樓的電視要有聲音，然後有TV遙控器在收銀台上。」): how loud, what's under each of its
// programmes, and the murmur of whoever's talking on it. Pure (BDD `tv-sound`); shops/grill/sounds/tvSound makes it, no recordings.
import { unit2 } from '@/game/staff/commute'
import type { TvShow } from './doorTv'

/** as loud as it gets, right by it: under the shop's music all over the shop (measured, RMS: the music 0.048 as it's first set; the TV at 0.3 of it 0.019 to 0.029
 * from the till, 0.005 to 0.008 from the whole shop's view; the wall fan 0.004 to 0.008 from the till, not heard from the whole shop's) */
export const TV_LOUDEST = 0.32
/** how far it carries (the room's units): on past the other sounds' reach (scene/interact/sfx's 34), which the whole shop's view goes out of with the shop open and
 * the menu unfolded beside it: there it wasn't heard at all */
export const TV_REACH = 60
/** how loud it's heard: nothing off, nor out of earshot; `near` 0..1 (scene/interact/sfx's heard) */
export const tvLoud = (on: boolean, near: number) => (on && near > 0 ? TV_LOUDEST * Math.min(1, near) ** 2 : 0)

/** a programme's parts: the ballpark's crowd, whoever's talking, a tune under them (0..1 each) */
export type TvMix = { readonly crowd: number; readonly voice: number; readonly tune: number }
const MIX: Record<TvShow, TvMix> = {
  pregame: { crowd: 0.45, voice: 0.9, tune: 0 },
  baseball: { crowd: 1, voice: 0.8, tune: 0 },
  sports: { crowd: 0.15, voice: 1, tune: 0 },
  news: { crowd: 0, voice: 1, tune: 0 },
  weather: { crowd: 0, voice: 0.8, tune: 0.6 },
}
export const tvMix = (show: TvShow): TvMix => MIX[show]

/** one syllable of the talk, no word of any language: its pitch (Hz), its mouth's two resonances (Hz), how long it sounds and how long till the next (s) */
export type Syllable = { pitch: number; f1: number; f2: number; len: number; wait: number }
const VOWELS = [[730, 1190], [390, 2090], [320, 1250], [500, 1840], [480, 900]] as const
/** (a phrase: this many syllables at the most, its pitch falling to its end) */
const PHRASE = 14
export function tvSyllable(k: number, out: Syllable = { pitch: 0, f1: 0, f2: 0, len: 0, wait: 0 }): Syllable {
  const phrase = Math.floor(k / PHRASE), i = k % PHRASE
  const [f1, f2] = VOWELS[Math.floor(unit2(k, 11) * VOWELS.length) % VOWELS.length]
  // (two of them, turn about every few phrases: the one lower)
  const base = Math.floor(phrase / 3) % 2 ? 185 : 130
  out.pitch = base * (1.12 - 0.02 * i + (unit2(k, 12) - 0.5) * 0.16)
  out.f1 = f1
  out.f2 = f2
  out.len = 0.09 + unit2(k, 13) * 0.07
  // (a breath at a phrase's end, a shorter one now and then within it)
  out.wait = out.len + 0.03 + (i === PHRASE - 1 ? 0.45 + unit2(phrase, 14) * 0.5 : unit2(k, 15) < 0.08 ? 0.16 : 0)
  return out
}

/** the weather's tune (our own: up and down a pentatonic scale), its notes in Hz (0 a rest), one every TV_BEAT s */
export const TV_TUNE = [523, 659, 784, 0, 880, 784, 659, 0, 587, 659, 784, 659, 587, 0, 523, 0] as const
export const TV_BEAT = 0.3
export const tvTuneNote = (k: number) => TV_TUNE[((k % TV_TUNE.length) + TV_TUNE.length) % TV_TUNE.length]
