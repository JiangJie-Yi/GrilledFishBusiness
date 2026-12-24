// What the TV over the way in sounds like (the owner's, 12-24: 「一樓的電視要有聲音，然後有TV遙控器在收銀台上。」): how loud, what's under each of its programmes, what's
// heard of each pitch, and the murmur of whoever's talking on it. Pure (BDD `tv-sound`); shops/grill/sounds/tvSound makes it, no recordings.
// Item 1921, their 「電視聲音撥的聲音聽起來感覺很不舒服，請改善一下並增加靜音」: whoever talked was a saw's buzz through two sharp bands (rough at its pitch, nasal, seven
// syllables a second, never still), over a hiss that never let up. Now as a set's heard from across a room: the talk only its lowest notes, unhurried, with rests; the
// ballpark in its place, quiet between and up with what's hit on the screen; a tune only while the shop's own music isn't playing
import { unit2 } from '@/game/staff/commute'
import type { Pitch, TvShow } from './doorTv'
import type { Talker } from './murmur'

/** as loud as it gets, right by it: under the shop's music all over the shop */
export const TV_LOUDEST = 0.32
/** how far it carries (the room's units): on past the other sounds' reach (scene/interact/sfx's 34), which the whole shop's view goes out of with the shop open and
 * the menu unfolded beside it: there it wasn't heard at all */
export const TV_REACH = 60
/** how loud it's heard: nothing off, muted, nor out of earshot; `near` 0..1 (scene/interact/sfx's heard) */
export const tvLoud = (on: boolean, near: number, muted = false) => (on && !muted && near > 0 ? TV_LOUDEST * Math.min(1, near) ** 2 : 0)

/** a programme's parts: the ballpark's crowd, whoever's talking, a tune under them (0..1 each) */
export type TvMix = { readonly crowd: number; readonly talk: number; readonly tune: number }
const MIX: Record<TvShow, TvMix> = {
  pregame: { crowd: 0.5, talk: 0.5, tune: 0 },
  baseball: { crowd: 1, talk: 0.45, tune: 0 },
  sports: { crowd: 0.2, talk: 0.8, tune: 0 },
  news: { crowd: 0, talk: 0.8, tune: 0 },
  weather: { crowd: 0, talk: 0.6, tune: 0.6 },
  cooking: { crowd: 0, talk: 0.7, tune: 0.45 },
  ocean: { crowd: 0, talk: 0.6, tune: 0 },
  // (locked in the shop: a card, nothing said)
  coded: { crowd: 0, talk: 0, tune: 0 },
}
const NO_TUNE = Object.fromEntries(Object.entries(MIX).map(([k, m]) => [k, { ...m, tune: 0 }])) as Record<TvShow, TvMix>
/** (`music`: the shop's own is playing: no tune of the set's against it) */
export const tvMix = (show: TvShow, music = false): TvMix => (music ? NO_TUNE : MIX)[show]

/** what's heard of a pitch as it comes to the plate: the bat, the mitt (0..1), and how far up the crowd goes with it */
export type PitchSound = { readonly bat: number; readonly mitt: number; readonly up: number }
const PITCH: Record<Pitch, PitchSound> = {
  ball: { bat: 0, mitt: 0.4, up: 0 },
  strike: { bat: 0, mitt: 0.8, up: 0.1 },
  swing: { bat: 0, mitt: 0.8, up: 0.2 },
  foul: { bat: 0.55, mitt: 0, up: 0.25 },
  play: { bat: 1, mitt: 0, up: 1 },
}
export const pitchSound = (p: Pitch): PitchSound => PITCH[p]
/** the crowd between pitches, of as loud as it gets: a murmur to talk over */
export const CROWD_REST = 0.3
/** the side at bat cheered on, 三三七拍子 (three claps, three claps, seven), a beat each sixteenth of a pitch: half the batters or so, or there'd be no end to it */
export const CHEER = 'xxx-xxx-xxxxxxx-'
export const cheers = (n: number) => unit2(Math.floor(n / 4), 47) < 0.5

/** who's talking (world/murmur): the ballpark's and the sports' a man's voice, low; the news's and the weather's a woman's */
export type Voice = 'man' | 'woman'
export const TALKERS: Record<Voice, Talker> = {
  man: { hz: 116, syllable: 0.2, phrase: [6, 13], rest: [0.35, 0.85], seed: 7 },
  woman: { hz: 192, syllable: 0.195, phrase: [6, 12], rest: [0.35, 0.8], seed: 11 },
}
export const talker = (show: TvShow): Voice => (show === 'news' || show === 'weather' || show === 'cooking' ? 'woman' : 'man')
/** the ballpark's people: the same two talking all at once, each so much faster or slower, from so far in (s) */
export const WALLA: readonly (readonly [Voice, number, number])[] = [['man', 0.84, 3.1], ['woman', 0.9, 11.4], ['man', 1.09, 17.2], ['woman', 1.13, 5.7], ['man', 1.21, 22.9], ['woman', 0.79, 19.3]]

/** the weather's tune (our own: up and down a pentatonic scale), its notes in Hz (0 a rest), one every TV_BEAT s */
export const TV_TUNE = [262, 330, 392, 0, 440, 392, 330, 0, 294, 330, 392, 330, 294, 0, 262, 0] as const
export const TV_BEAT = 0.42
export const tvTuneNote = (k: number) => TV_TUNE[((k % TV_TUNE.length) + TV_TUNE.length) % TV_TUNE.length]
