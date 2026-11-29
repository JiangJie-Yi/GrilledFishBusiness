/**
 * The shop's music (item 1058, the owner's 「播放音樂時，客人會比較開心、員工比較有幹勁(buff)。」): while the speaker on the wall plays (the
 * player's to switch on and off), those waiting for their food put up with the wait longer (their patience, as the shrine's flowers lengthen
 * it), and the staff get about their work a little quicker (their pace, with their bond and the room's air). Gentler than the flowers (a
 * vase of 榊 is +25%): a tune is free and always to hand, the flowers cost a choice. As multipliers (1: nothing).
 */
export const MUSIC_PATIENCE = 1.15
export const MUSIC_PACE = 1.08

export function musicBuffs(on: boolean) {
  return on ? { patience: MUSIC_PATIENCE, pace: MUSIC_PACE } : { patience: 1, pace: 1 }
}

/** the speaker's tag's second line: what the music does, as it plays or would (in percent, as the tags of the room say their buffs) */
export function musicSays(on: boolean) {
  const pct = (k: number) => Math.round((k - 1) * 100)
  return `${on ? '音樂中' : '放音樂'}：客人耐心 +${pct(MUSIC_PATIENCE)}%・員工 +${pct(MUSIC_PACE)}%`
}
