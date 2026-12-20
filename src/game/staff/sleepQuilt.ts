/**
 * (item 1398, the owner's 「睡覺棉被可蓋住下巴」) the owner's quilt as he sleeps under it (roasting/bossBed's BossFuton, drawn up by
 * staff/Boss). Drawn all the way up it comes over his chin to just short of his moustache: CHIN_REACH more of its own length (blender/futon.py's
 * 0.74 stopped at his neck, the mattress seen between it and his chin from over him; item 1352: at 0.95 its head's end stood up through his
 * face), its foot where it was. Shaken in his sleep he stirs (Boss's stirUp: his head and shoulders up a little about his feet, and down): his
 * chin would come up through it, so it slips down off his chin as he lifts, back to his neck at the top of it, and up over it again as he settles.
 */
/** how much longer than its own length the quilt is, drawn all the way up over him (0.155, the tip of his moustache went into its end as he's
 * shaken, wobbling: Boss's sin(T * 42) * 0.08 about his feet). Item 1675, the owner's 「跟初版一樣露出鬍子」: its end down on him again
 * (QUILT_OVER), over his chin and his mouth and 2 cm short of his moustache (at 0.145 it came over his moustache's lowest by 3 cm; measured
 * lying under it, tests/e2e/_head1675.mjs's OVERS) */
export const CHIN_REACH = 0.116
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
 * middle out to `flat` of its half width either side and none of it from `edge` out (its sides left down on the mattress). Eased in between.
 * Its length (quiltLength) as it was. (Its end's middle was drawn back 14 cm too, under his chin, his face 4 cm past it: item 1557 has it
 * over his chin and mouth instead, QUILT_OVER)
 */
export const QUILT_RISE = { up: 0.07, from: 0.59, full: 0.86, flat: 0.3, edge: 0.9 }
/**
 * (item 1557, the owner's 「棉被要蓋住嘴巴」: item 1398's 「睡覺棉被可蓋住下巴」 called back; item 1475 had drawn its end back under his chin, and
 * his mouth was out) its end over his chin and his mouth as he sleeps under it, his nose and his eyes out: a shape of its own (roasting/
 * bossBed's BossFuton: its second morph), its end's middle raised over his face by `lift` (along it from its foot, 0..1 of its own length:
 * how far up there, the model's own units; straight between, measured from him lying under it, tests/e2e/_up1557.mjs's DESIGN) and out
 * toward his head by `reach` (its end only, from `reachFrom` of the way along); across, all of it out to `flat` of its half width (his face's
 * as wide), none of it from `edge` (its sides down by his cheeks). There as it comes up over his chin (from `from` of the way drawn up,
 * BOSS_BED.futon.cover: as he stirs it slips back off his chin with it, stirCover) and following his breath under it (`breath` more of it
 * for each of Boss's br, his chin up and down with it)
 */
// (item 1675, the owner's 「眼鏡放旁邊，然後跟初版一樣露出鬍子」: raised over his face (0.12 at its end) it came over his moustache, and its
// end's middle went into his head under his chin (6 of its points, 22 cm in), its collar cut across his face at his mouth; any of it raised
// at all went into his head (at 0.3 of it, 5 cm in). So its end's down on him: over his chin and his mouth all the same, short of his
// moustache, as CHIN_REACH has its length. Left a shape for the dorm's (rooms/DormRoom's ALONE_OVER, its own lift))
export const QUILT_OVER = { lift: [[0.62, 0], [1, 0]] as [number, number][], reach: 0, reachFrom: 0.85, flat: 0.6, edge: 0.9,
  from: 0.85, breath: 0 }
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** how far its end's middle is raised `along` its length (0 its foot .. 1 its end): straight between the strips measured */
export function overLift(along: number, q = QUILT_OVER) {
  const l = q.lift
  if (along <= l[0][0]) return l[0][1]
  for (let i = 1; i < l.length; i++) {
    if (along > l[i][0]) continue
    const [a0, y0] = l[i - 1], [a1, y1] = l[i]
    return y0 + ((y1 - y0) * (along - a0)) / (a1 - a0)
  }
  return l[l.length - 1][1]
}
/** how much of its rise there is `across` it (0 its middle .. 1 its edge): all over his face, none down its sides */
export const overAcross = (across: number, q = QUILT_OVER) => 1 - smooth(q.flat, q.edge, across)
/** how far its end comes out toward his head `along` it */
export const overReach = (along: number, q = QUILT_OVER) => q.reach * smooth(q.reachFrom, 1, along)
/** how much of that shape there is: drawn up `cover` of the way (BOSS_BED.futon.cover eased: 1 over his chin) as he breathes (Boss's br) */
export const overBy = (cover: number, breath: number, q = QUILT_OVER) => smooth(q.from, 1, cover) * (1 + q.breath * breath)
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
