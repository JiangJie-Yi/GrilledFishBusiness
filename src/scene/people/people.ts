// How the people in the 3D rooms carry themselves, as plain data (no React, no three): the moods their faces show,
// and how each kind of them walks. scene/FolkFigure draws them by these.
import type { Face } from '@/game/guests/guestFace'

/** how a customer's taking it, on their face: pleased (eyes squeezed shut, a big grin); cross (a frown), in a rage (walking out); let down (their eyes
 * brimming), in tears */
export type Mood = 'joy' | 'cross' | 'mad' | 'glum' | 'sad'
/** (item 1901) each face over their head on their own: the same one, or none of it on theirs. Beside themselves with the wait, sat there yet: cross, the
 * steam off them and what they let out by how long it's been (FolkFigure's fume); the rage itself is as they walk out */
const MOOD_OF: Readonly<Record<Face, Mood | null>> = { love: 'joy', smile: 'joy', flat: null, cross: 'cross', rage: 'cross', sad: 'glum', cry: 'sad' }
/** a customer's mood from how they rated it (or that they walked out): none while they've not said. Item 1560: as the face over their head
 * says (game/guests/guestFace: the food, the waits, what's put them out), not the food alone; a bit put out, as they are */
export const moodOf = (g: { rating: number | null; state: string; face?: Face | null }): Mood | null =>
  g.state === 'angry' ? 'mad'
    : g.face !== undefined ? (g.face && MOOD_OF[g.face])
      : g.rating === null ? null : g.rating >= 65 ? 'joy' : g.rating < 25 ? 'sad' : g.rating < 45 ? 'glum' : null

/**
 * How each kind walks: the women their own way, quick light steps; the middle-aged uncle a heavier tread; the old folk a slow
 * stooped shuffle; the rest a man's easy stride. And how fast, for the same.
 */
export const walkOf = (kind: string) => kind === 'grandma' || kind === 'grandpa' || kind === 'ama' ? 'WalkO' : kind === 'uncle' || kind === 'wrestler' ? 'WalkU'
  : ['officeLady', 'schoolgirl', 'yukataLady', 'maidCoser', 'gyaru', 'housewife', 'nurse', 'shrineMaiden', 'cabinCrew', 'florist', 'staffF'].includes(kind) ? 'WalkF' : 'Walk'
export const walkSpeedOf = (kind: string) => ({ WalkO: 0.55, WalkU: 0.82, WalkF: 0.92, Walk: kind === 'kid' || kind === 'kidGirl' ? 1.35 : 1 })[walkOf(kind)]
