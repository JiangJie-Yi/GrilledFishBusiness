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
/**
 * (item 1475, the owner's 「睡姿的頭跟枕頭、墊被要一起看」) its shape over him lying back short of flat, his head on his pillow (game/staff/
 * layFromHead's LIE_TILT): his chest's up toward its head's end and his chin up under its end, his face just past it. At its own shape his
 * chest came 2.8 cm up through it (4 as he breathed in) and his chin and face 25 to 36 cm up through its end. So it's a shape of its own
 * there (roasting/bossBed's BossFuton: morphs, its ink line bent with them), as far as it's opened out over him: its middle raised by up to
 * `up` (the model's own units, 14 cm in the room) from `from` of the way along it to its head's end, all of it from `full` on, across its
 * middle out to `flat` of its half width either side and none of it from `edge` out (its sides left down on the mattress); and its end's
 * middle drawn back toward its foot by `back` (14 cm: from just short of his moustache to under his chin, his face 4 cm past it), out to
 * `bflat` of its half width (his head's as wide) and none of it from `bedge`. Eased in between. Its length (quiltLength) as it was
 */
export const QUILT_RISE = { up: 0.07, from: 0.59, full: 0.86, flat: 0.3, edge: 0.9, back: 0.06, bflat: 0.65, bedge: 0.85 }
/**
 * (item 1475) what's under it as he sleeps, from staff/Boss each frame: his breath (`breath`, Boss's br: his body swelled by it, -0.02 to
 * 0.02) and how far he's lifted stirring (`stir`: 0 lying still, 1 at the top of it). As it lay still over him, his chin and his chest came
 * 2.9 and 3.4 cm nearer its top as he breathed in; lifted stirring, his chin came up through its end as that was drawn down over it, and
 * his chest under its end at the top of his stir
 */
export const QUILT_UNDER = { breath: 0, stir: 0 }
/** how much more of QUILT_RISE's `up` there is with his breath (each of Boss's br: 0.02 is 3.4 cm in the room over his chin) and lifted
 * stirring (all the way: 7 cm) */
export const QUILT_FOLLOW = { breath: 12, stir: 0.5 }
/** its middle's raised by this much of QUILT_RISE's `up` over him: 1 lying still, more breathing in or lifted stirring, less breathing out */
export const quiltRiseBy = (u: { breath: number; stir: number }) => 1 + QUILT_FOLLOW.breath * u.breath + QUILT_FOLLOW.stir * u.stir
