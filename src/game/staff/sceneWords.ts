/**
 * (item 1960, the owner's 「打情罵俏->曖昧->發展出戀情」, 「三角關係」, 「爭執」) Which of data/heartTalk's words go with a scene upstairs (game/staff/heartScenes): by what it is, the hour, whether the owner's one
 * of them, and (for two at odds) what it's over; and which of them each line's for. Pure rules; said by app/domains/dormTalk as each one's moment in it comes.
 */
import { AMENDS_TALK, FLIRT_TALK, HUFF_TALK, MEDIATE_TALK, NEAR_TALK, ROW_TALK, SHOWDOWN_TALK, SWEET_TALK, VIE_TALK, type HeartLine, type HeartScript, type HeartWho, type RowKind } from '@/data/heartTalk'
import { THREE_SCENES, type SceneAct, type SweetId } from './heartScenes'

/** whose line it is, by their side in it (`seed` the pair's own number: which of two it falls to first, as heartPoses has it; who dries the other's hair, who comes up behind, always the second) */
export function sideOf(act: SceneAct, way: string | null | undefined, seed: number, who: HeartWho): 0 | 1 | 2 {
  if (who === 'X') return 2
  const a: 0 | 1 = THREE_SCENES.has(act) ? 0 : act === 'sweet' && (way === 'dryer' || way === 'hug') ? 1 : seed < 0.5 ? 0 : 1
  return who === 'A' ? a : a === 0 ? 1 : 0
}
export type SceneSay = { act: SceneAct; way: string | null; seed: number; over: RowKind | undefined
  /** before work, after it, neither (homeWords' partOf); which side the owner is on (null: he isn't in it) */
  part: 'day' | 'late' | null; owner: 0 | 1 | 2 | null }
/** all there is to say at it that fits */
export function scriptsFor(s: SceneSay): readonly HeartScript[] {
  const all: readonly HeartScript[] = s.act === 'flirt' ? FLIRT_TALK : s.act === 'near' ? NEAR_TALK : s.act === 'sweet' ? SWEET_TALK[(s.way as SweetId) ?? 'hands'] : s.act === 'row' ? ROW_TALK[s.over ?? 'dishes']
    : s.act === 'huff' ? HUFF_TALK : s.act === 'amends' ? AMENDS_TALK : s.act === 'vie' ? VIE_TALK : s.act === 'showdown' ? SHOWDOWN_TALK : [{ boss: 'X', lines: [...MEDIATE_TALK.open, ...MEDIATE_TALK.over[s.over ?? 'dishes']] }]
  const him = s.owner === null ? '-' : (['A', 'B', 'X'] as const).find((w) => sideOf(s.act, s.way, s.seed, w) === s.owner)!
  return all.filter((x) => (!x.on || x.on === s.part) && (x.boss ?? '-').includes(him))
}
/** how the owner's talking to them has gone, said out */
export const closingOf = (end: 1 | -1): readonly HeartLine[] => (end > 0 ? MEDIATE_TALK.well : MEDIATE_TALK.poor)
/** the one a line's said to: the other of two; of three, the two to the one in the middle, he to the first of them */
export const heardBy = (act: SceneAct, side: 0 | 1 | 2): 0 | 1 | 2 => (THREE_SCENES.has(act) ? (side === 2 ? 0 : 2) : side === 0 ? 1 : 0)
