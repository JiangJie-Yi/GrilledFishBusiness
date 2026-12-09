/**
 * (item 1398, the owner's 「睡覺棉被可蓋住下巴」) the owner's quilt as he sleeps under it (roasting/bossBed's BossFuton, drawn up by
 * staff/Boss). Drawn all the way up it comes over his chin to just short of his moustache: CHIN_REACH more of its own length (blender/futon.py's
 * 0.74 stopped at his neck, the mattress seen between it and his chin from over him; item 1352: at 0.95 its head's end stood up through his
 * face), its foot where it was. Shaken in his sleep he stirs (Boss's stirUp: his head and shoulders up a little about his feet, and down): his
 * chin would come up through it, so it slips down off his chin as he lifts, back to his neck at the top of it, and up over it again as he settles.
 */
/** how much longer than its own length the quilt is, drawn all the way up over him (0.155, the tip of his moustache went into its end as he's
 * shaken, wobbling: Boss's sin(T * 42) * 0.08 about his feet) */
export const CHIN_REACH = 0.145
/** how far it's drawn up (BOSS_BED.futon.cover, 1 all the way) at the top of his stir: its head's end back at his neck */
export const STIR_COVER = 0.72
/** the quilt's length as it lies, of its own (its z scale): drawn up `cv` of the way (0 folded back to a third of it at his feet, 1 over his chin) */
export const quiltLength = (cv: number) => (1 / 3 + (2 / 3) * cv) * (1 + CHIN_REACH * cv)
/** how far it's drawn up (BOSS_BED.futon.cover) as he lies stirring: lifted `lift` of the way to the top of it (0 lying flat .. 1) */
export const stirCover = (lift: number) => 1 - (1 - STIR_COVER) * Math.min(1, Math.max(0, lift))
