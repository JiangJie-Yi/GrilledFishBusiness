// The shop's edit mode: press G while the shop is shut and its furnishings can be moved about by hand (see Movable). Each moved piece's
// offset is kept in the browser. While the shop is open it can't be switched on (and is switched off if the shop opens), since customers and
// staff are walking about. Here: the state, the key, the panel at the screen's corner, and the list of what can be moved.

import { isMac } from '@/game/system/navInput'
import { useSyncExternalStore } from 'react'
import { clearAllRenderPrefs, clearRenderPref, onRenderPrefs, renderPrefOf, setRenderPref } from '@/shops/grill/editor/renderPrefs'
import { AREA_OF, inOrder, moves } from '@/shops/grill/editor/areas'
import { RENDER_DEFAULT, type RenderPref } from '@/game/system/renderPrefs'
import { EDIT_TEXT, NAMED_PIECES, pieceName } from '@/data/editText'
import type { Lang } from '@/data/i18n'
import { VIEW_SPOTS } from '@/data/views'
import { applyGroup, AREA_REACH, areasOf, chainOf, isStill, leavesOf, letGo, parentOf, ROOM_TURN, undoGroup, viewOf, within, type ViewCam } from '@/game/system/editGroups'
import { dragStep, grown, indoors, outside, pushIn, type Hold, type Rect as FenceRect } from '@/game/system/editFence'
import { glowOnly, HOVER } from '@/scene/interact/hoverGlow'
import { setTip } from '@/scene/interact/hoverTip'
import { GRILL_SEATS } from './bar'
import { replaces } from '@/scene/kit/hot'
import { keep } from '@/game/system/hotKeep'
import { glyphSvg, type GlyphId } from '@/ui/art/glyphs'
import { EDITOR_URL, GAME_URL, TOOL_PAGE } from '@/scene/interact/toolPage'
/** a drawn icon (ui/glyphs) put in front of a button's or label's words, never an emoji or a symbol (the owner's) */
const withGlyph = (el: HTMLElement, id: GlyphId, text = '', size = 12) => { el.innerHTML = glyphSvg(id, size); if (text) el.append(' ' + text) }

export type V3 = [number, number, number]
/** the panel's language (the game's: App sets it) */
let lang: Lang = 'zh'
const T = () => EDIT_TEXT[lang]
/** the edit panel's words, in its language (the paths' map names its people and places with them) */
export const editWords = () => T()
/** a piece's name, by its id, in the edit panel's language ('' for one not known) (item 629: what a way on the paths' map goes through) */
export const pieceLabel = (id: string) => { const e = registry.get(id); return e ? pieceName(e.label, lang) : NAMED_PIECES[id] ? pieceName(NAMED_PIECES[id], lang) : '' }
export function setEditLang(l: Lang) {
  if (lang === l) return
  lang = l
  built = ''
  panel()
}
// (the keys count up whenever more places are settled into the defaults below: what was kept under the old ones isn't carried over, or it would count twice)
const KEY = 'jgs-edit-offsets-14'
const KEY_R = 'jgs-edit-rotations-11'
const KEY_S = 'jgs-edit-scales-11'
const KEY_G = 'jgs-edit-groups-2'
const KEY_P = 'jgs-edit-pivots-2'
/** the paths' map shown (item 168) */
const KEY_PATHS = 'jgs-edit-paths-1'
/** the floor's grid shown (item 1555) */
const KEY_GRID = 'jgs-edit-grid-1'
/** the keep-clear patches (item 168) */
const KEY_ZONES = 'jgs-edit-zones-1'
const KEY_VIAS = 'jgs-edit-vias-1'
/** a kept record read back only if it's a plain object (null, a number, a string or a list kept under the key, the page went blank) */
const asRecord = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {})
const load = (key: string): Record<string, V3> => {
  try { return asRecord(JSON.parse(localStorage.getItem(key) ?? '{}')) as Record<string, V3> } catch { return {} }
}
/** offsets: where a piece is moved to (from its base); rotations: degrees turned about X, Y, Z; scales: how much larger or smaller on X, Y, Z (1 = as it is) */
export type Tool = 'select' | 'move' | 'rotate' | 'scale'
/**
 * A group of pieces the owner has put together by hand: moved, turned about the vertical and sized as one. `pivot` is where it turns and grows
 * from (the middle of its members, in the world, as it was when made); `t` is how far it's moved (in the room's frame), `yaw` how far it's turned about the vertical (and `r`, when set, its turn about all three of the room's axes)
 * (degrees) and `s` how much larger (one number for all three axes). Each member still keeps its own place inside it.
 */
export type Group = { name: string; members: string[]; pivot: V3; t: V3; yaw: number; s: number; r?: V3 }
/** (items 698, 699) the shrine's wall's X, the way its group's and its area's panels' X goes in the room (their frame turned 0.6295 rad: the
 * same wall as the cats' stand, CATS_SHIFT_3 the other way along it); the shrine's area and the signed board each 0.175 along it (the owner's,
 * 2026-11-25) */
const WALL_X: V3 = [Math.cos(0.6295299619991263), 0, -Math.sin(0.6295299619991263)]
const SHRINE_SHIFT: V3 = [0.175 * WALL_X[0], 0, 0.175 * WALL_X[2]]
// (item 1249, the owner's 「調換一下位置」: the signed board and the cork board swapped along their wall, the signed board where the cork
// board began and the cork board after it, the two's outer ends and the 2 cm between them where they were: the signed board -1.038 along it,
// 0.175 it was). Item 1277, the owner's 「然後 Reset」 over his panel's 簽名板 (object axes: X along its wall, Y up): X -0.274, Y 0.220, Z 0,
// made its place (-1.038 along it, 0 up, it was)
const SIGN_SHIFT: V3 = [-0.274 * WALL_X[0], 0.22, -0.274 * WALL_X[2]]
/** (item 1188, the owner's 「小神龕位置改X-8.8, Reset。」) the shrine's group's place as item 698 left it (its panel X -0.625), and its panel X
 * now, along its wall (WALL_X: its panel's X axis) deeper into the room, between the staff's door and the round window: as near -8.8 as it
 * goes with the staff's door's panel slid open beside it (at -8.8 the open panel ran through its left bracket and the foot of its shelf, 31
 * cm along and 16 cm up (tests/e2e/_door1188.mjs); from about -8.18 it's clear); Y and Z as they were. The beauty scroll it would have hung
 * over went to the wall over the waiting bench (BASES) */
const SHRINE_698: V3 = [-0.6466 + SHRINE_SHIFT[0], 0.6, 0.4712 + SHRINE_SHIFT[2]]
// (item 1200, the owner's 「照參數移動候 Reset」 over his panel's 小神龕區 at X -1.150, Y -0.325, Z 0: the area (the shrine's group and the
// photograph by it) moved that much in the room's axes, made its members' places: the group's panel X -8.15 - 1.15 and Y 0.6 - 0.325; the
// photograph's in BASES); and 0.08 more that way (item 1205: his panel's 小神龕區 X -0.08 after that Reset, the photograph with it)
// (item 1815, the owner's 「拉門應該朝外，所以小神龕應該跟美人圖換位置。」: back along it to where the beauty scroll was, between the staff's door's
// panel slid open and the round window's blind (5 and 9 cm of the wall's clear of them): 1.448 of the room's, X -7.932)
const SHRINE_X = -7.932, SHRINE_Y = 0.275, SHRINE_GO = SHRINE_X - (SHRINE_698[0] * WALL_X[0] + SHRINE_698[2] * WALL_X[2])
/** a metre further along the wall, the same way as the 3.4 before it (unit (-0.8085, 0, 0.5891)) */
const CATS_SHIFT_3: V3 = [-0.8085, 0, 0.5891]
/** groups the shop comes with (the owner's own are added to them): the door's cat stand with its four cats; their pivot is found the first time
 * edit mode opens, once the pieces have been measured. `spans`: it runs across the room, in no one view's area (see groupByViews) */
const DEFAULT_GROUPS: Record<string, { zh: string; ja: string; members: string[]; spans?: boolean; t?: V3 }> = {
  // (it and the shrine moved 3.4 along the wall toward the round window (the owner's, 2026-11-11), the waiting bench in their place: GENKAN_SHIFT;
  // the stand a metre further along the same way (the owner's, 2026-11-12, room for a second bench): CATS_SHIFT_3)
  'grp-doorcats': { zh: '門口招財貓組', ja: '玄関の招き猫', members: ['doorcats', 'doorcat0', 'doorcat1', 'doorcat2', 'doorcat3', 'koban', 'owncat'], t: [-2.749 + CATS_SHIFT_3[0], 0, 2.003 + CATS_SHIFT_3[2]] },
  // (the shrine's shelf and everything on it: the shrine, the Ebisu, the vases, the cups, the sutra, the flask and the oranges ride on its fittings)
  // (the samurai helmet on its own little stand by the staff's door (the owner's, 2026-11-12): moved together)
  'grp-kabuto': { zh: '頭盔與木台', ja: '兜と飾り台', members: ['kabutostand', 'kabuto'] },
  // (the owner's, 2026-11-15: in the panel, its own frame, X -3.401 to -3 and Y 0.125: back toward the door 0.4, up 12.5 cm)
  // (and the owner's, 2026-11-17 (item 288): 「小神龕區整組位移個X:2.2」「然後Reset」: its view's area moved X 2.2 in its own frame (the
  // shrine's, the same way along its wall), made its place: X -0.8 now, 2.2 back toward the door)
  // (and 20 cm lower (item 303, the owner's, 2026-11-17: 「小神龕的高度矮一些」): its shelf's foot 2.25 off the floor, 39 cm over a standing
  // head, its brackets 32 cm over the heads of those sat waiting on the bench under it)
  // (and the owner's, 2026-11-18 (item 351): 「小神龕區，整體Y:0.6 然後Reset」: the group's Y in its panel 0.6, made its place)
  // (and the owner's, 2026-11-25 (item 698): 「小神龕區 X: 0.175 然後 Reset」: its view's area 0.175 along X in its own frame (the shrine's
  // wall: WALL_X), made its place: the group's panel X -0.625 now; the cork board under its shelf with it (item 699))
  // (and the owner's, 2026-12-05 (item 1188): 「小神龕位置改X-8.8, Reset。」: its panel X -8.15, as near as the staff's door lets it (SHRINE_X))
  // (and the owner's, 2026-12-06 (item 1200): his 小神龕區 moved X -1.15, Y -0.325: its panel X -9.3, Y 0.275 (SHRINE_X, SHRINE_Y); and on
  // X -0.08 (item 1205): X -9.38)
  'grp-altar': { zh: '小神龕組', ja: '神棚', members: ['altar', 'altarfittings'], t: [SHRINE_698[0] + SHRINE_GO * WALL_X[0], SHRINE_Y, SHRINE_698[2] + SHRINE_GO * WALL_X[2]] },
  // (the till and all of it: the counter, what stands on it and in it, its two seats, to be moved, turned and sized as one)
  'grp-till': { zh: '收銀櫃組', ja: 'レジ一式', members: ['till-counter', 'till-register', 'till-card', 'till-printer', 'till-tray', 'till-scanner', 'till-phone', 'till-pens', 'till-bell',
    'till-mat', 'till-ingot', 'till-menus', 'till-tree', 'till-cat', 'till-manual', 'till-ipad', 'till-stool-hi', 'till-stool-lo',
    'till-keyring', 'till-redbook', 'till-tvremote'] },
  // (the customers' stools, the length of the bars: the views' cameras each see a few of them, so left out of their areas and kept together)
  'grp-stools': { zh: '吧台座椅', ja: 'カウンター席', members: Array.from({ length: GRILL_SEATS.length }, (_, n) => `stool${n}`), spans: true },
  // (each part of the shop kept together, as the owner asked (2026-11-11: every piece in its area's group, the warmer and the rice ball
  // counter as one): the warmer with its miso pot and the rice ball counter with its cooker, side by side between the cook table and the till)
  'grp-ricestation': { zh: '料理台組', ja: '調理台一式', members: ['warmer', 'misopot', 'soupburner', 'prepcounter', 'denkinabe', 'gasstove', 'fryer'] },
  // (the signed wall by the way in, every piece of it its own (items 402 and 406, the owner's 「物件要拆細、拆散 然後再group」): the cork board, its
  // notes, the photographs, the signed pieces and the plaster's writing (wallPhotos' WALL_PIECES, CORK_NOTES). Two groups since item 699 (the
  // owner's, 2026-11-25: 「留言板跟簽名要拆開看，簽名板 X: 0.175 然後也 Reset」): the cork board and its notes, under the shrine's shelf since
  // item 616, moved with the shrine's area (SHRINE_SHIFT); the signed pieces, the photographs and their ledge by the way in, 0.175 along their
  // wall too (its panel's X), made their place)
  // (item 1199: the summer posters on the stock room's back wall and the 氷 flag's notice, one group)
  'grp-coolposters': { zh: '清涼海報', ja: '夏のポスター', members: ['poster-nagisa', 'poster-kamome', 'poster-aozora', 'poster-kakigori'] },
  'grp-corkboard': { zh: '留言板', ja: '伝言板', members: ['sign-cork', 'cork-thanks', 'cork-boss', 'cork-fish', 'cork-toast', 'cork-night', 'cork-crayon',
    'cork-english', 'cork-bday', 'cork-saba', 'cork-stamps', 'cork-title', 'cork-cat', 'cork-lost', 'cork-motto', 'cork-omikuji', 'cork-wanted'],
    // (item 1206, the owner's 「一樣位移候Reset」 over his panel's 留言板 (object axes, its frame the room's turn): X 1.455, Y 0.388, Z 0, made
    // its place: along its wall (WALL_X) 1.455, 0.388 up; it was SHRINE_SHIFT, X 0.175. Item 1249, the owner's 「調換一下位置」: swapped with
    // the signed board, after it now, its right end where the signed board's was: 3.09 along, 0.388 up as it was. Item 1277, the owner's
    // 「然後 Reset」 over his panel's 留言板: X 2.250, Y -0.054, Z 0, made its place)
    t: [2.25 * WALL_X[0], -0.054, 2.25 * WALL_X[2]] },
  'grp-signboard': { zh: '簽名板', ja: 'サイン色紙', members: ['sign-photo0', 'sign-photo1', 'sign-card1', 'sign-card2', 'sign-card3', 'sign-card4', 'sign-card5',
    'sign-card6', 'sign-card7', 'sign-ledge',
    // (item 1925: the eight things of other kinds come to hang round them)
    'sign-tegata', 'sign-player', 'sign-gyotaku', 'sign-page', 'sign-sticker', 'sign-mat', 'sign-cartoon', 'sign-pouch'], t: [...SIGN_SHIFT] as V3 },
  // (the sink and all that's on it and by it)
  'grp-sink': { zh: '流理台組', ja: '流し一式', members: ['sink', 'sink-basket', 'sink-scrub', 'sink-soap', 'sink-towel', 'sink-bin', 'sink-food-bin', 'sink-detergent', 'sink-sponge', 'stepstool'] },
  'grp-racks': { zh: '碗盤架組', ja: '食器棚', members: ['platerack', 'platerack2'] },
  // (the rice sacks in the kitchen's corner, and the old rice tub and stove set aside by them)
  // (the old rice tub gone from it: it's the warming tub on the takeaway table now)
  // (named for what's in it: the old rice pot, stove and tub all taken away (items 134, 156))
  'grp-ricecorner': { zh: '白米桶與米袋', ja: '米びつと米袋', members: ['ricesacks', 'ricebin'] },
  'grp-wc-m': { zh: '男廁組', ja: '男子トイレ一式', members: ['wc2-m-noren', 'wc2-m-basin', 'wc2-m-moss', 'wc2-m-dryer', 'wc2-m-towelbox', 'wc2-m-duck', 'wc2-m-lamp', 'wc2-m-toilet', 'wc2-m-remote3', 'wc2-m-paper', 'wc2-m-brush', 'wc2-m-lamp2', 'wc-m-slippers'] },
  'grp-wc-f': { zh: '女廁組', ja: '女子トイレ一式', members: ['wc2-f-noren', 'wc2-f-basin', 'wc2-f-vase', 'wc2-f-dryer', 'wc2-f-towelbox', 'wc2-f-duck', 'wc2-f-lamp', 'wc2-f-toilet', 'wc2-f-remote3', 'wc2-f-oto', 'wc2-f-brush', 'wc2-f-paper', 'wc2-f-bin', 'wc2-f-pads', 'wc2-f-lamp2', 'wc-f-slippers'] },
}
const unsettled = new Set<string>()
/** the groups the owner has broken up (the shop's own, and the views' areas): not made again (kept here too, for when storage is blocked) */
const KEY_GD = 'jgs-edit-groups-dropped'
const droppedNow = new Set<string>()
const dropped = (): string[] => { try { return [...new Set([...JSON.parse(localStorage.getItem(KEY_GD) ?? '[]'), ...droppedNow])] } catch { return [...droppedNow] } }
const drop = (id: string) => { droppedNow.add(id); try { localStorage.setItem(KEY_GD, JSON.stringify(dropped())) } catch { /* storage blocked */ } }
/** the views' areas: a group each, made by groupByViews */
export const AREA = 'grp-view-'
export const isArea = (id: string | null) => !!id && id.startsWith(AREA)
/** pieces taken out of the shop (the owner's): the till's plain cash box, the string of bulbs, the strings of banners and the banners on the
 * walls; and the light switch by the round window (it's by the way in now, with others: new pieces), and the toilets' wide switches by their
 * doors' outer sides (slim ones on the post between the doors now: new pieces); and the four lots of keys on the till's marble (item 1589: all
 * on one ring on the walnut stand's side now, a new piece); any group kept in the browser lets them go */
const RETIRED = (id: string) => id === 'till-cashbox' || id === 'lightswitch' || /^lightswitch-wc-/.test(id) || /^wcswitch-[mf]$/.test(id) || /^(festoon|banners|nobori)/.test(id)
  || /^till-key-(set|door|tag|bike)$/.test(id)
/** (item 1976) the mark of the bins having gone out to the yard behind (RELAIDS; loadGroups) */
const BINS_OUT = 'jgs-edit-relaid-1976'
const loadGroups = (): Record<string, Group> => {
  let g: Record<string, Group> = {}
  try { g = asRecord(JSON.parse(localStorage.getItem(KEY_G) ?? '{}')) as Record<string, Group> } catch { /* storage blocked */ }
  // (a kept group without its list of members isn't one: let go)
  for (const [k, x] of Object.entries(g)) if (!x || typeof x !== 'object' || !Array.isArray(x.members)) delete g[k]
  for (const [k, x] of Object.entries(g)) if (x.members.some(RETIRED)) g[k] = { ...x, members: x.members.filter((m) => !RETIRED(m)) }
  // (the helmet off the cats' stand, onto its own stand (the owner's, 2026-11-12): it and its stand out of whatever other kept group holds them,
  // on every load, not once (item 98, the owner's, 2026-11-14: 'the helmet's gone': a page left open from before wrote its old groups back
  // over the once-done fix, the helmet in the cats' group again and carried 4 m off with its shift, out of the room); a view's area may hold
  // the stand; they're a group of their own then (DEFAULT_GROUPS' grp-kabuto))
  for (const [k, x] of Object.entries(g)) {
    if (k === 'grp-kabuto' || !x.members.some((m) => m === 'kabuto' || (m === 'kabutostand' && !isArea(k)))) continue
    g[k] = { ...x, members: x.members.filter((m) => m !== 'kabuto' && (m !== 'kabutostand' || isArea(k))) }
  }
  // (the views' areas planned again from where everything is now, once (the owner's, 2026-11-12: after the pieces were moved about): the old
  // areas broken up (their pieces and groups loose again, nothing else changed) and what they'd been made with forgotten, so the next time edit
  // mode opens each view's area is made afresh (groupByViews))
  try {
    // (the keys by name: this runs as the module loads, before KEY_AK's line below)
    // (again for item 156 (the owner's, 2026-11-15): the chopsticks and a pendant lamp had fallen into the far views' areas, the staff door
    // into the shrine's)
    if (!localStorage.getItem('jgs-edit-areas-replan-2')) {
      for (const k of Object.keys(g)) if (k.startsWith('grp-view-')) delete g[k]
      localStorage.removeItem('jgs-edit-area-known-1')
      localStorage.setItem('jgs-edit-areas-replan-2', '1')
      localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (the old rice tub's id left in a kept group: it's gone)
  for (const [k, x] of Object.entries(g)) if (x.members.includes('ricetub')) g[k] = { ...x, members: x.members.filter((m) => m !== 'ricetub') }
  // (a group saved with its pivot or move not numbers (item 213: the rice corner's, measured empty): back to as it's made, its foot to be found
  // again once there's something to measure (KEY_GFOOT's mark taken off it))
  const bad = (v: unknown) => !Array.isArray(v) || !v.every(Number.isFinite)
  for (const [k, x] of Object.entries(g)) {
    if (!bad(x.pivot) && !bad(x.t) && Number.isFinite(x.s) && Number.isFinite(x.yaw) && (x.r === undefined || !bad(x.r))) continue
    g[k] = { ...x, pivot: [0, 0, 0], t: bad(x.t) ? [0, 0, 0] : x.t, s: Number.isFinite(x.s) ? x.s : 1, yaw: Number.isFinite(x.yaw) ? x.yaw : 0, r: x.r && !bad(x.r) ? x.r : undefined }
    try {
      const done = new Set<string>(JSON.parse(localStorage.getItem('jgs-edit-group-foot-2') ?? '[]'))
      if (done.delete(k)) localStorage.setItem('jgs-edit-group-foot-2', JSON.stringify([...done]))
    } catch { /* storage blocked */ }
  }
  // (the signed wall's group a browser kept: let go, its pieces loose for the two groups it's made into (item 699, the owner's 「留言板跟簽名要拆開
  // 看」); on every load (an open page may write it back), as the helmet's; an area holding it lets it go too, and its pieces join their views'
  // areas afresh (groupByViews), each area's middle found again there)
  if (g['grp-signwall']) delete g['grp-signwall']
  for (const [k, x] of Object.entries(g)) if (x.members.includes('grp-signwall')) g[k] = { ...x, members: x.members.filter((m) => m !== 'grp-signwall') }
  for (const [id, d] of Object.entries(DEFAULT_GROUPS)) {
    // (not when the owner has already put any of its pieces in a group of their own, or broken it up; a view's area holding them gives them up
    // to it, and holds it in their place)
    const taken = Object.entries(g).some(([k, x]) => !isArea(k) && x.members.some((m) => d.members.includes(m)))
    if (g[id] || taken || dropped().includes(id)) continue
    let home: string | null = null
    for (const [k, x] of Object.entries(g)) {
      if (!isArea(k) || !x.members.some((m) => d.members.includes(m))) continue
      g[k] = { ...x, members: x.members.filter((m) => !d.members.includes(m)) }
      home ??= k
    }
    if (home) g[home] = { ...g[home], members: [...g[home].members, id] }
    g[id] = { name: d.zh, members: d.members, pivot: [0, 0, 0], t: d.t ?? [0, 0, 0], yaw: 0, s: 1 }
    unsettled.add(id)
    made.add(id)
  }
  // (the shop's own beckoning cat into the cats' group a browser kept (item 97): it moves with the stand as the others do; on every load, as the
  // helmet's above (item 98: the once-done key was set, then an open page's old groups written back without it, the cat 3 m off its stand))
  {
    const k = g['grp-doorcats']
    if (k && !k.members.includes('owncat')) {
      for (const [n, x] of Object.entries(g)) if (n !== 'grp-doorcats' && x.members.includes('owncat')) g[n] = { ...x, members: x.members.filter((m) => m !== 'owncat') }
      g['grp-doorcats'] = { ...g['grp-doorcats'], members: [...k.members, 'owncat'] }
    }
  }
  // (item 1215, the owner's 「不疊再一起」 over the outing photo with notes peeking out round its frame: the corkboard's notes put up after a
  // browser kept its group (item 1206: the cat, the lost-and-found, the motto, the omikuji, the wanted poster) into the board's group it kept;
  // left out of it, they stayed where the board was made as it moved along the wall with the rest, four of them behind the photo. On every
  // load, as the cat's above; an area or a group of the owner's holding one gives it up to the board. Item 1925: the signed board's as well)
  for (const id of ['grp-corkboard', 'grp-signboard']) {
    const k = g[id]
    const missing = k ? DEFAULT_GROUPS[id].members.filter((m) => !k.members.includes(m)) : []
    if (k && missing.length) {
      for (const [n, x] of Object.entries(g)) if (n !== id && x.members.some((m) => missing.includes(m))) g[n] = { ...x, members: x.members.filter((m) => !missing.includes(m)) }
      g[id] = { ...g[id], members: [...k.members, ...missing] }
    }
  }
  // (item 1553: the food bin by the sink, made after a browser kept the sink's group: into it on every load, as the corkboard's notes above;
  // left out of it, it'd stay where the sink was made as the sink's group moved)
  {
    const k = g['grp-sink']
    if (k && !k.members.includes('sink-food-bin')) {
      for (const [n, x] of Object.entries(g)) if (n !== 'grp-sink' && x.members.includes('sink-food-bin')) g[n] = { ...x, members: x.members.filter((m) => m !== 'sink-food-bin') }
      g['grp-sink'] = { ...g['grp-sink'], members: [...k.members, 'sink-food-bin'] }
    }
  }
  // (item 1976: the bins, out in the yard behind now: out of whatever group a browser kept them in, once (as their own places are: RELAIDS), so none that's been
  // moved carries them off from there; into the yard's area with the rest as edit mode next opens (followAreas). The posters' group as it's made: their wall's
  // laid out again about the back door, and moved from there one would hang across it)
  if (relaidDue.some(([k]) => k === BINS_OUT)) {
    g = letGo(g, ['dumpster', 'recyclecart', 'fooddrum'])
    const p = g['grp-coolposters']
    if (p) g['grp-coolposters'] = { ...p, t: [0, 0, 0], yaw: 0, s: 1, r: undefined }
    try {
      const done = new Set<string>(JSON.parse(localStorage.getItem('jgs-edit-group-foot-2') ?? '[]'))
      if (done.delete('grp-coolposters')) localStorage.setItem('jgs-edit-group-foot-2', JSON.stringify([...done]))
      localStorage.setItem(KEY_G, JSON.stringify(g))
    } catch { /* storage blocked */ }
  }
  // (groups a browser kept from before their default place was moved: moved on by as much, once (its key marks it done))
  for (const [key, id] of GENKAN_SHIFT) {
    try { if (localStorage.getItem(key)) continue } catch { continue }
    const d = DEFAULT_GROUPS[id].t
    if (g[id] && d && !made.has(id)) g[id] = { ...g[id], t: [0, 1, 2].map((k) => g[id].t[k] + d[k]) as V3 }
    try { localStorage.setItem(key, '1'); localStorage.setItem(KEY_G, JSON.stringify(g)) } catch { /* storage blocked */ }
  }
  // (a kept cat stand moved on a metre more, once)
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-3')) {
      if (g['grp-doorcats'] && !made.has('grp-doorcats')) g['grp-doorcats'] = { ...g['grp-doorcats'], t: [0, 1, 2].map((k) => g['grp-doorcats'].t[k] + CATS_SHIFT_3[k]) as V3 }
      localStorage.setItem('jgs-edit-groupshift-3', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (the shrine's group set where the owner put it (item 155), reset once: whatever a browser kept of its place gives way to it)
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-4')) {
      if (g['grp-altar']) g['grp-altar'] = { ...g['grp-altar'], t: [...DEFAULT_GROUPS['grp-altar'].t!] as V3 }
      localStorage.setItem('jgs-edit-groupshift-4', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (and again where the owner moved it on (item 288): its place kept in a browser, and a move of its view's area, given way to it once)
  // (and lower (item 303): its place kept in a browser given way to it once more)
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-6')) {
      if (g['grp-altar']) g['grp-altar'] = { ...g['grp-altar'], t: [...DEFAULT_GROUPS['grp-altar'].t!] as V3 }
      localStorage.setItem('jgs-edit-groupshift-6', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (and up to Y 0.6 (item 351): its place kept in a browser given way to it once more)
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-7')) {
      if (g['grp-altar']) g['grp-altar'] = { ...g['grp-altar'], t: [...DEFAULT_GROUPS['grp-altar'].t!] as V3 }
      localStorage.setItem('jgs-edit-groupshift-7', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (and 0.175 along its wall with its area (item 698, the owner's 「小神龕區 X: 0.175 然後 Reset，記得中心點(Center-based)要歸位」): its place
  // kept in a browser given way to it once more, its area's own move back to none, and the two's pivots found again at their pieces' feet's
  // middle (settleGroupFeet), not left where they were before the move)
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-8')) {
      if (g['grp-altar']) g['grp-altar'] = { ...g['grp-altar'], t: [...DEFAULT_GROUPS['grp-altar'].t!] as V3 }
      if (g['grp-view-altar']) g['grp-view-altar'] = { ...g['grp-view-altar'], t: [0, 0, 0] }
      const done = new Set<string>(JSON.parse(localStorage.getItem('jgs-edit-group-foot-2') ?? '[]'))
      const a = done.delete('grp-altar'), b = done.delete('grp-view-altar')
      if (a || b) localStorage.setItem('jgs-edit-group-foot-2', JSON.stringify([...done]))
      localStorage.setItem('jgs-edit-groupshift-8', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-5')) {
      if (g['grp-altar']) g['grp-altar'] = { ...g['grp-altar'], t: [...DEFAULT_GROUPS['grp-altar'].t!] as V3 }
      if (g['grp-view-altar']) g['grp-view-altar'] = { ...g['grp-view-altar'], t: [0, 0, 0] }
      localStorage.setItem('jgs-edit-groupshift-5', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (item 1175, the owner's 「留言版與簽名版，放大 1.15 然後 Reset」: the cork board's and the signed board's groups as they're made, once: what a
  // browser kept of their move, turn and size given way to their defaults (their 1.15 is in how they're drawn now: a size kept on top of it
  // would be 1.32), their pivots found again at their pieces' feet's middle (settleGroupFeet))
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-9')) {
      const done = new Set<string>(JSON.parse(localStorage.getItem('jgs-edit-group-foot-2') ?? '[]'))
      for (const id of ['grp-corkboard', 'grp-signboard']) {
        if (g[id]) g[id] = { ...g[id], t: [...(DEFAULT_GROUPS[id].t ?? [0, 0, 0])] as V3, yaw: 0, s: 1, r: undefined }
        done.delete(id)
      }
      localStorage.setItem('jgs-edit-group-foot-2', JSON.stringify([...done]))
      localStorage.setItem('jgs-edit-groupshift-9', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (and on along its wall to X -8.15 (item 1188, the owner's 「小神龕位置改X-8.8, Reset。」): what a browser kept of its place, turn and size
  // given way to its default once more, its area's own move back to none, and the two's pivots found again at their pieces' feet's middle
  // (settleGroupFeet), as for item 698)
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-10')) {
      if (g['grp-altar']) g['grp-altar'] = { ...g['grp-altar'], t: [...DEFAULT_GROUPS['grp-altar'].t!] as V3, yaw: 0, s: 1, r: undefined }
      if (g['grp-view-altar']) g['grp-view-altar'] = { ...g['grp-view-altar'], t: [0, 0, 0] }
      const done = new Set<string>(JSON.parse(localStorage.getItem('jgs-edit-group-foot-2') ?? '[]'))
      const a = done.delete('grp-altar'), b = done.delete('grp-view-altar')
      if (a || b) localStorage.setItem('jgs-edit-group-foot-2', JSON.stringify([...done]))
      localStorage.setItem('jgs-edit-groupshift-10', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (and its area's move made its place (item 1200, the owner's 「照參數移動候 Reset」: 小神龕區 X -1.15, Y -0.325): what a browser kept of the
  // group's place, turn and size given way to its default once more, its area's own move back to none (it's in the group's and the
  // photograph's places now), and the two's pivots found again at their pieces' feet's middle, as for items 698 and 1188)
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-11')) {
      if (g['grp-altar']) g['grp-altar'] = { ...g['grp-altar'], t: [...DEFAULT_GROUPS['grp-altar'].t!] as V3, yaw: 0, s: 1, r: undefined }
      if (g['grp-view-altar']) g['grp-view-altar'] = { ...g['grp-view-altar'], t: [0, 0, 0], yaw: 0, s: 1, r: undefined }
      const done = new Set<string>(JSON.parse(localStorage.getItem('jgs-edit-group-foot-2') ?? '[]'))
      const a = done.delete('grp-altar'), b = done.delete('grp-view-altar')
      if (a || b) localStorage.setItem('jgs-edit-group-foot-2', JSON.stringify([...done]))
      localStorage.setItem('jgs-edit-groupshift-11', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (and once more (items 1205, 1206: the shrine's area X -0.08 on, the cork board to X 1.455, Y 0.388): the shrine's group, its area and the
  // cork board's group as they're made, their pivots found again)
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-12')) {
      for (const id of ['grp-altar', 'grp-corkboard']) if (g[id]) g[id] = { ...g[id], t: [...DEFAULT_GROUPS[id].t!] as V3, yaw: 0, s: 1, r: undefined }
      if (g['grp-view-altar']) g['grp-view-altar'] = { ...g['grp-view-altar'], t: [0, 0, 0], yaw: 0, s: 1, r: undefined }
      const done = new Set<string>(JSON.parse(localStorage.getItem('jgs-edit-group-foot-2') ?? '[]'))
      let any = false
      for (const id of ['grp-altar', 'grp-view-altar', 'grp-corkboard']) any = done.delete(id) || any
      if (any) localStorage.setItem('jgs-edit-group-foot-2', JSON.stringify([...done]))
      localStorage.setItem('jgs-edit-groupshift-12', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (and once more (item 1815: the shrine to where the beauty scroll was): its group and its area as they're made, their pivots found again)
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-15')) {
      if (g['grp-altar']) g['grp-altar'] = { ...g['grp-altar'], t: [...DEFAULT_GROUPS['grp-altar'].t!] as V3, yaw: 0, s: 1, r: undefined }
      if (g['grp-view-altar']) g['grp-view-altar'] = { ...g['grp-view-altar'], t: [0, 0, 0], yaw: 0, s: 1, r: undefined }
      const done = new Set<string>(JSON.parse(localStorage.getItem('jgs-edit-group-foot-2') ?? '[]'))
      const a = done.delete('grp-altar'), b = done.delete('grp-view-altar')
      if (a || b) localStorage.setItem('jgs-edit-group-foot-2', JSON.stringify([...done]))
      localStorage.setItem('jgs-edit-groupshift-15', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (item 1249, the owner's 「調換一下位置」: the cork board and the signed board swapped along their wall: what a browser kept of either
  // group's place, turn and size given way to their defaults once, their pivots found again at their pieces' feet's middle (settleGroupFeet);
  // each piece's own place in its group kept, the boards' layouts not changed)
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-13')) {
      for (const id of ['grp-corkboard', 'grp-signboard']) if (g[id]) g[id] = { ...g[id], t: [...DEFAULT_GROUPS[id].t!] as V3, yaw: 0, s: 1, r: undefined }
      const done = new Set<string>(JSON.parse(localStorage.getItem('jgs-edit-group-foot-2') ?? '[]'))
      let any = false
      for (const id of ['grp-corkboard', 'grp-signboard']) any = done.delete(id) || any
      if (any) localStorage.setItem('jgs-edit-group-foot-2', JSON.stringify([...done]))
      localStorage.setItem('jgs-edit-groupshift-13', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (item 1277, the owner's 「然後 Reset」: the two boards where his panel had them (the cork board X 2.25, Y -0.054; the signed board X -0.274,
  // Y 0.22) made their defaults: what a browser kept of either group's place, turn and size given way to them once, as 1249's did)
  try {
    if (!localStorage.getItem('jgs-edit-groupshift-14')) {
      for (const id of ['grp-corkboard', 'grp-signboard']) if (g[id]) g[id] = { ...g[id], t: [...DEFAULT_GROUPS[id].t!] as V3, yaw: 0, s: 1, r: undefined }
      const done = new Set<string>(JSON.parse(localStorage.getItem('jgs-edit-group-foot-2') ?? '[]'))
      let any = false
      for (const id of ['grp-corkboard', 'grp-signboard']) any = done.delete(id) || any
      if (any) localStorage.setItem('jgs-edit-group-foot-2', JSON.stringify([...done]))
      localStorage.setItem('jgs-edit-groupshift-14', '1'); localStorage.setItem(KEY_G, JSON.stringify(g))
    }
  } catch { /* storage blocked */ }
  // (the rice corner's group a browser kept under its old name (item 156): named for what's in it)
  // (item 1952: the bin the sacks are poured into stood before them: it joins their group, named for the two)
  const rice = g['grp-ricecorner']
  if (rice && (rice.name === '米袋與舊飯桶' || rice.name === '米袋' || !rice.members.includes('ricebin')) && !dropped().includes('grp-ricecorner')) {
    for (const [k, x] of Object.entries(g)) if (k !== 'grp-ricecorner' && x.members.includes('ricebin')) g[k] = { ...x, members: x.members.filter((m) => m !== 'ricebin') }
    g['grp-ricecorner'] = { ...rice, name: rice.name === '米袋與舊飯桶' || rice.name === '米袋' ? '白米桶與米袋' : rice.name, members: rice.members.includes('ricebin') ? rice.members : [...rice.members, 'ricebin'] }
  }
  // (the back room's area a browser kept under the view's old name (item 165): named for the view now, the sink (流理台))
  if (g['grp-view-back']?.name === '後台區') g['grp-view-back'] = { ...g['grp-view-back'], name: '流理台區' }
  // (a kept cat stand from before the coin and the helmet were set on it: they join it, out of whatever else held them, so they go where it goes
  // (the owner's, 2026-11-11: left behind when the stand moved for the bench))
  const cats = g['grp-doorcats']
  if (cats && !dropped().includes('grp-doorcats')) {
    const join = ['koban'].filter((m) => !cats.members.includes(m))
    if (join.length) {
      for (const [k, x] of Object.entries(g)) if (x.members.some((m) => join.includes(m))) g[k] = { ...x, members: x.members.filter((m) => !join.includes(m)) }
      g['grp-doorcats'] = { ...g['grp-doorcats'], members: [...g['grp-doorcats'].members, ...join] }
      try { localStorage.setItem(KEY_G, JSON.stringify(g)) } catch { /* storage blocked */ }
    }
  }
  return g
}
const made = new Set<string>()
/** the default groups whose place was moved since a browser may have kept them (DEFAULT_GROUPS' t): the door's cat stand and the shrine,
 * along the wall to make room for the waiting bench (2026-11-11) */
const GENKAN_SHIFT: [string, string][] = [['jgs-edit-groupshift-1', 'grp-doorcats'], ['jgs-edit-groupshift-2', 'grp-altar']]
/** a point in the world, where it stands inside a group as that group's own pivot is kept (the groups it's in undone, outermost first) */
const intoGroup = (gid: string | null, v: V3): V3 => {
  if (!gid) return v
  return [gid, ...chainOf(state.groups, gid)].reverse().reduce((p, k) => undoGroup(state.groups[k], p), v)
}
const middle = (pts: V3[]): V3 => [0, 1, 2].map((k) => pts.reduce((a, v) => a + v[k], 0) / pts.length) as V3
/** a default group's pivot: the middle of its members, once they've all been measured */
function settleGroups() {
  for (const id of [...unsettled]) {
    const g = state.groups[id]
    if (!g) { unsettled.delete(id); continue }
    const pts = leavesOf(state.groups, id).map((m) => registry.get(m)?.center?.() ?? null)
    if (pts.some((v) => !v)) continue
    // (in the group's own frame, before its own move: taken in its parent's, a group made with a place of its own (the cats' stand, the
    // shrine) had its pivot that far off its pieces, and its handles stood metres away)
    state.groups = { ...state.groups, [id]: { ...g, pivot: intoGroup(id, middle(pts as V3[])) } }
    unsettled.delete(id)
  }
}
/** the axes the arrows, rings and fields go by: the room's (world), or the piece's own (local: its parent's frame, as it stands on its wall) */
export type Space = 'world' | 'local'
/**
 * How the scene's drawn in edit mode (item 191, the owner's, 2026-11-16: "render modes in edit mode, switched on the keys 1 to 5"), as the
 * mainstream editors' view modes: 1 lit (as the game draws it), 2 unlit (the colours and pictures alone, no light), 3 clay (the light alone, on
 * bare grey forms), 4 wireframe (each model's topology, as the 4 was before), 5 lit wireframe (the topology over the lit scene)
 */
export type Shade = 'lit' | 'unlit' | 'clay' | 'wire' | 'litwire'
export const SHADES: Shade[] = ['lit', 'unlit', 'clay', 'wire', 'litwire']
type State = { on: boolean; locked: boolean; tool: Tool; offsets: Record<string, V3>; rotations: Record<string, V3>; scales: Record<string, V3>; selected: string | null; groups: Record<string, Group>; picked: string[]
  /** each piece's pivot, moved from its middle by hand (in its own frame), what it turns and grows about; and whether the arrows move the pivot (D) */
  pivots: Record<string, V3>; pivotMode: boolean; space: Space
  /** how the scene's drawn (the keys 1 to 5: Shade); lit as the mode's entered */
  shade: Shade
  /** pieces hidden by hand for now (H), to reach and see what's behind them: not drawn, not picked; Alt+H or leaving the mode shows them */
  hidden: string[]
  /** the walking paths' map drawn on the floor (item 168, the owner's, 2026-11-15: "can you draw the paths, to see in edit mode, and edit
   * and manage them?"): what stands in the way on the kitchen's floor, the ways the staff go and are going (PathMap) */
  paths: boolean
  /** (item 1555, the owner's 「在開發模式下會看的到地板格子」) the floor's grid drawn in edit mode (FloorGrid): cells one body wide, how many stand in each now */
  grid: boolean
  /** the keep-clear patches of the kitchen's floor (PathZone), by their ids (pathzone-<n>): the staff's ways go round them */
  zones: string[]
  /** the waypoints set by hand on the staff's usual ways (item 189), by the way's key (`<from>><to>`, bar's PathRoute): each a piece of its own
   * (pathvia-<n>), the way going through them in turn, nearest its start first */
  vias: Record<string, string[]> }
/** offsets made defaults (BASES) since they were set by hand: a browser still holding just that offset drops it, so it isn't counted twice
 * (the rest it holds are kept, as a new KEY would lose them) */
const SETTLED: Record<string, V3> = { oranges: [0.0275, 0, 0], shrinecups: [0.0502, 0, 0], willow: [-0.465, 0, -0.367] }
/** offsets made defaults by how far they went, whichever way the panel's axes ran when they were set (the way-in switches moved 0.54 along
 * their wall by the owner, then made so) */
const SETTLED_BY: Record<string, number> = { 'lightswitch-room': 0.54, 'lightswitch-door': 0.54 }
/** pieces laid out afresh, or put back, since a browser may have moved them by hand: what it held for them (where, how turned, how big) is
 * dropped, once each (its key marks it done): the rice tub, the miso pot, the rice pot and the cooker put up on the warming counter
 * (2026-11-09); the till's beckoning cat, flown off its corner of the till (the owner's: put it back, 2026-11-10) */
const RELAIDS: [string, string[]][] = [
  ['jgs-edit-relaid-2', ['ricetub', 'misopot', 'hagama', 'denkinabe', 'warmer']],
  ['jgs-edit-relaid-3', ['till-cat']],
  // (the shoe cupboard and the waiting bench, laid out afresh about the genkan (2026-11-11))
  ['jgs-edit-relaid-4', ['shoecab', 'bench']],
  // (the warming counter moved up by the till, the rice-ball counter and the cooker where it stood, the tub and the old rice pot put by
  // (2026-11-11))
  ['jgs-edit-relaid-5', ['warmer', 'misopot', 'denkinabe', 'ricetub', 'hagama']],
  // (the warmer cut to half, the rice-ball counter and its cooker pushed up against it (2026-11-11))
  ['jgs-edit-relaid-6', ['warmer', 'misopot', 'prepcounter', 'denkinabe']],
  // (the binchotan sack moved to the corner under the charcoal crate (2026-11-11))
  ['jgs-edit-relaid-7', ['coalsack']],
  // (the binchotan sack's place moved 0.4 along as the owner set it by hand: what's held for it dropped, it stands there now)
  ['jgs-edit-relaid-8', ['coalsack']],
  // (the shrine's lanterns forward, in and smaller, beside the cups' shortened stand (2026-11-11))
  ['jgs-edit-relaid-9', ['shrinelamp-1', 'shrinelamp1']],
  // (the oranges two plates in by the cups, the lanterns out a little, the table shallower (2026-11-11))
  ['jgs-edit-relaid-10', ['oranges', 'oranges2', 'shrinelamp-1', 'shrinelamp1', 'shrinecups']],
  // (the cups' stand 5 cm along as the owner set it, the offerings on their stands (2026-11-11))
  ['jgs-edit-relaid-11', ['shrinecups', 'oranges', 'oranges2']],
  // (the cups' stand where the owner set it by hand, 5.5 cm along and 6.6 cm in (2026-11-11))
  ['jgs-edit-relaid-12', ['shrinecups']],
  // (the speaker 5 cm along its width as the owner set it (2026-11-12))
  ['jgs-edit-relaid-13', ['speaker']],
  // (the cats' stand a step higher, the koban on top, the big cats forward of the step (2026-11-12))
  ['jgs-edit-relaid-14', ['doorcat0', 'doorcat1', 'koban']],
  // (the tissues and cleaning things set at X -0.2, Z -0.095 in the room's frame as the owner said, made the default and the held one dropped (2026-11-12))
  ['jgs-edit-relaid-15', ['supplies']],
  // (and on to X -0.38 (the owner's, 2026-11-12), made the default and the held one dropped again)
  ['jgs-edit-relaid-16', ['supplies']],
  // (the helmet off the cats' stand onto its own by the staff's door (the owner's, 2026-11-12): its place as kept was in the stand's frame)
  ['jgs-edit-relaid-17', ['kabuto']],
  // (the cats' stand's top step deeper and shorter, the big cats either side of it, the koban in its middle (the owner's, 2026-11-12))
  ['jgs-edit-relaid-18', ['doorcat0', 'doorcat1', 'koban']],
  // (the shrine's pieces where the owner set them made their defaults, and what was kept for them reset (the owner's, 2026-11-13: 'then reset them all'))
  ['jgs-edit-relaid-19', ['shrinecups', 'oranges', 'oranges2', 'shrinelamp-1', 'shrinelamp1', 'vase-1', 'vase1', 'flask', 'sutra']],
  // (the supplies where the owner's X -0.38, Z -0.095 meant in its own axes (item 26))
  ['jgs-edit-relaid-20', ['supplies']],
  // (the helmet back on its stand by the staff's door (item 66, the owner's: gone from it in their browser, a place kept for it from before
  // taking it elsewhere; on a fresh one it stood on the stand): what was kept for the helmet, its stand and their group dropped once)
  ['jgs-edit-relaid-21', ['kabuto', 'kabutostand', 'grp-kabuto']],
  // (the two under the round window (item 92, the owner's: the helmet gone again in their browser): what was kept for them dropped again)
  ['jgs-edit-relaid-22', ['kabuto', 'kabutostand', 'grp-kabuto']],
  // (the shrine's lamps where the owner set them made their defaults, what was kept for them reset (item 110, 2026-11-14))
  ['jgs-edit-relaid-23', ['shrinelamp-1', 'shrinelamp1']],
  // (and the vases (item 111))
  ['jgs-edit-relaid-24', ['vase-1', 'vase1']],
  ['jgs-edit-relaid-25', ['vase-1', 'vase1']],
  // (the sake barrel and the lantern where the owner set them made their defaults, what was kept for them reset (2026-11-15))
  ['jgs-edit-relaid-26', ['sake', 'lantern']],
  ['jgs-edit-relaid-27', ['shrinelamp-1', 'shrinelamp1']],
  ['jgs-edit-relaid-28', Array.from({ length: 8 }, (_, n) => [`chopsticks${n}`, `chopstickpair${n}`]).flat()],
  // (the side bar's four sets set along it as the long bar's are (item 198))
  ['jgs-edit-relaid-29', Array.from({ length: 4 }, (_, n) => [`chopsticks${n + 4}`, `chopstickpair${n + 4}`]).flat()],
  // (the helmet turned about to face the room and a quarter bigger, made its default: what was kept for it reset (item 212))
  ['jgs-edit-relaid-30', ['kabuto']],
  // (every place's chopsticks and rest where the owner put one set, made their defaults (item 282))
  ['jgs-edit-relaid-31', Array.from({ length: 8 }, (_, n) => [`chopsticks${n}`, `chopstickpair${n}`]).flat()],
  // (the shoe cupboard where the owner moved it on, made its default (item 291))
  ['jgs-edit-relaid-32', ['shoecab']],
  // (the way-in switches where the owner moved them on, made their defaults (item 298))
  ['jgs-edit-relaid-33', ['lightswitch-room', 'lightswitch-door']],
  // (the tissues and cleaning things where the owner moved them on, made their default (item 299))
  ['jgs-edit-relaid-34', ['supplies']],
  // (the till's two stools where the owner moved them, made their defaults (item 309))
  ['jgs-edit-relaid-35', ['till-stool-hi', 'till-stool-lo']],
  // (the waiting bench where the owner moved it, made its default (item 302))
  ['jgs-edit-relaid-36', ['bench']],
  // (the soy pots and wasabi hung on the lip, their bins under them (item 334): any hand-set place of the old ones let go)
  ['jgs-edit-relaid-37', ['condiments0-0', 'condiments0-1', 'condiments4-0', 'condiments4-1', 'tablebasket0-0', 'tablebasket0-1', 'tablebasket4-0', 'tablebasket4-1']],
  // (the drinks' stock moved into the stock room behind the side wall, the fridges set into the wall (items 430, 431, 2026-11-21): what was
  // held for them by hand let go, they stand where they're laid now)
  ['jgs-edit-relaid-38', ['crates', 'drinkfridge0', 'drinkfridge1']],
  // (the first waiting bench where the owner moved it on, made its default (item 463))
  ['jgs-edit-relaid-39', ['bench']],
  // (the willow where the owner moved it on, made its default (item 479))
  ['jgs-edit-relaid-40', ['willow']],
  // (the waiting benches brought out from the wall, made their default (item 487, item 462 done at last))
  ['jgs-edit-relaid-41', ['bench', 'bench2']],
  // (the drinks fridges out of the wall again, in front of its openings (item 515): what was held for them by hand let go)
  ['jgs-edit-relaid-42', ['drinkfridge0', 'drinkfridge1']],
  // (the vegetables' crates and basket and the omamori where the owner set them, made their defaults (items 524, 525): what was held for
  // them by hand let go, place, turn and size, as Reset would)
  ['jgs-edit-relaid-43', ['vegcrate', 'vegcrate2', 'vegbasket', 'till-omamori']],
  // (the bamboo basket by the hearth moved and made smaller, its new default (item 553): what was held for it by hand let go)
  ['jgs-edit-relaid-44', ['basket']],
  // (the cork board and its notes moved under the shrine's shelf (item 616, the owner's 「留言板移駕到紅框區。」): what was kept for them dropped once)
  ['jgs-edit-relaid-45', ['sign-cork', 'cork-thanks', 'cork-boss', 'cork-fish', 'cork-toast', 'cork-night', 'cork-crayon', 'cork-english', 'cork-bday', 'cork-saba', 'cork-stamps', 'cork-title']],
  // (the sake cups' glass stand forward on the shrine's shelf, its new default (item 611, the owner's 「清酒流理台Z:0.35 然後 Reset」): what was
  // kept for it dropped once)
  ['jgs-edit-relaid-46', ['shrinecups']],
  // (the umbrella stand in from the step to the genkan's corner by the shoe cupboard (item 700, the owner's 「傘架請放在鞋櫃旁」): what was kept
  // for it dropped once)
  ['jgs-edit-relaid-47', ['kasatate']],
  // (the door's bamboo up against the building's side (item 707, the owner's 「幫我貼齊」): what was kept for it dropped once)
  ['jgs-edit-relaid-48', ['doorbamboo']],
  // (and out to the street, its culms in front of the door's frame (item 728, the owner's 「竹往前，不被門吃掉」): dropped once more)
  ['jgs-edit-relaid-49', ['doorbamboo']],
  // (the tissues and cleaning things out from the wall (item 1013, the owner's 「衛生紙 Z: 0.4 然後 Reset。」), the store room's mat out to its
  // doorway's sill (item 1012, 「地毯往外移」): what was kept for them dropped once)
  ['jgs-edit-relaid-50', ['supplies', 'storemat']],
  // (and back along the wall, out from it as the owner set it (item 1021, 「調整候，Reset」): dropped once more)
  ['jgs-edit-relaid-51', ['supplies']],
  // (and into the stock room (item 852, the owner's 「移到倉庫去」): what was kept for it by the drinks fridges dropped once more)
  ['jgs-edit-relaid-52', ['supplies']],
  // (item 1046, the owner's 「?」 over the stock room's doorway mat seen from over the shop's back, a slanting triangle of it left: laid flat
  // as made it's whole from every side (tests/e2e/_storemat1046.mjs, near and far), so what's kept for it by hand had it turned off the
  // level, half of it under the floor, cut along the line where the two meet: dropped once, back to lying flat at its doorway)
  ['jgs-edit-relaid-53', ['storemat']],
  // (item 1048, the owner's 「門口的青竹改回第一版本」: the door's bamboo back where it first stood, beside the fish lantern: what was kept
  // for it (moved by hand where it stood since) dropped once)
  ['jgs-edit-relaid-54', ['doorbamboo']],
  // (item 1051: the palm scrubber moved between the dish basket and the soap dish: what was kept for it dropped once)
  ['jgs-edit-relaid-55', ['sink-scrub']],
  // (item 1074, the owner's 「然後 Reset」: the door's bamboo where the owner set it (X 0.334, Z 0.334) made its default: what was kept for it
  // dropped once, as Reset would)
  ['jgs-edit-relaid-56', ['doorbamboo']],
  // (item 1175, the owner's 「留言版與簽名版，放大 1.15 然後 Reset」: the cork board and the signed board drawn 1.15 times as big (wallPhotos'
  // SIGNS_GROW): what was kept for each of their pieces dropped once, as Reset would)
  ['jgs-edit-relaid-57', [...DEFAULT_GROUPS['grp-corkboard'].members, ...DEFAULT_GROUPS['grp-signboard'].members]],
  // (item 1188: the beauty scroll moved over the waiting bench, out from under the shrine's shelf: what was kept for it dropped once)
  ['jgs-edit-relaid-58', ['art-4.5_-2.43']],
  // (items 1200, 1202: the shrine's area and the photograph in their new places: what a browser kept for the photograph and the shrine's
  // pieces dropped once)
  ['jgs-edit-relaid-59', ['outingphoto', 'altar', 'altarfittings']],
  // (items 1205, 1206: the scroll, the photograph and the shrine's pieces on again, the cork board's: what was kept for each dropped once more)
  ['jgs-edit-relaid-60', ['outingphoto', 'altar', 'altarfittings', 'art-4.5_-2.43', ...DEFAULT_GROUPS['grp-corkboard'].members]],
  // (item 1207: the photograph moved on once more: what was kept for it dropped again)
  ['jgs-edit-relaid-61', ['outingphoto']],
  // (item 1206: the cork board's notes re-laid over the board grown to 69 by 38, five more among them)
  ['jgs-edit-relaid-62', [...DEFAULT_GROUPS['grp-corkboard'].members]],
  // (item 1215: the notes laid again with none over another: what was kept for each dropped once more (the board itself kept where it was)
  ['jgs-edit-relaid-63', DEFAULT_GROUPS['grp-corkboard'].members.filter((m) => m !== 'sign-cork')],
  // (item 1235, the owner's 「調整位置後 Reset」: the stock room's noren where the owner set it (Y -0.04) made its default: what was kept for it
  // dropped once, as Reset would)
  ['jgs-edit-relaid-64', ['storenoren']],
  // (item 1277, the owner's 「然後 Reset」: the two boards moved where his panel had them: what was kept for each of their pieces dropped once,
  // as Reset would)
  ['jgs-edit-relaid-65', [...DEFAULT_GROUPS['grp-corkboard'].members, ...DEFAULT_GROUPS['grp-signboard'].members]],
  // (item 1314, the owner's 「這些都移動後，然後 Reset」: five of the signed board's pieces where his panel had them (wallPhotos' WALL_PIECES):
  // what was kept for each dropped once, as Reset would)
  ['jgs-edit-relaid-66', ['sign-photo0', 'sign-photo1', 'sign-card3', 'sign-card4', 'sign-card5']],
  // (item 1316, the owner's 「然後Reset」 over the stone lantern's panel: where he had it made its place (entrance.tsx's STONE_LANTERN_AT): what
  // was kept for it dropped once, as Reset would)
  ['jgs-edit-relaid-70', ['stonelantern']],
  // (item 1323, the owner's 「然後Reset」 over the stone lantern's panel again (X -0.060, Z -0.060): where he had it made its place: what was kept
  // for it dropped once more)
  ['jgs-edit-relaid-71', ['stonelantern']],
  // (item 1344, the owner's 「移動後，然後 Reset」 over the stone lantern's panel (X -0.050, Z -0.050): about where he had it made its place (2 cm
  // short of it toward the steps, clear of them: entrance.tsx's STONE_LANTERN_AT): what was kept for it dropped once more)
  ['jgs-edit-relaid-72', ['stonelantern']],
  // (item 1353, the owner's 「位移後 Reset」 over the sake barrels' panel (X -0.030, Z 0.053): where he had them made their place (BASES): what
  // was kept for them dropped once)
  ['jgs-edit-relaid-73', ['sake']],
  // (item 1382, the owner's 「請將零錢盤移至平板後方」: the change tray put on the walnut stand before the tablet's back (BASES), turned with
  // its lettering to the customer: what was kept for it dropped once)
  ['jgs-edit-relaid-74', ['till-tray']],
  // (item 1499, the owner's 「然後Reset」 over the stone lantern's panel (X 0.050, Z 0.040): where he had it made its place (entrance.tsx's
  // STONE_LANTERN_AT): what was kept for it dropped once more)
  ['jgs-edit-relaid-75', ['stonelantern']],
  // (item 1515, the owner's 「1515鏡頭應該是這樣」: the free view's camera turned as their picture has it (app/camera's VIEWCAM_TURN): what was
  // kept for it dropped once)
  ['jgs-edit-relaid-76', ['viewcam-free']],
  // (item 1518, the owner's 「圓鏡應該是放在門外」「深度調整一下，塞一下」: the sake cups' glass stand 1.8 cm forward, the mirror stood between it and
  // the shrine's steps (altar.tsx's CUPS_SHIFT): what was kept for it dropped once, so it stands clear of the mirror)
  ['jgs-edit-relaid-77', ['shrinecups']],
  // (item 1590, the owner's 「燈籠都拿掉，除了魚燈改放中間，然後另外把魚加到門兩旁」: the fish lantern moved to the doorway's middle (its turn and size
  // its own now, no longer the piece's: lanterns.tsx's FISH_MID, FISH_K), the door's paper lanterns gone: what was kept for them dropped once)
  ['jgs-edit-relaid-78', ['fishlantern', 'chochin', 'chochin2', 'chochin-big']],
  // (items 1621, 1622, the owner's 「這拿掉，你誤會了」 and 「中間的魚燈籠打橫放」: the two either side of the doorway taken away, the middle one
  // hung level (made so: blender/fishlantern.py, no turn of its own any more): what was kept for the three dropped once)
  ['jgs-edit-relaid-79', ['fishlantern', 'fishlantern-l', 'fishlantern-r']],
  // (item 1649, the owner's 「電視大台一點」: the TV over the door made bigger and hung 3 cm higher (BASES), in the middle of the board between the
  // beam and the top rail: what was kept for it dropped once, so it isn't left where the smaller one was)
  ['jgs-edit-relaid-80', ['doortv']],
  // (item 1648: the round 焼魚 lantern back on the middle rafter, item 1713's red one hung from its foot (no bracket any more, its piece's origin
  // its ring), the fish on its own rafter beside them: what was kept for the two dropped once)
  ['jgs-edit-relaid-81', ['fishlantern', 'roundlantern']],
  // (item 1748, the owner's 「居酒屋燈籠拿掉，把魚換上去掛」: the red lantern taken away, the fish hung on the loop under the 焼魚 one in its
  // place (lanterns.tsx's FISH_FROM): what was kept for the fish lantern dropped once)
  ['jgs-edit-relaid-82', ['fishlantern', 'roundlantern']],
  // (item 1816, the owner's 「紙箱移到這位置」: the cats' cardboard box round by the foot of the building's side wall, turned to face out: what was
  // kept for it on the gravel dropped once)
  ['jgs-edit-relaid-83', ['catbox']],
  // (item 1815: the beauty scroll and the shrine changed places, the staff's door sliding over the wall between: what was kept for the scroll and
  // the shrine's shelf and what's on it dropped once)
  ['jgs-edit-relaid-84', ['art-4.5_-2.43', 'altar', 'altarfittings', 'staffdoor']],
  // (item 1808, the owner's 「紙杯架位移」: the paper cups' tube to the water dispenser's left (BASES): what was kept for it on its right dropped
  // once, not every piece's with it, as counting the three keys up would)
  ['jgs-edit-relaid-85', ['cuptube']],
  // (item 1820, the owner's 「不會有人這樣架…需擺整齊，箱子與籃子分開放」: the stock room laid out again, the water bottles' rack on the floor in
  // the near corner, the paper goods in the far one, the crates and cartons by kind between them: what was kept for the three dropped once)
  ['jgs-edit-relaid-86', ['crates', 'supplies', 'jugrack']],
  // (item 1878, the owner's 「飲水機再往前移，並移動插座，避免被廁所門撞到」: the water dispenser 10 cm further out from the wall, the cups' bin with
  // it: what was kept for the two, counted from where they stood, dropped once)
  ['jgs-edit-relaid-1878', ['waterdisp', 'cupbin']],
  // (item 1922, the owner's 「電風扇x調成0.35後，再Reset一次」: the wall's fan 0.35 on along the wall (DiningRoom's FAN_Z): what was kept for it dropped once)
  ['jgs-edit-relaid-1922', ['wallfan']],
  // (item 1976, the owner's 「將垃圾桶往後院移動」: the dumpster, the recycling bins and the food drum out in the yard behind the shop, the cartons and the
  // paper goods changed places by its new back door, three of the stock room's posters moved aside for it: what was kept for each, counted from where it
  // stood (the bins' out front), dropped once, not every piece's with it)
  [BINS_OUT, ['dumpster', 'recyclecart', 'fooddrum', 'crates', 'supplies', 'poster-nagisa', 'poster-kamome', 'poster-aozora']],
  // (item 1952, the owner's 「旁邊除了有米袋也有米桶」: the sacks laid out afresh round the rice bin: what was kept for the old ones dropped once)
  ['jgs-edit-relaid-1952', ['ricesacks', 'ricebin']],
  // (item 2021, the owner's 「米袋要這樣放(圖1)」: the sacks laid out as in his picture, the bin a little nearer the kitchen for them: what was kept for either dropped once)
  ['jgs-edit-relaid-2021', ['ricesacks', 'ricebin']],
  // (item 1965, the owner's 「座位看有沒有辦法騰出10個位置，座位要平均」: ten places where there were eight, each and the lamps between them somewhere else along the bar, the
  // side counter's numbered from 5 (from 4): what was kept for the pieces at the old places dropped once)
  ['jgs-edit-relaid-1965', ['stool', 'chopsticks', 'chopstickpair', 'soydish'].flatMap((k) => Array.from({ length: 10 }, (_, n) => `${k}${n}`))
    .concat(['condiments', 'tablebasket'].flatMap((k) => [0, 4, 5].flatMap((s) => [0, 1, 2, 3].map((j) => `${k}${s}-${j}`))),
      ['barlamp', 'sidelamp'].flatMap((k) => [0, 1, 2, 3].map((j) => `${k}${j}`)))],
  // (item 1967, the owner's 「很少有用掛的」: the sauces off the hung shelves and up on their trays on the lip's rail: what was kept for the shelves dropped once)
  ['jgs-edit-relaid-1967', [0, 5].flatMap((s) => [0, 1, 2, 3].map((j) => `condiments${s}-${j}`))],
  // (item 2012, the owner's 「手臂短短的是本遊戲的風格取向」: those trays down before the two places, the soy dishes at their plates' ends, a short arm away: what was kept for each where it was dropped once)
  ['jgs-edit-relaid-2012', [0, 5].flatMap((s) => [0, 1, 2, 3].map((j) => `condiments${s}-${j}`)).concat(Array.from({ length: 10 }, (_, n) => `soydish${n}`))],
  // (and the chopsticks before their plates, from the back of the bar's top)
  ['jgs-edit-relaid-2012-chops', ['chopsticks', 'chopstickpair', 'soydish'].flatMap((k) => Array.from({ length: 10 }, (_, n) => `${k}${n}`))],
  // (item 1964, the owner's 「元寶往左移，然後增加一疊menu，總共12份」: the ingot over by the money tree, the menus where it stood: what was kept for it there dropped once)
  ['jgs-edit-relaid-1964', ['till-ingot', 'till-menus']],
  // (item 2011, the owner's 「把側邊的紙箱與種菜區對調」: the cats' box out in the yard, the pots and the hose where it stood by the building's side: what was kept for each,
  // counted from where it stood, dropped once)
  ['jgs-edit-relaid-2011', ['catbox', 'yardpots', 'yardhose']],
  // (item 2025, the owner's 「然後酒台移去其它地方，大改沒關係但功能要保留」: the sake stand under the shrine, the printer and the rice's dish out of the wider hearth's way: what was
  // kept for each, counted from where it stood, dropped once)
  ['jgs-edit-relaid-2025', ['sakestand', 'orderprinter', 'ricedish']],
]
const relaidDue = RELAIDS.filter(([k]) => { try { return !localStorage.getItem(k) } catch { return false } })
const relaid = !relaidDue.length
const dropRelaid = (o: Record<string, V3>) => { for (const [, ids] of relaidDue) for (const id of ids) delete o[id]; return o }
const loadOffsets = () => {
  const o = dropRelaid(load(KEY))
  for (const [id, v] of Object.entries(SETTLED)) if (o[id]?.every((x, i) => Math.abs(x - v[i]) < 0.002)) delete o[id]
  for (const [id, d] of Object.entries(SETTLED_BY)) if (o[id] && Math.abs(Math.hypot(...o[id]) - d) < 0.01 && Math.abs(o[id][1]) < 0.002) delete o[id]
  return o
}
// (the fish lantern's quarter turn and 1.3 times its size, set by hand and made its piece's defaults (baseTurn, baseScale), were dropped from
// what a browser kept as they came up here; item 1590 has its turn and size its own (lanterns.tsx), and what was kept for it dropped once)
const loadScales = () => dropRelaid(load(KEY_S))
const loadRotations = () => dropRelaid(load(KEY_R))
// (written back at once, so the next load doesn't find them again)
if (!relaid) try {
  localStorage.setItem(KEY, JSON.stringify(dropRelaid(load(KEY))))
  localStorage.setItem(KEY_R, JSON.stringify(dropRelaid(load(KEY_R))))
  localStorage.setItem(KEY_S, JSON.stringify(dropRelaid(load(KEY_S))))
  // (and its pivot, if it was moved: turning about where it was put)
  localStorage.setItem(KEY_P, JSON.stringify(dropRelaid(load(KEY_P))))
  for (const [k] of relaidDue) localStorage.setItem(k, '1')
} catch { /* private window */ }
let state: State = { on: false, locked: false, tool: 'move', offsets: loadOffsets(), rotations: loadRotations(), scales: loadScales(), selected: null, groups: loadGroups(), picked: [],
  pivots: dropRelaid(load(KEY_P)), pivotMode: false, space: 'local', shade: 'lit', hidden: [], paths: (() => { try { return localStorage.getItem(KEY_PATHS) === '1' } catch { return false } })(),
  grid: (() => { try { return localStorage.getItem(KEY_GRID) !== '0' } catch { return true } })(),
  zones: (() => { try { const z = JSON.parse(localStorage.getItem(KEY_ZONES) ?? '[]'); return Array.isArray(z) ? z.filter((x) => typeof x === 'string' && x.startsWith('pathzone-')) : [] } catch { return [] } })(),
  vias: (() => { try { const v = JSON.parse(localStorage.getItem(KEY_VIAS) ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([, ids]) => Array.isArray(ids)).map(([k, ids]) => [k, (ids as unknown[]).filter((x): x is string => typeof x === 'string' && x.startsWith('pathvia-'))]).filter(([, ids]) => ids.length)) : {} } catch { return {} } })() }
const subs = new Set<() => void>()
/** what was selected last time round: a newly picked piece starts in its own (object) axes */
let lastSelected: string | null = null
/** the mode the dock was last shown for */
let dockOn = false
const emit = () => {
  if (state.selected !== lastSelected) {
    lastSelected = state.selected
    if (state.selected) state.space = 'local'
  }
  // (in edit mode the room's own pointing (lit things, name tags, the hand) is paused: what's lit now is put out)
  if (HOVER.paused !== state.on) { HOVER.paused = state.on; if (state.on) { glowOnly(null); setTip(null); POINTER_RESET() } }
  // (the dock follows the mode in and out: the character viewer kept minimised from before came back with no pill to bring it out (it
  // was only shown on pressing − or a pill), and the viewer seemed gone)
  if (dockOn !== state.on) { dockOn = state.on; showDock() }
  state = { ...state }; subs.forEach((f) => f()); panel()
}
/** (the cursor back to the arrow, wherever a hover had set it) */
const POINTER_RESET = () => { if (typeof document === 'undefined') return; document.body.style.cursor = ''; document.querySelectorAll('canvas').forEach((c) => { c.style.cursor = '' }) }
export const getEdit = () => state
export const useEdit = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => state)
/** told of every change to the edit state (the editor's frame, to work out a little later whether anything's unsaved) */
export const subscribeEdit = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
/**
 * A part of the edit state, as it changes (item 186, the owner's, 2026-11-16: "the editor's far too slow"): useEdit hands over the whole state,
 * and every piece and every piece's handles, the shop's whole page and the kitchen redrew with each step of a drag (27 frames a second while
 * one piece moved, a second in four on the main thread). `pick` returns a string, a number, a flag, or an object the state keeps as it is; the
 * caller redraws only when that changes
 */
export const useEditSel = <T,>(pick: (s: State) => T): T => useSyncExternalStore(subscribeEdit, () => pick(state))
/** the piece (or group) whose row in the list the pointer is over: lit in the scene as it would be pointed at there (each piece listens for its own
 * yes or no, so only the one or two that change are drawn again) */
let listHot: string | null = null
const hotSubs = new Set<() => void>()
export function setListHot(id: string | null) { if (listHot === id) return; listHot = id; hotSubs.forEach((f) => f()) }
const hotSub = (f: () => void) => { hotSubs.add(f); return () => { hotSubs.delete(f) } }
export const useListHot = (id: string) =>
  useSyncExternalStore(hotSub, () => !!listHot && (listHot === id || (listHot in state.groups && within(state.groups, id, listHot))))
/**
 * Where each piece stands to begin with: the places the owner has settled on by hand (as X, Y, Z in the piece's parent's own units). The
 * offset shown and typed in edit mode is from here, so every piece starts at 0, 0, 0, its own centre.
 */
export const BASES: Record<string, V3> = {
  // (item 1808, the owner's 「紙杯架位移」, an arrow from the water dispenser's right to its left: the paper cups' tube along the wall to midway
  // between the bottle's side and the drinks fridge's, over the bin for them: 0.925 of the dispenser's metres from where it was, 0.694 of
  // the room's)
  cuptube: [0, 0, -0.69375],
  // (item 1051, the owner's 「紅方框位移」, an arrow from the palm scrubber at the counter's far corner to between the dish basket's corner
  // and the soap dish: there, on the counter strip before the basin (picked on the counter from over the sink, tests/e2e/_sinkpick1051.mjs))
  'sink-scrub': [0.5197, 0, 0.5108],
  // (item 1562: the cassette torch, lying on the cook table's top to the left of the owner's notch, in the strip between the seasonings'
  // rack's back and the big cutting board's front, along the table, its can by the notch and its wand's mouth toward the basket (kitchen/torch;
  // the fire's frame: its middle 0.953 along to his left, 1.0385 out: 2.7 cm clear of the notch's edge, the basket's rim, the rack and the
  // board, tests/e2e/_torch1562c.mjs outside git); its foot 1.5 mm over the top)
  torch: [-0.1589, 0.0015, 1.4005],
  // (item 1732: the owner's tongs' rest, on the cook table to the right of his notch, in the bare strip between the plating platter and the
  // fire's side (the fire's frame: 1.015 along from his place, 0.76 in toward the fire), the tongs on it along the table, their grip toward
  // him (staff/bossTongs): its back end 0.75 along, 7 cm past the notch's edge; 11 cm clear of the platter, 9 of the seasonings' rack
  // (tests/e2e/_tongspick1732.mjs outside git))
  tongsrest: [1.422, 0, 0.297],
  // (every place's chopsticks and their rest along the bar together (item 157, the owner's, 2026-11-15: Z 0.3125 in the chopsticks' own frame,
  // the rest going with them): along the bar at both bars, each set 0.40 beside its place and away from the corner, the long bar's toward
  // its door, the side bar's toward its gate (item 198, the owner's: 「客人桌檯的規畫有夠隨便」: the side bar's were put along its z, which there
  // runs across the bar: its four sets 0.31 deeper than the long bar's, the two bars set two ways; and along it the same way as the long
  // bar's, the corner place's set went off the bar's end, its place 0.19 from it)
  // (and every place's set moved where the owner put one (item 282, the owner's, 2026-11-17: 「每組筷子跟筷架幫我移到這位置」, X -0.325, Z 0.325
  // from the long bar's 0.3125): across its place's middle, at the back of the bar's top before the cook's ledge, both bars alike)
  // (item 2012, the owner's 「手臂短短的是本遊戲的風格取向」: back there they were a hand and a half further off than a short arm goes, a customer half over the bar for them; across the place's middle as he
  // had them, and before the plate, where a set's laid: placeSetting's `chop`. His own place for them again: 0.325 for the 0)
  ...Object.fromEntries(GRILL_SEATS.map((_, n) => [[`chopsticks${n}`, [-0.0125, 0, 0]], [`chopstickpair${n}`, [-0.0125, 0, 0]]]).flat()) as Record<string, V3>,
  // (the helmet's stand and the helmet on it moved along the wall from beside the staff's door to under the round window's left half, just
  // left of the lucky cats' red stand, 4 cm clear of it (item 92, the owner's, 2026-11-14, its arrow's end): 2.83 m along the wall, measured;
  // both their parents count two to one)
  kabutostand: [0, 0, 1.413],
  kabuto: [0, 0, 1.413],
  // (the bamboo basket by the hearth moved where the owner asked (item 553, the owner's 「幫我把它位移至 Z: 0.777，然後縮小一些」): the panel's
  // Z 0.777 in the room's axes (fromRoom), off the fire's frame where its rim stood against it; its size Roasting's BASKET_SIZE)
  basket: [0.4575, 0, 0.6281],
  // (the shrine's oranges and its cups' stand set by hand at X 0.027 and X 0.050 in the room's frame)
  // (the sutra moved Z -0.030 and both vases X 0.07 along their own axes (the shelf's: X back toward the wall, Z along it), as the owner set them)
  // (and then, the owner's, 2026-11-13, each as the panel reads it (its own axes: X along the shelf, Z out from the wall), then all reset:
  // 清酒杯與琉璃台 X 0.115; 三方（橘子） X 0.025 Z -0.080; 三方（糯米糰子） X 0.080 Z -0.140; 神前廊燈（左） X -0.03 Z -0.03; 神前廊燈（右）
  // X 0.03 Z -0.03; both vases Z -0.03; 御神酒壺 X 0.0425 Z -0.15; 經書 X 0.035 Z -0.142; taken into the shelf's own units (its frame
  // turned -90°: the panel's X its Z, the panel's Z its -X), added to where each stood)
  oranges: [0.0275 + 0.08, 0, 0.025],
  oranges2: [0.14, 0, 0.08],
  // (and forward off the shrine's door steps as seen from the room (item 611, the owner's 「清酒流理台Z:0.35 然後 Reset」: the panel's Z out from
  // the wall, read as 0.035, as 0.35 would have it 0.32 clear of the shelf's front in mid-air; the tray's front 5.9 cm in from the shelf's edge,
  // its back 10 cm before the shrine's front; the panel's Z its -X))
  shrinecups: [0.0502 - 0.035, 0, 0.115],
  // (each 2 cm in toward the middle and 2 cm down, as the owner set them in the room's frame (item 110, 2026-11-14: left X 0.02, Y -0.02; right
  // X -0.02, Y -0.02), taken into their parents' (turned -90°: fromRoom))
  // (the owner's, 2026-11-15: both up 0.02, then reset)
  'shrinelamp-1': [0.03, 0, -0.01],
  shrinelamp1: [0.03, 0, 0.01],
  flask: [0.15, 0, 0.0425],
  sutra: [0.142, 0, -0.03 + 0.035],
  // (each 4 cm in toward the middle as the owner set them in the room's frame (item 111, 2026-11-14: left X 0.04, right X -0.04), taken into
  // their parents' (turned -90°))
  // (and 1.5 cm more with the shorter table (item 119))
  'vase-1': [0.07 + 0.03, 0, 0.055],
  vase1: [0.07 + 0.03, 0, -0.055],
  // (the picture by the men's toilet: 3 cm along the wall from its door's frame, which its right edge ran 1 cm into (clips.mjs, the owner's
  // item 44); in the wall's own frame (z along it))
  'art-2.2_0.92': [0, 0, -0.03],
  // (item 1188: the beauty scroll moved out from under the shrine's shelf (its group's panel X -8.15 now: the shelf ran over the scroll's top
  // half, the round window close on its other side, the photograph and the staff's door's panel on this) to the bare plaster over the second
  // waiting bench, its middle over the bench's (2.41 along the wall toward the door, in the wall's own frame; as high as it was)
  // (and 2.15 back along it (item 1205, the owner's panel X -2.150 for it, 「然後也Reset」): to the plaster the shrine left (item 1200), between
  // the shrine and the helmet)
  // (item 1815: and where the shrine was, its middle there, 0.8275 back; its string's nail just under the staff's door's rail, 5.5 cm down: flat on
  // the plaster, the door's panel slides open over it)
  'art-4.5_-2.43': [0, -0.055, -0.5675],
  // (items 1200 and 1202, the owner's: the photograph moved with its area (小神龕區, X -1.15 and Y -0.325 in the room's axes) and on by itself
  // (its panel X 4.60, 「然後也Reset」): in the wall's own frame (z along it, the room's X; its units half the room's), 4.6 - 0.575 along the
  // wall and 0.1625 down; and with its area's X -0.08 more (item 1205), 0.04 back; then by itself X 0.5, Y 0.1 more (item 1207, his panel
  // after that Reset): 0.5 on along the wall, 0.1 up)
  outingphoto: [0, -0.0625, 4.485],
  gate1: [0, 0, 0.16],
  gate0: [0, 0, 0.17],
  // (the owner's settled spot: moved by [0.2, 0.19, 0.47] in the room's frame from [-1.508, 0, 1.974], taken into this parent's own units)
  // (moved on by [0, 0, 0.341] in the room's frame, taken into this parent's units)
  // (no lift: sized about its foot it stands on the dais (Movable's ground); the 0.19 made up for its sinking when it was sized about its middle)
  freezer: [-0.9694, 0, 1.3355],
  // (moved on by X 0.215 in the room's frame, taken into this parent's units)
  // (moved by the owner X -0.465, Z -0.367 (its object frame was the world's then), made so; then Z -0.45 in the panel (item 479, the owner's,
  // 2026-11-21: 「柳樹 Z: -0.45 然後 Reset」: its own axes, turned 1.4 from its parent's), toward the barrel, clear of the floor the boss's
  // bedding goes down on (item 480), into its parent's units)
  willow: [0.2534 - 0.465 - 0.4435, 0, 0.0272 - 0.367 - 0.0765],
  // (the speaker set at X -0.285 Y 0.518 Z 0.169, in the room's frame: back in its corner (the owner's); the red lantern raised 0.25)
  // (then on 0.05 along its own width, as the owner set it (2026-11-12): [0.0039, 0, -0.0247] in this parent's units)
  speaker: [0.3083, 0.518, 0.1062],
  // (the tissues and cleaning things: the owner's X -0.38, Z -0.095 (2026-11-12: first X -0.2, then -0.38) were taken as the world's axes
  // (turned 2.512), and it went 0.3 into the men's door's way and 11 cm into the wall: its door slid through its cartons (clips.mjs, item
  // 26). As the panel reads them on selecting it (its own axes: X along the wall, away from the door; Z out from the wall; -Z, X here) the
  // X would take it 37 cm into the drinks fridge beside it, as the shop's laid out to begin with, and the Z back against the wall, where
  // the door's panel slides along behind it, out on its track 8-11 cm off the wall: it stands in the gap between the fridge and the
  // door, 1 cm off the fridge, as far back as clears the panel's track by 1.5 cm)
  // (and X -0.19 in the panel (the owner's, 2026-11-17, item 299: 「衛生紙與清潔用品 X: -0.19，然後 Reset」): 19 cm along the wall away from the
  // fridge, toward the door (the panel's X along the wall, away from the door, as above; read the other way (its parent's -z), it went 19 cm
  // into the fridge's shelves, 1 cm off them as it stood: clips.mjs))
  // (and Z 0.4 in the panel (item 1013, the owner's 「衛生紙 Z: 0.4 然後 Reset。」), first taken as this parent's X: it went 40 cm along the
  // wall instead, its cartons into the men's toilet's door head (clips.mjs). The owner put it right by hand (item 1021, 「調整候，Reset」: X -0.4,
  // Z 0.4 in the panel, its own axes this parent's as it stands now (measured: this parent's +z took it along its own +Z)): back along the
  // wall, and 40 cm out from it)
  // (all of that by the drinks fridges: moved into the stock room (item 852, the owner's 「移到倉庫去」), its place there worked out where it's
  // drawn (DiningRoom's supplies), nothing more here)
  supplies: [0, 0, 0],
  // (then X -0.2, Z 0.16 as the owner set it in the panel's object axes (2026-11-15), taken into the parent's (turned 20.25°))
  // (item 1353, the owner's 「位移後 Reset」 over its panel: then X -0.030, Z 0.053 in the room's axes (位置（W）), taken into the parent's (turned
  // 36.07° from them): [0.007, 0, 0.0605] on; what a browser kept for it dropped once (jgs-edit-relaid-73))
  sake: [-0.0413, 0, 0.3978],
  // (the charcoal basket: moved by [0.273, 0.125, 0.082] in the room's frame, taken into the parent's units; its 1.75 size and 44° turn are Decor's)
  crate: [-0.0941, 0.125, -0.2691],
  // (the lantern: moved by [-0.083, 0, -0.651] in the room's frame, taken into this parent's units; its 12° turn is Decor's)
  // (then X -0.65 as the owner set it in the panel's object axes (2026-11-15), taken into the parent's (turned 10.92°))
  lantern: [-1.1162, 0, 0.5728],
  // (the dish rack: moved by [-0.871, 0, -2.135] in the room's frame, taken into this parent's units; its 1.03 size is Decor's)
  platerack: [-1.2158, 0, 1.9593],
  // (the second of the two low racks: where the first is set, beside it)
  platerack2: [-1.2158, 0, 1.9593],
  // (the till's things, where the owner set them in the edit panel (the room's frame: register X 0.025 Z 0.28, tablet Z -0.641, pens X 0.159
  // Z 0.512, printer X 0.03, bell X 0.286, cat X 0.06 Z -0.014), taken into each one's parent's own units; the tablet, pens, printer and
  // card reader raised 0.15 onto the hinoki stand)
  'till-register': [0.2116, 0, -0.1851],
  'till-ipad': [-0.5181, 0.15, 0.3774],
  'till-pens': [0.3202, 0.15, -0.43],
  // (on the mat beside the pen cup, as the pens are)
  // (where the owner set it by hand (item 525, the owner's 「御守也是」: X 0.020, Y 0.002, Z 0.106 in its own axes, turned -114: its
  // baseTurn), taken into its parent's units; 4 mm more along each of x and z: its baseTurn's about its middle as made, the hand's about
  // its middle as it stood, 1.1 cm apart in the world (measured against the owner's readings put in by hand))
  'till-omamori': [0.2084, 0.152, -0.4296],
  // (the two crates of vegetables and the basket where the owner set them by hand (item 524, the owner's 「蔬菜木箱、根箱木箱、蔬菜提籃 皆有做
  // 變動，然後再Reset」: the crate X -0.140 Z -0.355, the root crate X -0.130 Z -0.186 turned -9, the basket X 0.028 Z -0.252 turned 26, in
  // their own axes as they were turned), taken into their parent's units; their turns and sizes Decor's VEG_AT)
  vegcrate: [-0.1915, 0, 0.3301],
  vegcrate2: [-0.1144, 0, 0.196],
  vegbasket: [-0.1725, 0, 0.1858],
  'till-printer': [-0.0059, 0.15, -0.008],
  'till-card': [0, 0.15, 0],
  // (the bell moved on by X 0.012 Z -0.031, the printer by X -0.02, in the room's frame)
  'till-bell': [-0.2005, 0, -0.2226],
  'till-cat': [-0.0466, 0, -0.0403],
  // (item 1382, the owner's 「請將零錢盤移至平板後方」 with his picture's ring on the stand: on the walnut stand, its middle at x -0.479 z
  // -0.085 in the till's frame: 3.4 cm clear of the card reader and of the omamori, 1.5 cm in from the stand's front edge, 6.5 cm before the
  // tablet's foot (tests/e2e/_standgeo1382.mjs); raised onto it with its feet 0.3 mm over its top (at 0.15, as the card reader is, they went
  // 1.6 mm into it); it was at the till's bell end, in the partition's opening, at [-0.2353, 0, 0.6064])
  'till-tray': [0.0098, 0.1519, 0.3516],
  // (the free view's camera: moved X -0.45 along its own axes (object space), taken into its parent's (the world's) units; its turn is
  // app/camera's VIEWCAM_TURN)
  'viewcam-free': [0.0478, 0, 0.4475],
  // (the waiting bench moved X 0.115 (item 302, the owner's, 2026-11-17: 「候位長凳 X: 0.115 然後Reset」), then X -0.21 (item 463, the owner's,
  // 2026-11-21: 「候位長凳第一張 位置X: -0.21 然後 Reset」, along the wall toward the second): its panel axes turned 36.1 from its parent's (the
  // room's), into its parent's units)
  // (and out from the wall as the second is, item 487: the two in one line along it, those sat on it off the wall)
  bench: [-0.0238, 0, 0.1287],
  // (the second waiting bench out from the wall Z 0.09 (item 462, the owner's, 2026-11-21: 「你的候位長鄧 Z: 0.9 位移，並 Reset」, not done then;
  // the owner again, item 487: 「你的椅子還未改」「位置」): Z 0.9 as written put it on the first counter's stools (its places at lay -0.63, the
  // stools' at -0.58, the third stool within it: tests/e2e/_bench487.mjs), so 0.09, a tenth: out of the wall, those sat on it with their
  // backs 2.2 cm clear of the wall's line (they were 6.8 cm into it), its front 4.8 cm clear of those walking the aisle; its panel axes
  // turned 36.1 from its parent's, into its parent's units (the panel's own numbers: tests/e2e/_panelmove.mjs)
  bench2: [0.053, 0, 0.0727],
  // (the till's two stools moved X 0.25 together (item 309, the owner's, 2026-11-18: 「收銀機前的兩個凳子都幫我調整位置 X:0.25 然後 Reset」): the
  // high one's panel axes (its own, turned 36.1 from its parent's, as the room's are), into their parent's units; the same for both, as they
  // go when picked together)
  'till-stool-hi': [0.202, 0, -0.147],
  'till-stool-lo': [0.202, 0, -0.147],
  // (the shoe cupboard moved 0.5 along the wall toward the door (the owner's, 2026-11-11), taken into its parent's units; and X -0.1 in the
  // panel (its own axes, and the room's, turned -90 from its parent's: -0.1 on its parent's z) (item 291, the owner's, 2026-11-17))
  shoecab: [0, 0, 0.15],
  // (item 1235, the owner's 「調整位置後 Reset」, the panel on 倉庫門簾 at Y -0.04: the stock room's noren, its rod with it, 4 cm lower)
  storenoren: [0, -0.04, 0],
  // (item 1598, the owner's 「這邊塞一台電視」: the TV's bracket on the shop front's board inside (its face at z 0.215 in the way in's frame), over
  // the middle of the noren; its middle 2.12 up, its foot 11 cm over the beam's top, its top under the frame's top rail (tests/e2e/_tv1598box.mjs))
  // (item 1649, the owner's 「電視大台一點」: the set 1.46 times as big (blender/doortv.py), its bracket 3 cm higher: the panel's middle in the
  // middle of the board between the beam's top (1.819) and the top rail's foot (2.439), 3.5 cm clear of each (doortv.py's FIELD, HANG_Y))
  doortv: [-0.12, 2.19, 0.215],
}
export const isGroup = (id: string | null) => !!id && id in state.groups
/** the group a piece (or a group) is in, if any: the one holding it directly (that one may be in a view's area in its turn) */
export const groupOf = (piece: string): string | null => parentOf(state.groups, piece)
/** whether a piece is the selected one, or in the selected group (however deep) */
export const isPicked = (piece: string) => state.selected === piece || (isGroup(state.selected) && within(state.groups, piece, state.selected!))
/** a group that keeps things together in the list rather than making one thing of them (a view's area, the stools along the bars): a click in
 * the room picks the piece in it, not it */
const isGathering = (gid: string) => isArea(gid) || !!DEFAULT_GROUPS[gid]?.spans
/** what a click on a piece in the scene picks: the group it's in, as one (the till and all on it), but not a view's whole area or the like (that's
 * picked from the list, or its tag); or the piece alone */
export const clickPick = (piece: string) => chainOf(state.groups, piece).find((g) => !isGathering(g)) ?? piece
export const offsetOf = (id: string): V3 => state.groups[id] ? state.groups[id].t : state.offsets[id] ?? [0, 0, 0]
/** where the piece is: its settled place, and what's been moved by hand from it */
export const positionOf = (id: string): V3 => {
  const b = BASES[id] ?? [0, 0, 0], o = offsetOf(id)
  return [b[0] + o[0], b[1] + o[1], b[2] + o[2]]
}
/** where a piece's pivot is moved to from its middle (its own frame) */
export const pivotOf = (id: string): V3 => state.pivots[id] ?? [0, 0, 0]
/**
 * What hangs or is fixed to a wall, whose pivot stays at its middle: the lamps and lanterns, the noren, the switches and signs and pictures, the
 * speaker, the shrine's shelf on its brackets, the knives on the table's front, the cork board's notes (item 1925: left out of here, each had a floor's
 * contact shade at its foot, a dark line out to both sides of it), what's on the toilets' walls, the views' cameras. Everything
 * else stands on something (the floor, a table, a shelf) and has its pivot at the middle of its foot (the owner's, 2026-11-10: the handles
 * sat half way up each piece; a chair's, a counter's, a fridge's, a vase's, a sack's at the middle of its base, as Maya's are set): turned
 * about it, it turns where it stands; sized about it, it grows up from where it stands and doesn't sink into it. A new piece that hangs goes on here.
 */
export const HANGS = /^(barlamp|sidelamp|hearthlamp$|hoodcord$|fishlantern|roundlantern$|noren$|storenoren$|facade$|menutags$|outingphoto$|wallfan$|wallsigns$|catclock$|digiclock$|specialstrip$|speaker$|exitsign$|lightswitch|wcswitch$|art-|knives$|altar$|viewcam-|sign-|cork-|poster-|doorcam$|binflood$|storetv$|doortv$|clothhooks$|till-keyring$|elecmeter$|gasmeter$|cuptube$|jugrack$)|^wc2-[mf]-(lamp|noren|doornoren|dryer|towelbox|remote|paper|oto|pads)/
// (each piece and each group whose pivot has been brought down to its foot, once: what was saved for it made up for then, so nothing moved)
const KEY_FOOT = 'jgs-edit-foot-1'
const KEY_GFOOT = 'jgs-edit-group-foot-2'
const footSets = (key: string) => { try { return new Set<string>(JSON.parse(localStorage.getItem(key) ?? '[]')) } catch { return new Set<string>() } }
// (and each piece whose pivot was brought across to the middle of the box it's drawn with (KEY_FOOTXZ), and each whose kept turn was taken
// into the room's axes (KEY_ROOM): once each, as the foot was)
const KEY_FOOTXZ = 'jgs-edit-foot-xz-1'
const KEY_ROOM = 'jgs-edit-room-axes-1'
// (and each group whose pivot was put at a box's middle by hand (AABB, OBB): kept where it was put; every other group's is brought to its
// pieces' feet again each time edit mode opens (refootGroups, item 698))
const KEY_GHAND = 'jgs-edit-group-pivot-hand-1'
const footDone = footSets(KEY_FOOT), groupFootDone = footSets(KEY_GFOOT), footXzDone = footSets(KEY_FOOTXZ), roomDone = footSets(KEY_ROOM), groupPivotByHand = footSets(KEY_GHAND)
const keepFeet = () => { try { localStorage.setItem(KEY_FOOT, JSON.stringify([...footDone])); localStorage.setItem(KEY_GFOOT, JSON.stringify([...groupFootDone])); localStorage.setItem(KEY_FOOTXZ, JSON.stringify([...footXzDone])); localStorage.setItem(KEY_ROOM, JSON.stringify([...roomDone])); localStorage.setItem(KEY_GHAND, JSON.stringify([...groupPivotByHand])) } catch { /* storage blocked */ } }
export const footSettled = (id: string) => footDone.has(id)
export const footXzSettled = (id: string) => footXzDone.has(id)
/**
 * A piece's pivot brought across (by `d`, in its own frame, level) from the middle of a box squared to the room to the middle of the box it's
 * drawn with (squared to its own axes, as the yellow box in developer mode is), once: as settleFoot does it, so nothing moves (the owner's,
 * 2026-11-12: every piece's handles at its middle; a turned piece's, the willow's or the speaker's, stood off its box)
 */
export function settleFootXz(id: string, d: V3, shift: V3) {
  if (footXzDone.has(id)) return
  footXzDone.add(id)
  const pv = state.pivots[id]
  if (pv) state.pivots = { ...state.pivots, [id]: [pv[0] - d[0], pv[1] - d[1], pv[2] - d[2]] }
  if (shift.some((v) => Math.abs(v) > 1e-7)) {
    const o = state.offsets[id] ?? [0, 0, 0]
    state.offsets = { ...state.offsets, [id]: [o[0] + shift[0], o[1] + shift[1], o[2] + shift[2]] }
  }
  keepFeet()
  if (pv || shift.some((v) => Math.abs(v) > 1e-7)) { save(); emit() }
}
/**
 * A piece's kept turn taken into the room's axes, once (`into`: its turn as it was kept, about the world's axes, as the same turn about the
 * room's; null when it's about the vertical alone, the same in both): the editor's world axes became the room's (2026-11-12), and a tilt
 * kept from before (a view's camera looking down) would have tipped another way
 */
export function settleRoomTurn(id: string, into: (r: V3) => V3 | null) {
  if (roomDone.has(id)) return
  roomDone.add(id)
  keepFeet()
  // (item 1515: only a turn kept from before; one with none kept stands as made, its made turn (baseTurn) in the room's axes as written. The
  // free view's camera, the one piece made tilted, had its made turn taken across as if kept, in a browser new to it: there it looked 2.4°
  // off the way it was set, and the way the owner's own did)
  const kept = state.rotations[id]
  if (!kept) return
  const r = into(kept)
  if (!r) return
  state.rotations = { ...state.rotations, [id]: r }
  save(); emit()
}
/**
 * A standing piece's pivot brought down from its middle to its foot (by `d`, in its own frame), once: a pivot moved by hand (D) kept where it
 * was put (counted from the foot now); and `shift` added to its place, what was saved for it turned or sized about its middle made up for
 * (Movable works it out), so nothing moves
 */
export function settleFoot(id: string, d: V3, shift: V3) {
  if (footDone.has(id)) return
  footDone.add(id)
  const pv = state.pivots[id]
  if (pv) state.pivots = { ...state.pivots, [id]: [pv[0] - d[0], pv[1] - d[1], pv[2] - d[2]] }
  if (shift.some((v) => Math.abs(v) > 1e-7)) {
    const o = state.offsets[id] ?? [0, 0, 0]
    state.offsets = { ...state.offsets, [id]: [o[0] + shift[0], o[1] + shift[1], o[2] + shift[2]] }
  }
  keepFeet()
  if (pv || shift.some((v) => Math.abs(v) > 1e-7)) { save(); emit() }
}
/**
 * Each group's pivot brought to the middle of its pieces' foot as a piece's is (the middle of all their boxes, squared to the room, at their
 * lowest foot's height; before, the middle across stayed where it was made, and a group with a place of its own had its handles metres off
 * it: the owner's, 2026-11-12), once for each, its own move made up for, so nothing moves; a group with a piece not yet measured waits
 */
export function settleGroupFeet() {
  let changed = false, moved = false
  for (const [gid, g] of Object.entries(state.groups)) {
    if (groupFootDone.has(gid) || unsettled.has(gid)) continue
    // (its pieces' boxes, every corner, in the group's own frame: the middle of all of them squared to the room, at their lowest foot)
    const boxes = leavesOf(state.groups, gid).map((m) => registry.get(m)?.corners?.() ?? null)
    // (not till every piece in it has something drawn to measure (item 213: the rice sacks all put away, no rice in stock, measured nothing,
    // and the group's pivot and move came out not numbers, saved so: drawn nowhere and everywhere, it took every click in the editor))
    if (!boxes.length || boxes.some((v) => !v || !v.length)) continue
    const pts = (boxes as V3[][]).flat().map((v) => intoGroup(gid, v))
    if (pts.some((v) => !v.every(Number.isFinite))) continue
    const ra = ROOM_TURN * Math.PI / 180, ax = Math.cos(ra), az = -Math.sin(ra)
    let u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity, y = Infinity
    for (const v of pts) {
      const u = v[0] * ax + v[2] * az, w = -v[0] * az + v[2] * ax
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); w0 = Math.min(w0, w); w1 = Math.max(w1, w); y = Math.min(y, v[1])
    }
    const um = (u0 + u1) / 2, wm = (w0 + w1) / 2
    const at: V3 = [um * ax - wm * az, y, um * az + wm * ax]
    if (!at.every(Number.isFinite)) continue
    const d: V3 = [at[0] - g.pivot[0], at[1] - g.pivot[1], at[2] - g.pivot[2]]
    groupFootDone.add(gid)
    changed = true
    // (already there, within a tenth of a millimetre: left as it is, nothing written)
    if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) < 1e-4) continue
    // (turned and sized about the old pivot, now about the new: the difference made up for in its move)
    const ad = applyGroup({ ...g, pivot: [0, 0, 0], t: [0, 0, 0] }, d)
    state.groups = { ...state.groups, [gid]: { ...g, pivot: at, t: [g.t[0] + ad[0] - d[0], g.t[1] + ad[1] - d[1], g.t[2] + ad[2] - d[2]] } }
    moved = true
  }
  if (changed) keepFeet()
  if (moved) { save(); emit() }
}
/**
 * Every group's pivot brought to its pieces' feet's middle again (item 698, the owner's, 2026-11-25: 「檢查所有中心點有無歸位」): it was found
 * once, the first time a browser opened edit mode, and kept; a default place moved since (「X…然後 Reset」, written into BASES) left a group's
 * pivot where its pieces had been (the plate racks' group 0.30 m off its racks with one of them moved 0.6). Each time edit mode opens, as
 * settleGroupFeet does it (its move made up for, nothing drawn moves); not a group whose pivot was put at a box's middle by hand (AABB, OBB)
 */
function refootGroups() {
  for (const gid of Object.keys(state.groups)) if (!groupPivotByHand.has(gid)) groupFootDone.delete(gid)
  settleGroupFeet()
}
/** the pivot moved to v, and the piece's place moved by `shift` with it (so the piece itself stays where it is, turned or sized as it is) */
export function setPivot(id: string, v: V3, shift: V3 = [0, 0, 0]) {
  state.pivots = { ...state.pivots, [id]: v }
  const o = state.offsets[id] ?? [0, 0, 0]
  state.offsets = { ...state.offsets, [id]: [o[0] + shift[0], o[1] + shift[1], o[2] + shift[2]] }
  emit()
}
/**
 * The pivot put at the middle of a box round it (the owner's, 2026-11-13, item 70: "AABB, OBB to reset the pivot, for editing"): the box
 * squared to the shop (AABB) or along the piece's own way (OBB), at its middle in height too; the piece not moved. A piece does it itself
 * (Movable registers how: its own frame, its own turn and size); a group here, over all its pieces' boxes
 */
/** (and 'foot': back where it began, its foot's middle (a hung one's, its middle): the pivot a browser kept from before put right (item 307)) */
export type PivotKind = 'aabb' | 'obb' | 'foot'
// (kept through a hot update while the game's being worked on (game/system/hotKeep, item 1751): each piece's way, registered with the copy
// before, was missing from a fresh copy's empty one, and the pivot buttons did nothing till the page was reloaded)
const pivotResets = keep(import.meta.hot, 'pivotResets', new Map<string, (kind: PivotKind) => void>())
export const registerPivotReset = (id: string, f: (kind: PivotKind) => void) => { pivotResets.set(id, f); return () => { pivotResets.delete(id) } }
export function resetPivot(kind: PivotKind) {
  const id = state.selected
  if (!id) { toast(T().pivotNone); return }
  beginChange()
  const g = state.groups[id]
  if (g && kind === 'foot') {
    // (a group's: at its pieces' feet's middle again, as every group's is when it's made (settleGroupFeet), its move made up for)
    groupFootDone.delete(id)
    groupPivotByHand.delete(id)
    settleGroupFeet()
  } else if (g) {
    const boxes = leavesOf(state.groups, id).map((m) => registry.get(m)?.corners?.() ?? null).filter((v): v is V3[] => !!v && v.length > 0)
    if (!boxes.length) return
    const world = boxes.flat()
    const ra = ROOM_TURN * Math.PI / 180, ax = Math.cos(ra), az = -Math.sin(ra)
    // (the middle of points squared to the room's axes in whatever frame they're in: across, and half way up)
    const mid = (pts: V3[]): V3 => {
      let u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity, y0 = Infinity, y1 = -Infinity
      for (const v of pts) {
        const u = v[0] * ax + v[2] * az, w = -v[0] * az + v[2] * ax
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); w0 = Math.min(w0, w); w1 = Math.max(w1, w); y0 = Math.min(y0, v[1]); y1 = Math.max(y1, v[1])
      }
      const um = (u0 + u1) / 2, wm = (w0 + w1) / 2
      return [um * ax - wm * az, (y0 + y1) / 2, um * az + wm * ax]
    }
    // (OBB: squared to the group's own axes (its pieces taken into its frame, its turn undone); AABB: squared to the shop's in the world, then
    // taken into the group's frame)
    const at = kind === 'obb' ? mid(world.map((v) => intoGroup(id, v))) : intoGroup(id, mid(world))
    const d: V3 = [at[0] - g.pivot[0], at[1] - g.pivot[1], at[2] - g.pivot[2]]
    const ad = applyGroup({ ...g, pivot: [0, 0, 0], t: [0, 0, 0] }, d)
    state.groups = { ...state.groups, [id]: { ...g, pivot: at, t: [g.t[0] + ad[0] - d[0], g.t[1] + ad[1] - d[1], g.t[2] + ad[2] - d[2]] } }
    groupFootDone.add(id)
    // (put there by hand: kept there, not brought back to its feet when edit mode opens again (item 698))
    groupPivotByHand.add(id)
    keepFeet()
  } else pivotResets.get(id)?.(kind)
  save(); emit()
  toast(kind === 'foot' ? T().pivotHomed(1) : T().pivotReset(kind === 'obb' ? 'OBB' : 'AABB'), 'edit')
}
/** every piece's and group's pivot back at its foot's middle at once, none of them moved (item 307, the owner's, 2026-11-17: 「還是有很多物件
 * 中心點沒歸位，中心點歸位這個功能幫我加入到編輯器內」: a browser kept pivots from before, moved by hand or left over from a piece made over,
 * its handles off to one side of it) */
export function resetAllPivots() {
  beginChange()
  const ids = Object.keys(state.pivots).filter((id) => !state.groups[id] && state.pivots[id].some((v) => Math.abs(v) > 1e-9) && pivotResets.has(id))
  for (const id of ids) pivotResets.get(id)!('foot')
  const groups = Object.keys(state.groups)
  for (const gid of groups) groupFootDone.delete(gid)
  groupPivotByHand.clear()
  settleGroupFeet()
  save(); emit()
  toast(T().pivotHomed(ids.length + groups.length), 'edit')
}
/** D: the arrows move the pivot instead of the piece (as Maya's D), again to move the piece */
export function togglePivotMode() { state.pivotMode = !state.pivotMode; emit() }
/** the axes gone by: the room's or the piece's own */
/** world or object axes; said so whenever it changes (the badge in the panel says which it is all the while) */
export function setSpace(s: Space) { if (state.space === s) return; state.space = s; emit(); toast(s === 'world' ? T().spaceNowWorld : T().spaceNowLocal, 'edit') }
// ---- frozen zeros (Maya's Freeze Transformations): a piece's place, turn and size as they stand taken for its new 0, 0, 0 / 1, 1, 1. The piece
// doesn't move: only what the panel reads and takes is counted from there (kept in the browser, with the rest of the edits)
const KEY_F = 'jgs-edit-frozen-1'
type Frozen = { o: Record<string, V3>; r: Record<string, V3>; s: Record<string, V3> }
let frozen: Frozen = (() => {
  try {
    const f: Frozen = { o: {}, r: {}, s: {}, ...JSON.parse(localStorage.getItem(KEY_F) ?? '{}') }
    // (a piece's place made a default (RELAIDS): its frozen zero goes with what was kept for it, or its readings would count from the old)
    for (const [, ids] of relaidDue) for (const id of ids) { delete f.o[id]; delete f.r[id]; delete f.s[id] }
    if (relaidDue.length) localStorage.setItem(KEY_F, JSON.stringify(f))
    return f
  } catch { return { o: {}, r: {}, s: {} } }
})()
const saveFrozen = () => { try { localStorage.setItem(KEY_F, JSON.stringify(frozen)) } catch { /* storage blocked */ } }
/** the zero a piece's readings are counted from */
export const zeroOf = (id: string) => ({ o: frozen.o[id] ?? [0, 0, 0] as V3, r: frozen.r[id] ?? [0, 0, 0] as V3, s: frozen.s[id] ?? [1, 1, 1] as V3 })
/** the selected piece's (or group's) place, turn and size as they stand made its zero */
export function freezeSelected(id: string | null = state.selected) {
  if (!id) return
  frozen = { o: { ...frozen.o, [id]: offsetOf(id) }, r: { ...frozen.r, [id]: rotationOf(id) }, s: { ...frozen.s, [id]: scaleOf(id) } }
  saveFrozen(); emit()
  toast(T().frozen, 'edit')
}
export const rotationOf = (id: string): V3 => state.groups[id] ? state.groups[id].r ?? [0, state.groups[id].yaw, 0] : state.rotations[id] ?? [0, 0, 0]
/** pieces whose size isn't for changing by hand (the owner: he's as big as he is) */
export const FIXED_SIZE = new Set(['boss'])
export const scaleOf = (id: string): V3 => FIXED_SIZE.has(id) ? [1, 1, 1]
  : state.groups[id] ? [state.groups[id].s, state.groups[id].s, state.groups[id].s] : state.scales[id] ?? [1, 1, 1]
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state.offsets))
    localStorage.setItem(KEY_R, JSON.stringify(state.rotations))
    localStorage.setItem(KEY_S, JSON.stringify(state.scales))
    localStorage.setItem(KEY_G, JSON.stringify(state.groups))
    localStorage.setItem(KEY_P, JSON.stringify(state.pivots))
  } catch { /* private window: it just won't be kept */ }
}
// ---- undo: each change (a drag, an arrow, a field edited, reset all, a waypoint or a keep-clear patch put down or taken up) is a step; Ctrl+Z
// goes back one, Ctrl+Y (or Ctrl+Shift+Z) forward again
// (the paths' waypoints and keep-clear patches with the rest (item 232, the owner's 「加中途點要可以還原阿　ctrl+z」: they weren't kept, a waypoint
// added stayed whatever Ctrl+Z was pressed))
type Snap = { o: Record<string, V3>; r: Record<string, V3>; s: Record<string, V3>; g: Record<string, Group>; v?: Record<string, string[]>; z?: string[] }
const past: Snap[] = []
let future: Snap[] = []
const take = (): Snap => JSON.parse(JSON.stringify({ o: state.offsets, r: state.rotations, s: state.scales, g: state.groups, v: state.vias, z: state.zones }))
const snap = () => JSON.stringify(take())
const put = (v: Snap) => {
  moveFrom = null; turnFrom = null
  state.offsets = v.o; state.rotations = v.r; state.scales = v.s; state.groups = v.g ?? {}
  if (v.v) { state.vias = v.v; saveVias() }
  if (v.z) { state.zones = v.z; try { localStorage.setItem(KEY_ZONES, JSON.stringify(state.zones)) } catch { /* (not kept) */ } }
  // (what's chosen gone with what was undone: nothing chosen)
  if (state.selected && (state.selected.startsWith('pathvia-') || state.selected.startsWith('pathzone-'))
    && !Object.values(state.vias).flat().includes(state.selected) && !state.zones.includes(state.selected)) state.selected = null
}
/** called as a change begins: the way things are now is kept, to go back to */
export function beginChange() {
  moveFrom = null; turnFrom = null
  const last = past.length ? JSON.stringify(past[past.length - 1]) : null
  if (last === snap()) return
  past.push(take())
  if (past.length > 100) past.shift()
  future = []
  panel()
}
export function undo() {
  const prev = past.pop()
  if (!prev) { toast(T().noUndo); return }
  future.push(take())
  put(prev)
  save()
  emit()
}
export function redo() {
  const next = future.pop()
  if (!next) { toast(T().noRedo); return }
  past.push(take())
  put(next)
  save()
  emit()
}
/** a direction (not a point) through a world matrix's turn and size (its 3x3, three's column-major elements), and back through its inverse */
const dirOut = (e: number[], d: V3): V3 => [e[0] * d[0] + e[4] * d[1] + e[8] * d[2], e[1] * d[0] + e[5] * d[1] + e[9] * d[2], e[2] * d[0] + e[6] * d[1] + e[10] * d[2]]
function dirIn(e: number[], w: V3): V3 {
  const [a, d, g] = [e[0], e[1], e[2]], [b, ee, h] = [e[4], e[5], e[6]], [c, f, i] = [e[8], e[9], e[10]]
  const A = ee * i - f * h, B = f * g - d * i, C = d * h - ee * g
  const det = a * A + b * B + c * C
  if (Math.abs(det) < 1e-12) return [0, 0, 0]
  const D = c * h - b * i, E = a * i - c * g, F = b * g - a * h, G = b * f - c * ee, H = c * d - a * f, I = a * ee - b * d
  return [(A * w[0] + D * w[1] + G * w[2]) / det, (B * w[0] + E * w[1] + H * w[2]) / det, (C * w[0] + F * w[1] + I * w[2]) / det]
}
/** the others picked along with the one chosen (Ctrl- or Shift-clicked in the list): what's done to it is done to them too (item 280, the
 * owner's 「沒法shift group」: the pieces Shift-picked stayed where they were while the one chosen was moved; only grouped did they go along) */
const alongWith = (id: string) => (id === state.selected ? state.picked.filter((x) => x !== id && !state.groups[x] && registry.has(x)) : [])
/** a piece moved (live, while it's dragged); the others picked with it moved the same way in the world, each in its own parent's frame */
export function moveTo(id: string, v: V3) {
  // (not out past the building's outline (item 1313))
  v = fenceMove(id, v)
  if (state.groups[id]) state.groups = { ...state.groups, [id]: { ...state.groups[id], t: v } }
  else {
    const others = alongWith(id), m = others.length ? registry.get(id)?.frame?.() : null
    const was = offsetOf(id), d: V3 = [v[0] - was[0], v[1] - was[1], v[2] - was[2]]
    const next = { ...state.offsets, [id]: v }
    if (m && d.some((x) => Math.abs(x) > 1e-9)) {
      const w = dirOut(m, d)
      for (const o of others) {
        const mo = registry.get(o)?.frame?.()
        if (!mo) continue
        const l = dirIn(mo, w), oo = offsetOf(o)
        next[o] = [oo[0] + l[0], oo[1] + l[1], oo[2] + l[2]]
      }
    }
    state.offsets = next
  }
  state.selected = id; emit()
}
/** a piece's place put right to where it's ended up (the cook table's nudged things, pushed clear of what they'd go through): its box and handles
 * go with it, and what's selected stays as it was */
export function settleOffset(id: string, v: V3) { state.offsets = { ...state.offsets, [id]: v }; emit() }
export function turnTo(id: string, v: V3) {
  // (turned out through the outline: pushed back in once it's drawn (item 1313))
  moveFrom = null
  fenceTurn(id)
  if (state.groups[id]) state.groups = { ...state.groups, [id]: { ...state.groups[id], yaw: v[1], r: v } }
  else {
    // (the others picked with it turned as much, each about itself (item 280))
    const was = rotationOf(id), next = { ...state.rotations, [id]: v }
    for (const o of alongWith(id)) { const r = rotationOf(o); next[o] = [r[0] + v[0] - was[0], r[1] + v[1] - was[1], r[2] + v[2] - was[2]] }
    state.rotations = next
  }
  state.selected = id; emit()
}
export function scaleTo(id: string, v: V3) {
  if (FIXED_SIZE.has(id)) return
  // (grown out through the outline: pushed back in once it's drawn (item 1313))
  moveFrom = null
  fenceTurn(id)
  const g = state.groups[id]
  if (g) {
    // (one size for the whole group: whichever field was changed gives it)
    const was = g.s
    const s = v.find((x) => Math.abs(x - was) > 1e-9) ?? was
    state.groups = { ...state.groups, [id]: { ...g, s: Math.max(0.05, Math.min(20, s)) } }
  } else {
    // (the others picked with it grown or shrunk as much, each about itself (item 280))
    const was = scaleOf(id), next = { ...state.scales, [id]: v }
    for (const o of alongWith(id)) {
      if (FIXED_SIZE.has(o)) continue
      const s = scaleOf(o)
      next[o] = [0, 1, 2].map((k) => Math.max(0.05, Math.min(20, s[k] * (was[k] ? v[k] / was[k] : 1)))) as V3
    }
    state.scales = next
  }
  state.selected = id; emit()
}
export const commitOffsets = () => save()
export function resetAll() {
  frozen = { o: {}, r: {}, s: {} }
  saveFrozen()
  beginChange(); state.offsets = {}; state.rotations = {}; state.scales = {}
  // (each group back as the shop comes with it: its own move where it has one (item 219, the owner's 「我剛剛按下全部還原，怎招財貓台就跑掉了!!!
  // 說好本來就Reset呢」: every group's move was put to nothing, and the door's cat stand and the shrine, set where they are by their groups' moves
  // (DEFAULT_GROUPS' `t`, the owner's), went back to where they stood before they were moved along the wall); the owner's own groups, none
  state.groups = Object.fromEntries(Object.entries(state.groups).map(([k, g]) => [k, { ...g, t: [...(DEFAULT_GROUPS[k]?.t ?? [0, 0, 0])] as V3, yaw: 0, s: 1, r: [0, 0, 0] as V3 }]))
  // (and how every piece is drawn, back as made)
  clearAllRenderPrefs()
  save(); emit()
}
export const select = (id: string | null) => { state.selected = id; if (id && state.groups[id]) settleGroupFeet(); emit() }
/** nothing chosen any more, nor picked: a click on empty space or on the room itself (item 213, the owner's 「當我點選空白處時，要取消選取」; App's
 * editor press and let go), as Esc does */
export function deselectAll() {
  if (!state.on || (!state.selected && !state.picked.length)) return
  state.picked = []
  select(null)
}
/** which handles the selected piece shows: arrows to move it, rings to turn it, boxes to scale it */
export function setTool(t: Tool) {
  if (!state.on || state.tool === t) return
  state.tool = t
  emit()
  toast(T().tools[t], 'edit')
}

/** the axis the + and - keys scale along (null: all three together); set with the X, Y, Z keys or by clicking an axis's letter in the Scale rows */
let scaleAxis: 0 | 1 | 2 | null = null
export const SCALE_STEP = 1.05
/** the size after one + (dir 1) or - (dir -1) step along an axis (null: all three): a twentieth bigger or smaller each, never past 0.05 or 20 times */
export const stepScale = (v: V3, dir: 1 | -1, axis: 0 | 1 | 2 | null): V3 =>
  v.map((x, k) => (axis === null || axis === k ? Math.round(Math.max(0.05, Math.min(20, dir > 0 ? x * SCALE_STEP : x / SCALE_STEP)) * 100) / 100 : x)) as V3
/** how big the move / turn / scale handles are drawn (a factor of their usual size), kept in the browser */
const KEY_GZ = 'jgs-edit-gizmo-size'
/** how tall the panel's been dragged to */
const KEY_PH = 'jgs-edit-panel-h'
/** the backdrop behind the shop (index.css's --scene-bg): its colour, chosen in the panel, kept in the browser */
const KEY_BG = 'jgs-scene-bg'
export const BACKDROP_DEFAULT = '#26262c'
const backdropColor = () => { try { return localStorage.getItem(KEY_BG) ?? BACKDROP_DEFAULT } catch { return BACKDROP_DEFAULT } }
export function setBackdrop(c: string) {
  if (typeof document !== 'undefined') document.documentElement.style.setProperty('--scene-bg', c)
  try { if (c === BACKDROP_DEFAULT) localStorage.removeItem(KEY_BG); else localStorage.setItem(KEY_BG, c) } catch { /* (not kept) */ }
}
if (typeof document !== 'undefined') document.documentElement.style.setProperty('--scene-bg', backdropColor())
/** where the panel was dragged to (its left edge and its bottom's distance from the window's), kept for next time */
const KEY_PPOS = 'jgs-edit-panel-pos'
/** how tall the list is (dragged by the grip under it) */
const KEY_LH = 'jgs-edit-list-h'
export const GIZMO = { size: (() => { try { return Number(localStorage.getItem(KEY_GZ)) || 0.6 } catch { return 0.6 } })() }
export function setGizmoSize(dir: 1 | -1) {
  GIZMO.size = Math.max(0.25, Math.min(2, Math.round(GIZMO.size * (dir > 0 ? 1.15 : 1 / 1.15) * 100) / 100))
  try { localStorage.setItem(KEY_GZ, String(GIZMO.size)) } catch { /* storage blocked */ }
  toast(T().gizmoSize(Math.round(GIZMO.size * 100)), 'edit')
}
export function nudgeScale(dir: 1 | -1, axis: 0 | 1 | 2 | null = scaleAxis) {
  const id = state.selected
  if (!state.on || !id) return
  beginChange()
  scaleTo(id, stepScale(scaleOf(id), dir, axis))
  save()
}
export function setScaleAxis(a: 0 | 1 | 2 | null) {
  scaleAxis = scaleAxis === a ? null : a
  panel()
  toast(scaleAxis === null ? T().scaleAll : T().scaleOne('XYZ'[scaleAxis]), 'edit')
}

/** what can be moved: each piece says what it's called and how to bring the camera to it */
// (kept on the window, so a live code update in development (which loads this module afresh) doesn't lose the pieces that weren't remounted: the
// panel would list only some of them)
type Entry = { label: string; focus: () => void; center?: () => V3 | null; parent?: string | null; foot?: () => V3 | null; corners?: () => V3[] | null
  /** the world matrix of the frame its offset is kept in (its handles' parent): what a move of the others picked with it goes by (item 280) */
  frame?: () => number[] | null }
const registry: Map<string, Entry> = typeof window !== 'undefined'
  ? ((window as unknown as { __editRegistry?: Map<string, Entry> }).__editRegistry ??= new Map())
  : new Map()
/** `center`: where the piece's middle is in the world (what a group of it turns and grows about); a piece without one can't be grouped.
 * `parent`: the piece it sits inside (a Movable within another), which the outliner lists it under, as Maya's does */
/** the camera brought to what's picked (a group: to its first piece) */
export function frameSelected() {
  const id = state.selected
  if (!id) return
  const target = leavesOf(state.groups, id).find((m) => registry.has(m)) ?? id
  registry.get(target)?.focus()
}
/** every piece the editor knows of, with its measures (the contact shades read where each stands: ContactShades, item 306) */
export const registryEntries = () => registry.entries()
export function registerMovable(id: string, label: string, focus: () => void, center?: () => V3 | null, parent?: string | null, foot?: () => V3 | null, corners?: () => V3[] | null,
  frame?: () => number[] | null) {
  registry.set(id, { label, focus, center, parent, foot, corners, frame })
  panel()
  return () => { registry.delete(id); panel() }
}

// ---- the barrier (item 1313, the owner's 「注意不讓家具超過外面，開發模式移動時須設置屏障」, a shot of the kitchen's back from above: the sink
// and the wooden bin by it out past the floor's edge, over the plinth and the earth): a piece in the building, moved, turned or sized here,
// can't be taken out past its outline (game/system/editFence): dragged against it, it stops there and slides along it; through the walls
// inside it, room to room, it goes. One out there (the dumpster, the lanterns at the door, a view's camera) goes where it's put
type Shell = { rects: FenceRect[]; frame: () => number[] | null }
/** the building's footprint (the floor's RoomFloor gives it: its base's rects in the floor's own frame) and that frame's world matrix; kept on
 * the window as the registry is, so a live code update doesn't lose it */
const fence: { shell: Shell | null } = typeof window !== 'undefined'
  ? ((window as unknown as { __editShell?: { shell: Shell | null } }).__editShell ??= { shell: null })
  : { shell: null }
/** the outline taken this much wider all round (in the floor's frame, half the world's size: 5 mm in the world): the base's rects, which meet
 * to the millimetre, without a hairline seam between them */
const SEAM = 0.0025
/** how far a piece hung on a wall (HANGS: a picture's back, a switch's plate) may sink into it: the wall's thickness (the room's WALL_T, in
 * the floor's frame as the room's own), not out past it */
const HUNG_IN = 0.2
export function setShell(rects: readonly (readonly [number, number, number, number])[], frame: () => number[] | null) {
  const mine: Shell = { rects: rects.map((r) => grown([r[0], r[1], r[2], r[3]], SEAM)), frame }
  fence.shell = mine
  moveFrom = null
  return () => { if (fence.shell === mine) fence.shell = null }
}
/** a point of the world in a frame (its world matrix's elements): back from its place, through its turn and size */
const pointIn = (e: number[], p: V3): V3 => dirIn(e, [p[0] - e[12], p[1] - e[13], p[2] - e[14]])
/** a piece's box over the ground in the floor's frame, as it's drawn now (Movable's corners, squared to the room); null if nothing's drawn */
function groundBox(ids: string[], e: number[]): FenceRect | null {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  for (const id of ids) {
    for (const c of registry.get(id)?.corners?.() ?? []) {
      const p = pointIn(e, c)
      if (!p.every(Number.isFinite)) return null
      x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2])
    }
  }
  return Number.isFinite(x0) ? [x0, z0, x1, z1] : null
}
/** what holds a piece (or a group, all its pieces' boxes as one) in as it stands now: its box, the outline it's kept in (wider for one hung on
 * a wall) and how much of it was out already; none for one with nothing drawn, one out in the street (its middle outside), a view's camera */
function heldOf(id: string, e: number[], rects: FenceRect[]): Hold | null {
  const ids = (state.groups[id] ? leavesOf(state.groups, id) : [id]).filter((m) => registry.has(m) && !m.startsWith('viewcam-'))
  const b = ids.length ? groundBox(ids, e) : null
  if (!b || !indoors(rects, b)) return null
  const own = ids.every((m) => HANGS.test(m)) ? rects.map((r) => grown(r, HUNG_IN)) : rects
  return { b, rects: own, limit: outside(own, b) }
}
/** what a move's barrier goes by, taken as the move begins (a drag's first step, a field's edit): the place it began from, the floor's frame,
 * the hold of each piece it carries (the others picked with it too) then, and how far on the ground (in the floor's frame) it's been let go
 * since. Its steps are measured from that, not from what's been drawn since: a drag's steps outrun the drawing */
let moveFrom: { id: string; key: string; at: V3; e: number[]; held: Hold[]; gone: [number, number] } | null = null
/**
 * A move of `id` to `v` (a piece's place in its own frame; a group's, the world's), held back at the outline: on from where its last step
 * was held, as far toward `v` as every piece it carries can go (editFence's dragStep: it slides along a wall it's dragged slantwise into,
 * turns a corner into a narrower room in the same drag)
 */
function fenceMove(id: string, v: V3): V3 {
  const sh = fence.shell, e = sh?.frame()
  if (!sh || !e) return v
  const key = state.picked.join('|')
  if (!moveFrom || moveFrom.id !== id || moveFrom.key !== key) {
    const ids = state.groups[id] ? [id] : [id, ...alongWith(id)]
    moveFrom = { id, key, at: [...offsetOf(id)] as V3, e, held: ids.map((m) => heldOf(m, e, sh.rects)).filter((h): h is Hold => !!h), gone: [0, 0] }
  }
  const f = moveFrom
  if (!f.held.length) return v
  const d: V3 = [v[0] - f.at[0], v[1] - f.at[1], v[2] - f.at[2]]
  const m = state.groups[id] ? null : registry.get(id)?.frame?.()
  if (!state.groups[id] && !m) return v
  // (the move on the ground, in the floor's frame: a group's is the world's; a piece's out of the frame its place is kept in)
  const g = dirIn(f.e, m ? dirOut(m, d) : d)
  f.gone = dragStep(f.held, f.gone, [g[0], g[2]])
  if (Math.abs(f.gone[0] - g[0]) < 1e-7 && Math.abs(f.gone[1] - g[2]) < 1e-7) return v
  // (held: how far it's been let go back into the world, and into the piece's frame)
  const w = dirOut(f.e, [f.gone[0], g[1], f.gone[1]]), l = m ? dirIn(m, w) : w
  return [f.at[0] + l[0], f.at[1] + l[1], f.at[2] + l[2]]
}
/** a turn's or a resize's barrier: how much of each piece it carries (a group as one) was out as it began, to push it back in to once it's drawn */
let turnFrom: { id: string; key: string; limits: Map<string, number> } | null = null
let settleSoon = 0
/** a turn or a resize of `id` about to be made: what was out of each piece it carries kept (once, as it begins), and a look two frames on */
function fenceTurn(id: string) {
  const sh = fence.shell, e = sh?.frame()
  if (!sh || !e || typeof requestAnimationFrame === 'undefined') return
  const key = state.picked.join('|')
  if (!turnFrom || turnFrom.id !== id || turnFrom.key !== key) {
    const limits = new Map<string, number>()
    for (const m of state.groups[id] ? [id] : [id, ...alongWith(id)]) { const h = heldOf(m, e, sh.rects); if (h) limits.set(m, h.limit) }
    turnFrom = { id, key, limits }
  }
  if (!settleSoon) settleSoon = requestAnimationFrame(() => { settleSoon = requestAnimationFrame(() => { settleSoon = 0; settleTurned() }) })
}
/**
 * A piece turned or sized out through the outline (drawn so now), pushed back in, by the least it takes (game/system/editFence's pushIn),
 * no further out than it was as the change began; one too big to fit anywhere near is left as it is
 */
function settleTurned() {
  const sh = fence.shell, e = sh?.frame(), t = turnFrom
  if (!sh || !e || !t) return
  let moved = false
  for (const [m, limit] of t.limits) {
    const h = heldOf(m, e, sh.rects)
    if (!h || h.limit <= limit + 1e-6) continue
    const p = pushIn(h.rects, h.b, limit)
    if (!p) continue
    const w = dirOut(e, [p[0], 0, p[1]])
    if (state.groups[m]) {
      const g = state.groups[m]
      state.groups = { ...state.groups, [m]: { ...g, t: [g.t[0] + w[0], g.t[1] + w[1], g.t[2] + w[2]] } }
    } else {
      const fr = registry.get(m)?.frame?.()
      if (!fr) continue
      const l = dirIn(fr, w), o = offsetOf(m)
      state.offsets = { ...state.offsets, [m]: [o[0] + l[0], o[1] + l[1], o[2] + l[2]] }
    }
    moved = true
  }
  if (moved) { moveFrom = null; save(); emit() }
}
/** (dev) the pieces in the building that reach out past its outline now, and how far (the area out, and each side's overshoot past the rect
 * its middle is in: in the world's measure, the floor's frame's sides) */
export function outsideNow() {
  const sh = fence.shell, e = sh?.frame()
  if (!sh || !e) return null
  const k = Math.hypot(e[0], e[1], e[2])
  const out: { id: string; label: string; area: number; over: [number, number, number, number] }[] = []
  for (const [id, en] of registry) {
    const h = heldOf(id, e, sh.rects)
    if (!h || h.limit <= 1e-6) continue
    // (how far past the outline's own extent each side goes, where it pokes out: the nearest rect's edges)
    const b = h.b, c: [number, number] = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]
    const r = h.rects.find((q) => c[0] >= q[0] && c[0] <= q[2] && c[1] >= q[1] && c[1] <= q[3]) ?? h.rects[0]
    const over = [r[0] - b[0], r[1] - b[1], b[2] - r[2], b[3] - r[3]].map((x) => Math.round(Math.max(0, x) * k * 1000) / 1000) as [number, number, number, number]
    out.push({ id, label: en.label, area: Math.round(h.limit * k * k * 1e4) / 1e4, over })
  }
  return out.sort((p, q) => q.area - p.area)
}

// ---- groups
let groupSeq = 0
/** the pieces picked in the list (Ctrl- or Shift-click adds one), the selected one too, that can be grouped: in no group, or all in the same one
 * (a view's area: the new group is made inside it) */
export const groupable = () => {
  const ids = [...new Set([...state.picked, ...(state.selected && !isGroup(state.selected) ? [state.selected] : [])])].filter((id) => registry.get(id)?.center)
  const home = ids.length ? groupOf(ids[0]) : null
  return ids.filter((id) => groupOf(id) === home)
}
/** the row clicked last without Shift: a Shift-click picks the run of pieces from it to the one clicked (item 280) */
let anchor: string | null = null
/** the pieces listed from `a` to `b` (as the list shows them, opened groups' pieces too), picked together, `a` the one chosen: a file list's
 * Shift-click (item 280, the owner's 「沒法shift group」) */
function pickRange(a: string, b: string) {
  const shown = [...rows].filter(([k, r]) => !state.groups[k] && registry.has(k) && r.isConnected && r.offsetParent !== null).map(([k]) => k)
  const i = shown.indexOf(a), j = shown.indexOf(b)
  if (i < 0 || j < 0) { pickToggle(b); return }
  state.selected = a
  state.picked = shown.slice(Math.min(i, j), Math.max(i, j) + 1).filter((x) => x !== a)
  emit()
}
export function pickToggle(id: string) {
  state.picked = state.picked.includes(id) ? state.picked.filter((x) => x !== id) : [...state.picked, id]
  if (!state.selected || isGroup(state.selected)) state.selected = id
  emit()
}
export function makeGroup() {
  const ids = groupable()
  if (ids.length < 2) { toast(T().needTwo); return }
  const home = groupOf(ids[0])
  const pts = ids.map((id) => registry.get(id)!.center!()).filter((v): v is V3 => !!v)
  const pivot = pts.length ? intoGroup(home, middle(pts)) : [0, 0, 0] as V3
  beginChange()
  let n = ++groupSeq
  while (state.groups[`grp${n}`]) n = ++groupSeq
  const id = `grp${n}`
  state.groups = { ...state.groups, [id]: { name: T().groupName(n), members: ids, pivot, t: [0, 0, 0], yaw: 0, s: 1 } }
  // (made inside the group its pieces were in: it holds the new one where they stood in its list)
  if (home) {
    const was = state.groups[home].members
    const at = was.findIndex((m) => ids.includes(m))
    state.groups = { ...state.groups, [home]: { ...state.groups[home], members: [...was.slice(0, at), id, ...was.slice(at).filter((m) => !ids.includes(m))] } }
  }
  state.picked = []
  state.selected = id
  // (its pivot at its pieces' feet, as every group's (a name used before may have been a group's settled then))
  groupFootDone.delete(id)
  settleGroupFeet()
  save(); emit()
  toast(T().grouped(ids.length, state.groups[id].name), 'edit')
}
export function dissolveGroup(id: string | null = state.selected) {
  if (!id || !state.groups[id]) return
  beginChange()
  const { [id]: g, ...rest } = state.groups
  // (what was in it goes back into the group it was in, if any, where it stood)
  const home = parentOf(rest, id)
  if (home) rest[home] = { ...rest[home], members: rest[home].members.flatMap((m) => (m === id ? g.members : [m])) }
  state.groups = rest
  if (DEFAULT_GROUPS[id] || isArea(id)) drop(id)
  state.selected = null
  save(); emit()
  toast(T().ungrouped, 'edit')
}
/**
 * A piece dragged in the scene list onto another group (or onto the list's empty space: out of every group) (the owner's, 2026-11-13, item
 * 69: "objects can be dragged to change group"): taken out of the group it was in and put last in the other; kept where it stood: once the
 * scene's laid the new groups' moves over it (two frames on), the difference is taken off its own place
 */
export function moveIntoGroup(piece: string, target: string | null) {
  if (!registry.has(piece) || state.groups[piece]) return
  const home = groupOf(piece)
  if (home === target || (target && !state.groups[target])) return
  const before = registry.get(piece)?.center?.() ?? null
  beginChange()
  const gs = { ...state.groups }
  if (home) gs[home] = { ...gs[home], members: gs[home].members.filter((m) => m !== piece) }
  if (target) gs[target] = { ...gs[target], members: [...gs[target].members, piece] }
  state.groups = gs
  state.selected = piece
  save(); emit()
  const name = pieceName(registry.get(piece)!.label, lang)
  toast(target ? T().movedInto(name, pieceName(gs[target].name, lang)) : T().movedOut(name), 'edit')
  if (!before) return
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const after = registry.get(piece)?.center?.()
    if (!after) return
    const d = fromRoom(piece, [before[0] - after[0], before[1] - after[1], before[2] - after[2]])
    const o = state.offsets[piece] ?? [0, 0, 0]
    state.offsets = { ...state.offsets, [piece]: [o[0] + d[0], o[1] + d[1], o[2] + d[2]] }
    save(); emit()
  }))
}
export function renameGroup(id: string, name: string) {
  if (!state.groups[id]) return
  state.groups = { ...state.groups, [id]: { ...state.groups[id], name } }
  save(); emit()
}
/** the transforms of the groups a piece is in, to lay over it (the one holding it first, then the one that's in, out to a view's area): where
 * each turns from, how far it's moved (in the room's frame), turned and sized; none when none of them has been (they'd change nothing) */
export const groupTransformOf = (piece: string): Group[] | null => {
  const gs = chainOf(state.groups, piece).map((g) => state.groups[g])
  return gs.some((g) => !isStill(g)) ? gs : null
}
/** the moves, turns and sizes of the groups a piece is in, as one string: what it's redrawn on, when it changes (useEditSel) */
export const groupSigOf = (piece: string) => chainOf(state.groups, piece).map((g) => { const x = state.groups[g]; return `${g}:${x.t}:${x.yaw}:${x.r}:${x.s}:${x.pivot}` }).join(';')
/** the transforms of the groups a group is in (the one holding it first): what its own handles stand in */
export const outerTransformOf = (gid: string): Group[] => chainOf(state.groups, gid).map((g) => state.groups[g])
// ---- the views' areas: each view's camera stands somewhere and looks at a part of the shop; what it has in sight, and is nearest the point it
// looks at, is its area, a group of its own (火烤灶台區, 玄關區…), made the first time edit mode opens. The groups the shop has (the till's, the
// shrine's…) go into an area whole; only pieces new to the shop are put in an area later, so whatever the owner takes out of one stays out.
/** where the views' cameras are and look (App knows: the views' own poses, or the cameras placed by hand); null while any is still loading */
let viewCams: (() => ViewCam[] | null) | null = null
export function setViewCams(fn: (() => ViewCam[] | null) | null) { viewCams = fn }
/** the pieces an area has been made with, or offered to: not offered again */
const KEY_AK = 'jgs-edit-area-known-1'
const knownNow = new Set<string>()
const known = (): Set<string> => { try { return new Set([...JSON.parse(localStorage.getItem(KEY_AK) ?? '[]'), ...knownNow]) } catch { return new Set(knownNow) } }
/** (dev, item 218: 「有一些分類還是很奇怪」) every area's top-level things: the area each is in, the one the views' cameras alone would put it
 * in (no AREA_OF), the one AREA_OF names, and where it is */
function areaCheck() {
  const cams = viewCams?.() ?? []
  const centre = (id: string) => {
    const leaves = state.groups[id] ? leavesOf(state.groups, id) : [id]
    const pts = leaves.map((m) => registry.get(m)?.center?.() ?? null).filter((v): v is V3 => !!v)
    return pts.length ? middle(pts) : null
  }
  const out: { id: string; name: string; area: string; byCam: string | null; fixed: string | null; at: V3 | null }[] = []
  for (const [gid, g] of Object.entries(state.groups)) {
    if (!isArea(gid)) continue
    for (const m of g.members) {
      const at = centre(m)
      out.push({ id: m, name: state.groups[m]?.name ?? registry.get(m)?.label ?? m, area: gid.slice(AREA.length), byCam: at ? viewOf(at, cams, AREA_REACH) : null, fixed: AREA_OF[m] ?? null,
        at: at ? at.map((v) => +v.toFixed(2)) as V3 : null })
    }
  }
  return out
}
/** an area's name: its view's, as an area */
const areaName = (view: string) => { const n = VIEW_SPOTS.find((v) => v.id === view)?.zh ?? view; return n.endsWith('區') ? n : `${n}區` }
/** (item 1923) the areas a browser's kept in step with the table (editor/areas): whatever that has somewhere else than when they were last laid out goes where it says,
 * out of the area it was in or from loose at the top; what the owner's put elsewhere themselves since stays, and an area moved, turned or sized is left as it is */
const KEY_AT = 'jgs-edit-area-table-1'
function followAreas(): boolean {
  let was: Record<string, string>
  try { was = asRecord(JSON.parse(localStorage.getItem(KEY_AT) ?? '{}')) as Record<string, string> } catch { return false }
  const gone = dropped(), held: Record<string, string | undefined> = {}, things: string[] = []
  for (const id of Object.keys(AREA_OF)) {
    if (!registry.has(id) && !state.groups[id]) continue
    const g = groupOf(id)
    // (in a group of its own: it goes where that goes)
    if (g && !isArea(g)) continue
    held[id] = g?.slice(AREA.length)
    things.push(id)
  }
  const touched = new Set<string>()
  for (const { id, from, to } of moves(things, held, was)) {
    const a = from ? state.groups[AREA + from] : null, b = state.groups[AREA + to]
    if (gone.includes(AREA + to) || (a && !isStill(a)) || (b && !isStill(b))) continue
    const gs = { ...state.groups }
    if (a) gs[AREA + from] = { ...a, members: a.members.filter((m) => m !== id) }
    gs[AREA + to] = b ? { ...b, members: [...b.members, id] } : { name: areaName(to), members: [id], pivot: [0, 0, 0], t: [0, 0, 0], yaw: 0, s: 1 }
    state.groups = gs
    if (from) touched.add(from)
    touched.add(to)
  }
  for (const id of things) was[id] = AREA_OF[id]
  try { localStorage.setItem(KEY_AT, JSON.stringify(was)) } catch { /* storage blocked */ }
  for (const v of touched) settleArea(AREA + v)
  return touched.size > 0
}
const middleOf = (ids: string[]) => { const pts = ids.map((m) => registry.get(m)?.center?.() ?? null).filter((v): v is V3 => !!v); return pts.length ? middle(pts) : null }
/** an area that's been given or has lost things: in the table's order, its pivot at its pieces' middle again (brought down to their feet once more) */
function settleArea(gid: string) {
  const g = state.groups[gid]
  if (!g) return
  state.groups = { ...state.groups, [gid]: { ...g, members: inOrder(g.members), pivot: middleOf(g.members.flatMap((m) => leavesOf(state.groups, m))) ?? [0, 0, 0] } }
  groupFootDone.delete(gid)
}
/** each view's area made a group, of the pieces (and the shop's groups, whole) loose at the top that are new to it */
export function groupByViews() {
  const cams = viewCams?.()
  if (!cams?.length) return
  const seen = known(), gone = dropped()
  const things: { id: string; at: V3 }[] = []
  for (const [id, r] of registry) {
    if (id.startsWith('viewcam-') || id === 'boss' || (r.parent && registry.has(r.parent)) || groupOf(id) || seen.has(id)) continue
    const at = middleOf([id])
    if (at) things.push({ id, at })
  }
  for (const gid of Object.keys(state.groups)) {
    const leaves = leavesOf(state.groups, gid)
    if (isArea(gid) || groupOf(gid) || DEFAULT_GROUPS[gid]?.spans || leaves.some((m) => seen.has(m))) continue
    const at = middleOf(leaves)
    if (at) things.push({ id: gid, at })
  }
  let made = false
  for (const [view, ids] of Object.entries(areasOf(things, cams, undefined, AREA_OF))) {
    const gid = AREA + view, g = state.groups[gid]
    if (gone.includes(gid)) continue
    // (a piece new to the shop joins its area, unless the area's been moved, turned or sized: it'd be carried off with it)
    if (g && !isStill(g)) continue
    const all = [...(g?.members ?? []), ...ids]
    state.groups = { ...state.groups, [gid]: g ? { ...g, members: all } : { name: areaName(view), members: all, pivot: [0, 0, 0], t: [0, 0, 0], yaw: 0, s: 1 } }
    settleArea(gid)
    made = true
  }
  for (const id of registry.keys()) knownNow.add(id)
  try { localStorage.setItem(KEY_AK, JSON.stringify([...known()])) } catch { /* storage blocked */ }
  if (followAreas() || made) { save(); emit() }
}

/** the shop opening (locked) or shut: opening switches the mode off */
export function setLocked(locked: boolean) {
  if (state.locked === locked) return
  state.locked = locked
  // (the shop opening while editing: whatever wasn't confirmed is taken back)
  if (locked && state.on) { revert(); state.on = false; past.length = 0; future = [] }
  emit()
}
/** how things stood when edit mode was entered: what 取消 goes back to */
let baseline: Snap | null = null
/** puts everything back as it stood on entering (sizes, places and turns), and keeps that */
function revert() {
  if (baseline) { put(JSON.parse(JSON.stringify(baseline))); save() }
  baseline = null
}
function leave(text: string) {
  state.on = false
  state.selected = null
  state.picked = []
  state.hidden = []
  state.tool = 'move'
  past.length = 0; future = []
  emit()
  toast(text, 'plain')
}
/** what a piece or a group is called, in the panel's language */
export const nameOf = (id: string) => (state.groups[id] ? pieceName(state.groups[id].name, lang) : registry.get(id) ? pieceName(registry.get(id)!.label, lang) : id)
/** what's chosen, by name in the panel's language (the editor's status line), or null */
export const selectedName = () => (state.selected ? nameOf(state.selected) : null)
/**
 * Clicked again where the last click was (Movable; the owner's, 2026-11-10: a piece behind another was never reached, the one in front taken
 * every time): the next one back of what's under the pointer (`stack`, front to back), round to the front after the last; said which it is
 */
export function chooseNext(stack: string[], from: string) {
  const k = (stack.indexOf(from) + 1) % stack.length
  state.picked = []
  select(stack[k])
  toast(T().cycled(nameOf(stack[k]), k + 1, stack.length), 'plain')
}
/** H: what's chosen hidden for now (a piece, or each piece of a group), to reach and see what's behind it; let go of */
export function hideSelected() {
  const id = state.selected
  if (!id) { toast(T().hideNone, 'plain'); return }
  const ids = state.groups[id] ? leavesOf(state.groups, id) : [id]
  state.hidden = [...new Set([...state.hidden, ...ids])]
  state.selected = null
  state.picked = []
  emit()
  toast(T().hid(nameOf(id)), 'plain')
}
/** Alt+H: all that's hidden shown again */
export function showHidden() {
  const n = state.hidden.length
  if (!n) { toast(T().noneHidden, 'plain'); return }
  state.hidden = []
  emit()
  toast(T().shownAll(n), 'plain')
}
/** 確認: the changes stay */
export function confirmEdit() {
  if (!state.on) return
  baseline = null
  save()
  leave(T().confirmed)
}
/** 取消: back to how it all was before editing began */
export function cancelEdit() {
  if (!state.on) return
  const changed = baseline ? JSON.stringify(baseline) !== snap() : false
  revert()
  leave(changed ? T().cancelled : T().left)
}
/** whether anything's been changed since editing began or was last saved (the editor's title and status line say so; leaving it then asks) */
export const isDirty = () => state.on && !!baseline && JSON.stringify(baseline) !== snap()
/** 儲存 (the shop's editor, Ctrl+S; item 178): the way it all stands now kept as the shop's, and what 捨棄 goes back to from here on; still
 * editing */
export function saveEdit() {
  if (!state.on) return
  save()
  baseline = take()
  emit()
  toast(T().saved, 'edit')
}
/** 捨棄未儲存的修改 (the editor): back to the last save (or as it was opened); still editing */
export function discardEdit() {
  if (!state.on || !baseline) return
  put(JSON.parse(JSON.stringify(baseline)))
  save()
  past.length = 0; future = []
  emit()
  toast(T().discarded, 'plain')
}
/** the game's G (item 178): the developer mode is a tool of its own now, the shop's editor, opened in its own tab (the same one each time) */
export function openEditor() {
  if (typeof window === 'undefined') return
  window.open(EDITOR_URL, 'grill-editor')
  toast(T().openedEditor, 'edit')
}
/** 試玩 (the editor): saved, then the game opened in its own tab (the same one each time), to play it as it now is */
export function playGame() {
  saveEdit()
  if (typeof window !== 'undefined') window.open(GAME_URL, 'grill-game')
}
export function toggleEdit() {
  if (state.on) { cancelEdit(); return }
  // (during business too: the game stands still while it's on (the owner's), and says so)
  if (state.locked) toast(T().paused)
  settleGroups()
  groupByViews()
  refootGroups()
  state.shade = 'lit'
  baseline = take()
  state.on = true
  state.selected = null
  state.picked = []
  state.tool = 'move'
  emit()
  toast(T().entered, 'edit')
  // (and again two frames on, with what edit mode shows drawn (the shrine's shelf measured 12 cm taller once it's open: its group's pivot was
  // found 2.8 cm off its middle, item 698): the baseline with it, if nothing's been changed in between, so it isn't an unsaved change)
  if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!state.on || !baseline) return
    const clean = JSON.stringify(baseline) === JSON.stringify(take())
    refootGroups()
    if (clean) baseline = take()
  }))
}

// ---- the panel (plain DOM: it sits over the canvas, and must show even when what's being moved is out of view)
let toastEl: HTMLDivElement | null = null
let toastTimer = 0
/** one notice at a time: a new one takes the old one's place at once (never two over each other) */
export function toast(text: string, kind: 'warn' | 'edit' | 'plain' = 'warn', stay = kind === 'edit' ? 2400 : 1800) {
  if (typeof document === 'undefined') return
  window.clearTimeout(toastTimer)
  toastEl?.remove()
  // (any left over from before, however it came about)
  document.querySelectorAll('[data-edit-toast]').forEach((n) => n.remove())
  const el = document.createElement('div')
  el.dataset.editToast = '1'
  el.textContent = text
  const look = kind === 'warn' ? 'background:rgba(60,16,12,.94);color:#ffd9d2;border:1px solid #c0392b'
    : kind === 'edit' ? 'background:rgba(10,30,60,.94);color:#cfeaff;border:1px solid #3fa9ff' : 'background:rgba(30,30,30,.9);color:#eee;border:1px solid #888'
  el.style.cssText = `position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:9999;${look};font:15px sans-serif;padding:9px 18px;border-radius:8px;pointer-events:none;white-space:nowrap`
  document.body.appendChild(el)
  toastEl = el
  toastTimer = window.setTimeout(() => { if (toastEl === el) { el.remove(); toastEl = null } }, stay)
}
/**
 * Each piece's position is stored in its parent's own frame, which is turned a different way for different pieces; the panel shows it in the
 * room's frame (the bar's direction) instead, the same way the move arrows point, so X and Z mean the same for every piece. `theta` is the
 * turn about the vertical from the room's frame into the piece's parent's.
 */
const frames = new Map<string, number>()
/** and the piece's own frame (its parent's, turned by its own turn about the vertical): what the object axes go by */
const framesObj = new Map<string, number>()
export const setFrame = (id: string, theta: number, own?: number) => { frames.set(id, theta); if (own !== undefined) framesObj.set(id, own) }
const turnY = (v: V3, a: number): V3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)]
/** a group's own frame, for its object axes: its first piece's own (as that stands), turned by the group's own turn about the vertical (a
 * group's handles stood along the room's axes whichever the space: the shrine's, along its wall, didn't turn with object axes, the owner's) */
export function groupFrame(gid: string): number {
  const g = state.groups[gid]
  if (!g) return 0
  // (its piece's own turn is from that piece's parent's frame, which `frames` has turned from the room's: both, for the turn from the room's)
  const first = leavesOf(state.groups, gid).find((m) => framesObj.has(m))
  // (`frames` is the room's axes now (ROOM_TURN): the world's, which a group's frame is, that much the other way)
  return (first ? framesObj.get(first)! - (frames.get(first) ?? 0) : 0) + (ROOM_TURN * Math.PI) / 180 + ((g.r?.[1] ?? g.yaw) * Math.PI) / 180
}
/** the turn (about the vertical) the panel's place goes by: the world's (world space) or the piece's own (object space), into its parent's frame
 * (a group's parent's frame is the room's: its own in object space) */
const frameFor = (id: string) => (state.groups[id] ? (state.space === 'local' ? groupFrame(id) : (ROOM_TURN * Math.PI) / 180)
  : state.space === 'local' ? framesObj.get(id) ?? 0 : frames.get(id) ?? 0)
export const toRoom = (id: string, v: V3): V3 => turnY(v, -frameFor(id))
/** what the panel shows: the place, turn and size counted from the piece's zero */
const readLoc = (id: string): V3 => { const o = offsetOf(id), z = zeroOf(id).o; return toRoom(id, [o[0] - z[0], o[1] - z[1], o[2] - z[2]]) }
const readRot = (id: string): V3 => { const r = rotationOf(id), z = zeroOf(id).r; return [r[0] - z[0], r[1] - z[1], r[2] - z[2]] }
const readScale = (id: string): V3 => { const sc = scaleOf(id), z = zeroOf(id).s; return [sc[0] / (z[0] || 1), sc[1] / (z[1] || 1), sc[2] / (z[2] || 1)] }
export const fromRoom = (id: string, v: V3): V3 => turnY(v, frameFor(id))
/** how the scene's drawn (item 191): one of the five, named and said what it's for as it's chosen */
export function setShade(s: Shade) {
  if (state.shade === s) return
  state.shade = s
  emit()
  toast(T().shadeSays(T().shades[s], SHADES.indexOf(s) + 1, T().shadeTips[s]), 'edit')
}
/** a keep-clear patch put down (item 168): the next number, chosen, the map shown with it */
export function addZone() {
  beginChange()
  let n = 1
  while (state.zones.includes(`pathzone-${n}`)) n++
  const id = `pathzone-${n}`
  state.zones = [...state.zones, id]
  try { localStorage.setItem(KEY_ZONES, JSON.stringify(state.zones)) } catch { /* (not kept) */ }
  if (!state.paths) setPaths(true)
  emit()
  toast(T().zoneAdded(n), 'edit')
  // (chosen once it's drawn and listed)
  window.setTimeout(() => select(id), 60)
}
/** the waypoints, kept for the next time */
const saveVias = () => { try { localStorage.setItem(KEY_VIAS, JSON.stringify(state.vias)) } catch { /* (not kept) */ } }
/**
 * A waypoint put on one of the staff's usual ways (item 189), at `at` (its move from the waypoints' origin, PATH_MAP.home): the next number,
 * chosen, to be dragged where the way should pass; the way goes through it from then on, both ways
 */
export function addVia(key: string, at: V3) {
  beginChange()
  const all = Object.values(state.vias).flat()
  let n = 1
  while (all.includes(`pathvia-${n}`)) n++
  const id = `pathvia-${n}`
  state.vias = { ...state.vias, [key]: [...(state.vias[key] ?? []), id] }
  saveVias()
  state.offsets = { ...state.offsets, [id]: at }
  if (!state.paths) setPaths(true)
  emit()
  toast(T().viaAdded(n), 'edit')
  // (chosen once it's drawn and listed)
  window.setTimeout(() => select(id), 60)
}
/** a waypoint taken away (Delete with it chosen): its way goes as it would without it */
export function removeVia(id: string) {
  const key = Object.keys(state.vias).find((k) => state.vias[k].includes(id))
  if (!key) return
  beginChange()
  const left = state.vias[key].filter((x) => x !== id), next = { ...state.vias }
  if (left.length) next[key] = left
  else delete next[key]
  state.vias = next
  saveVias()
  if (state.selected === id) state.selected = null
  emit()
  toast(T().viaRemoved, 'edit')
}
/** a keep-clear patch taken up (Delete with it chosen) */
export function removeZone(id: string) {
  if (!state.zones.includes(id)) return
  beginChange()
  state.zones = state.zones.filter((z) => z !== id)
  try { localStorage.setItem(KEY_ZONES, JSON.stringify(state.zones)) } catch { /* (not kept) */ }
  if (state.selected === id) state.selected = null
  emit()
  toast(T().zoneRemoved, 'edit')
}
/** the paths' map on the floor shown or put away (item 168), kept for the next time */
export function setPaths(on: boolean) {
  if (state.paths === on) return
  state.paths = on
  try { localStorage.setItem(KEY_PATHS, on ? '1' : '0') } catch { /* (not kept) */ }
  emit()
  toast(on ? T().pathsOn : T().pathsOff, 'edit')
}
/** the floor's grid shown or put away (item 1555), kept for the next time */
export function setGrid(on: boolean) {
  if (state.grid === on) return
  state.grid = on
  try { localStorage.setItem(KEY_GRID, on ? '1' : '0') } catch { /* (not kept) */ }
  emit()
  toast(on ? T().gridOn : T().gridOff, 'edit')
}
/** what a piece is made of (its triangles, vertices and meshes), told by the piece once edit mode opens: for the panel */
const stats = new Map<string, { tris: number; verts: number; meshes: number }>()
export const setStats = (id: string, st: { tris: number; verts: number; meshes: number }) => { stats.set(id, st); panel() }
export const statsOf = (id: string) => {
  const g = state.groups[id]
  if (!g) return stats.get(id) ?? null
  const ms = leavesOf(state.groups, id).map((m) => stats.get(m)).filter((x): x is { tris: number; verts: number; meshes: number } => !!x)
  return ms.length ? ms.reduce((a, b) => ({ tris: a.tris + b.tris, verts: a.verts + b.verts, meshes: a.meshes + b.meshes })) : null
}
let el: HTMLDivElement | null = null
/**
 * Developer mode's two panels minimised into a dock at the bottom left, beside the axes (the owner's: − shrinks a panel down into it, a pill
 * there brings it back where it was; the side handles gone): the dev panel (its pick, gizmo and wireframe staying meanwhile) and the
 * character viewer, whose state is here for CharacterViewer to follow. × leaves the mode (the dev panel's) or puts the viewer away
 * (the viewer's), its pill left in the dock.
 */
let tucked = false
let dock: HTMLDivElement | null = null
let devPill: HTMLButtonElement | null = null, charPill: HTMLButtonElement | null = null, dockLang: Lang | null = null
let charHidden = (() => { try { return localStorage.getItem('jgs-char-view-hidden-1') === '1' } catch { return false } })()
const charSubs = new Set<() => void>()
export const getCharHidden = () => charHidden
export const onCharHidden = (f: () => void) => { charSubs.add(f); return () => { charSubs.delete(f) } }
export function setCharHidden(v: boolean) {
  if (charHidden === v) return
  charHidden = v
  try { localStorage.setItem('jgs-char-view-hidden-1', v ? '1' : '0') } catch { /* (not kept) */ }
  for (const f of charSubs) f()
  showDock()
}
function showDock() {
  if (typeof document === 'undefined' || TOOL_PAGE) return
  if (!dock) {
    dock = document.createElement('div')
    dock.className = 'be-dock'
    const pill = (text: string, go: () => void) => {
      const b = document.createElement('button')
      b.type = 'button'; b.className = 'be-pill'; b.textContent = text
      b.onclick = (e) => { e.stopPropagation(); go() }
      dock!.appendChild(b)
      return b
    }
    devPill = pill(T().devPill, () => setTucked(false))
    charPill = pill(T().charPill, () => setCharHidden(false))
    document.body.appendChild(dock)
  }
  // (their words in the panel's language, again whenever it changes)
  if (dockLang !== lang) {
    dockLang = lang
    withGlyph(devPill!, 'tools', T().devPill, 13)
    withGlyph(charPill!, 'person', T().charPill, 13)
  }
  const on = state.on
  devPill!.classList.toggle('on', on && tucked)
  charPill!.classList.toggle('on', on && charHidden)
  devPill!.title = T().unfold
  dock.classList.toggle('on', on && (tucked || charHidden))
}
function setTucked(v: boolean) {
  tucked = v
  if (el) {
    el.classList.toggle('be-tucked', v)
    el.inert = v
  }
  showDock()
}
let spaceBadge: HTMLButtonElement | null = null
let info: HTMLDivElement | null = null
let fields: HTMLInputElement[] = []
let toolButtons: HTMLButtonElement[] = []
/** the editor's buttons for the five ways the scene's drawn (item 191) */
let shadeButtons: HTMLButtonElement[] = []
let spaceButton: HTMLButtonElement | null = null, pivotButton: HTMLButtonElement | null = null, pathsButton: HTMLButtonElement | null = null, zoneButton: HTMLButtonElement | null = null
let gridButton: HTMLButtonElement | null = null
let rows = new Map<string, HTMLDivElement>()
/** the piece whose row is being dragged in the scene list (item 69), while it is */
let dragging: string | null = null
/** the outliner's two tabs (the scene's pieces, the views' cameras): which one each row is in, the one shown, and the pick it last followed */
type ListTab = 'scene' | 'camera'
let rowTab = new Map<string, ListTab>()
/** the groups each row is listed under (folded away while any of them is), and the groups opened to show what's in them (kept for next time) */
let rowUnder = new Map<string, string[]>()
const KEY_OPEN = 'jgs-edit-open-1'
const open: Set<string> = (() => { try { return new Set<string>(JSON.parse(localStorage.getItem(KEY_OPEN) ?? '[]')) } catch { return new Set<string>() } })()
const keepOpen = () => { try { localStorage.setItem(KEY_OPEN, JSON.stringify([...open])) } catch { /* (not kept) */ } }
let listTab: ListTab = 'scene'
let tabFollows: string | null = null
let showRows: (() => void) | null = null
/** the Render section brought up to date with what's chosen */
let renderView: (() => void) | null = null
let summary: HTMLDivElement | null = null
/** the whole scene's triangles, as SceneTally last counted them, and the line that shows them */
let sceneTris = 0
let trisLine: HTMLDivElement | null = null
export function setSceneTris(n: number) { if (n === sceneTris) return; sceneTris = n; if (trisLine) trisLine.textContent = T().sceneTris(n) }
let built = ''

/** the panel's look: after Blender's dark interface (grey panels, a darker header bar, blue for what's active, red/green/blue axis stripes) */
const PANEL_CSS = `
.be { position:fixed; left:12px; bottom:92px; z-index:9999; width:360px; box-sizing:border-box; max-height:calc(100vh - 110px); display:flex; background:#303030; color:#d6d6d6;
  font:11.5px/1.35 "Inter","Segoe UI","Noto Sans TC",sans-serif; border:1px solid #1a1a1a; border-radius:6px; box-shadow:0 6px 22px rgba(0,0,0,.55); overflow:hidden; user-select:none }
.be * { box-sizing:border-box }
.be.be-docked { left:auto; right:0; top:var(--bt-top); bottom:var(--bt-foot); width:var(--bt-right); max-height:none; border:0; border-left:1px solid #141414;
  border-radius:0; box-shadow:none; transition:none }
.be.be-docked .be-head, .be.be-docked .be-grip { display:none }
.be-keys { display:flex; flex-wrap:wrap; gap:0 12px; margin:6px 0 2px; padding:5px 7px; border-radius:4px; background:#262626; color:#9a9a9a; font:10.5px/1.6 monospace }
.be-key { white-space:nowrap }
.be-space { display:block; width:100%; margin:0 0 6px; padding:5px 8px; border:0; border-radius:4px; text-align:left; cursor:pointer;
  font:600 12px/1.3 inherit; color:#fff; background:#2f6fb0 }
.be-space.local { background:#c27a1e }
.be-space:hover { filter:brightness(1.12) }
.be-tool-text { background:#2f6fb0 !important; color:#fff !important }
.be-tool-text.local { background:#c27a1e !important }
.be-stats { margin-top:3px; font:11px monospace; color:#9ab }
.be-tools { display:flex; flex-direction:column; gap:3px; padding:6px 4px; background:#262626; border-right:1px solid #1a1a1a }
.bt-tools .be-tools { flex-direction:row; align-items:center; padding:0; background:none; border:0 }
.be-tool { width:30px; height:30px; display:grid; place-items:center; background:#3c3c3c; border:0; border-radius:4px; color:#d6d6d6; cursor:pointer; padding:0 }
.be-tool svg { width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round }
.be-tool:hover { background:#4d4d4d }
.be-tool.on { background:#4772b3; color:#fff }
.be-tool-text { font:700 13px/1 system-ui, sans-serif }
.be-tool-gap { height:8px; border-bottom:1px solid #4a4a4a; margin-bottom:4px }
.bt-tools .be-tool-gap { width:1px; height:22px; border:0; background:#4a4a4a; margin:0 6px }
.be-main { flex:1; min-width:0; display:flex; flex-direction:column }
.be-head { display:flex; align-items:center; gap:8px; height:36px; padding:0 10px; background:#262626; border-bottom:1px solid #1a1a1a; font:600 13px/1 "Inter","Segoe UI","Noto Sans TC",sans-serif; letter-spacing:.02em; color:#f0f0f0; white-space:nowrap }
.be-head small { margin-left:auto; font-weight:400; color:#8a8a8a; white-space:nowrap }
.be-tabs { display:flex; gap:2px; border-bottom:2px solid #e0a040 }
.be-tab { flex:1; padding:4px 8px 3px; background:#1d1d1d; color:#8c8c8c; border:1px solid #333; border-bottom:none; border-radius:4px 4px 0 0; cursor:pointer; font:inherit; font-weight:700; letter-spacing:.08em }
.be-tab:hover { color:#d6d6d6; background:#2c2c2c }
.be-tab.on { background:#e0a040; border-color:#e0a040; color:#1d1d1d }
.be-tabs + .be-list { border-top-left-radius:0; border-top-right-radius:0 }
.be-win { display:inline-grid; place-items:center; width:22px; height:22px; padding:0; border:0; border-radius:4px; background:#3a3a3a; color:#ddd; font:600 14px/22px sans-serif; cursor:pointer; flex:none }
.be-win:hover { background:#4a4a4a } .be-close:hover { background:#b8433a; color:#fff }
.be { transform-origin:0 100%; transition:transform .28s cubic-bezier(.4,0,.2,1), opacity .22s ease }
.be.be-tucked { pointer-events:none; opacity:0; transform:translate(140px, 92px) scale(.15) }
.be-dock { position:fixed; left:164px; bottom:30px; z-index:9999; display:none; gap:8px }
.be-dock.on { display:flex }
.be-pill { display:none; padding:7px 14px; border:1px solid #1a1a1a; border-radius:999px; background:rgba(40,40,40,.9); color:#e6e6e6;
  font:600 12.5px/1 "Inter","Segoe UI","Noto Sans TC",sans-serif; white-space:nowrap; cursor:pointer; box-shadow:0 4px 12px rgba(0,0,0,.35) }
.be-pill.on { display:block } .be-pill:hover { background:#4772b3; color:#fff }
.be-body { overflow:auto; flex:1; scrollbar-width:thin; scrollbar-color:#555 #2a2a2a }
.be-grip { position:absolute; left:0; right:0; top:-5px; height:10px; cursor:ns-resize; z-index:3 }
.be-grip::after { content:''; position:absolute; left:50%; top:3px; width:44px; height:4px; margin-left:-22px; border-radius:2px; background:#5a5a5a }
.be-grip:hover::after { background:#e08a2c }
.be-sec { border-top:1px solid #1d1d1d }
.be-sec > .be-st { display:flex; align-items:center; gap:5px; padding:4px 8px; background:#3d3d3d; color:#e0e0e0; font-weight:600; cursor:pointer }
.be-sec > .be-st::before { content:''; width:0; height:0; border-left:4px solid transparent; border-right:4px solid transparent; border-top:5px solid #9a9a9a }
.be-sec.shut > .be-st::before { border-top:4px solid transparent; border-bottom:4px solid transparent; border-left:5px solid #9a9a9a; border-right:0 }
.be-pill .game-icon, .be-space .game-icon { vertical-align:-0.15em } .be-fold .game-icon { display:block; margin:0 auto }
.be-sec.shut > .be-sc { display:none }
.be-sc { padding:6px 8px 8px; background:#2b2b2b }
.be-sum { color:#9ab0c8; font-size:11px; margin-bottom:5px }
.be-tris { margin-top:-3px; color:#e0b860 }
.be-find { width:100%; background:#1d1d1d; color:#d6d6d6; border:1px solid #3a3a3a; border-radius:4px; padding:3px 7px; font:inherit; margin-bottom:5px }
.be-list { height:320px; min-height:90px; overflow:auto; scrollbar-width:thin; scrollbar-color:#555 #2a2a2a; background:#242424; border-radius:4px; padding:2px }
.bt-left .be-list { flex:1; height:auto }
.bt-left .be-sec { display:flex; flex-direction:column; height:100%; border:0 }
.bt-left .be-sc { flex:1; display:flex; flex-direction:column; min-height:0 }
.bt-left .be-st { cursor:default }
.bt-left .be-lgrip { display:none }
.be-lgrip { position:relative; height:10px; cursor:ns-resize; margin-top:1px }
.be-lgrip::after { content:''; position:absolute; left:50%; top:3px; width:44px; height:4px; margin-left:-22px; border-radius:2px; background:#5a5a5a }
.be-lgrip:hover::after { background:#e08a2c }
.be-row { padding:2px 8px 2px 18px; border-radius:3px; cursor:pointer; white-space:nowrap; position:relative }
.be-row::before { content:''; position:absolute; left:7px; top:50%; width:6px; height:6px; margin-top:-3px; border:1px solid #e0a030; border-radius:1px }
.be-row:hover { background:#3a3a3a }
.be-grow { font-weight:600; color:#ffd37a }
.be-grow::before { display:none }
.be-dot { display:inline-block; width:8px; height:8px; margin-right:6px; border-radius:50%; border:1.5px solid #ffd37a; background:#e0a030; vertical-align:0 }
.be-row.be-drop { background:#5a4a20; outline:1px dashed #ffd37a }
.be-list.be-drop { outline:1px dashed #ffd37a }
.be-fold { display:inline-block; width:14px; margin-left:-4px; color:#bbb; text-align:center; cursor:pointer }
.be-fold:hover { color:#fff }
.be-num { display:inline-grid; place-items:center; min-width:15px; height:15px; margin-right:5px; padding:0 3px; border-radius:8px; background:#e0a040; color:#1d1d1d; font:700 10px/1 sans-serif; vertical-align:1px }
.be-area { color:#ffe3a8; border-top:1px solid #343434 }
.be-area::before { display:none }
.be-row.multi { background:#2f4a73; color:#fff }
.be-row.on { background:#4772b3; color:#fff }
.be-row.off { opacity:.42; font-style:italic }
.be-row.on::before { border-color:#fff; background:#ffd37a }
.be-name { padding:2px 0 6px; color:#f0f0f0; font-weight:600; min-height:20px }
.be-name em { font-style:normal; font-weight:400; color:#8a8a8a }
.be-grp { margin-bottom:7px }
.be-gl { display:flex; align-items:center; color:#a8a8a8; margin-bottom:2px }
.be-gl button { display:inline-grid; place-items:center; margin-left:auto; background:#3c3c3c; color:#cfcfcf; border:0; border-radius:3px; width:22px; height:17px; cursor:pointer; padding:0; font:12px sans-serif; line-height:1 }
.be-gl button:hover { background:#4d4d4d }
.be-f { display:flex; align-items:stretch; margin-bottom:1px; border-radius:4px; overflow:hidden; background:#545454 }
.be-f:hover { background:#626262 }
.be-f b { width:20px; display:grid; place-items:center; font:600 10.5px monospace; color:#fff }
.be-f input { flex:1; min-width:0; background:transparent; color:#f0f0f0; border:0; outline:0; text-align:right; padding:3px 7px; font:12px monospace }
.be-st1 { width:22px; background:#3c3c3c; color:#e6e6e6; border:0; border-left:1px solid #2a2a2a; cursor:pointer; font:600 13px sans-serif; padding:0; line-height:1 }
.be-st1:hover { background:#5a5a5a }
.be-f.axon b { outline:2px solid #ffd37a; outline-offset:-2px }
.be-f input:focus { background:#1d1d1d }
.be-f input:disabled { color:#777 }
.be-f.x b { background:#a8433f } .be-f.y b { background:#5f8f2e } .be-f.z b { background:#3b6fb0 }
.be-foot { display:flex; flex-wrap:wrap; gap:4px; padding:6px 8px; background:#262626; border-top:1px solid #1a1a1a }
.be-foot button { background:#4a4a4a; color:#e6e6e6; border:0; border-radius:4px; padding:3px 9px; font:inherit; cursor:pointer }
.be-foot button:hover { background:#5c5c5c }
.be-foot .warn { background:#6b3030 } .be-foot .warn:hover { background:#853a3a }
.be-foot .ok { background:#4772b3; color:#fff; font-weight:600; margin-left:auto } .be-foot .ok:hover { background:#5a87cc }
.be-rrow { display:flex; align-items:center; gap:4px; padding:3px 8px; flex-wrap:wrap }
.be-rl { width:72px; color:#bdbdbd; flex:none }
.be-chip { padding:2px 7px; border:1px solid #555; background:#2c2c2c; color:#ddd; border-radius:3px; cursor:pointer; font:inherit }
.be-chip.on { background:#4772b3; border-color:#5a86c8; color:#fff }
.be-chip:disabled, .be-btn:disabled { opacity:.4; cursor:default }
.be-note { padding:4px 8px; color:#9a9a9a; font-size:11px }
.be-color { width:44px; height:24px; padding:0; border:1px solid #555; background:#2a2a2a; vertical-align:middle; margin-right:8px; cursor:pointer; }
.be-btn { background:#3d3d3d; color:#d6d6d6; border:1px solid #555; border-radius:3px; padding:3px 10px; font-size:12px; cursor:pointer; }
.be-btn:hover { background:#4a4a4a; }
`
const TOOL_ICONS: Record<Tool, string> = {
  select: '<svg viewBox="0 0 24 24"><path d="M6 3l12 9-5.5 1.2L16 20l-2.6 1.2-3.2-6.9L6 18z"/></svg>',
  move: '<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>',
  rotate: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg>',
  scale: '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="10" height="10" rx="1"/><path d="M14 10l6-6M15 4h5v5"/></svg>',
}
const SHADE_ICONS: Record<Shade, string> = {
  lit: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16a4 8 0 0 0 0-16z" fill="currentColor" stroke="none"/><circle cx="8.8" cy="8.6" r="1.5" fill="currentColor" stroke="none"/></svg>',
  unlit: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="currentColor" stroke="none"/></svg>',
  clay: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16a4 8 0 0 0 0-16z" fill="currentColor" stroke="none" opacity=".45"/></svg>',
  wire: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="3.6" ry="8"/><path d="M4 12h16M5.4 7.5h13.2M5.4 16.5h13.2"/></svg>',
  litwire: '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 0 1 0 16a4 8 0 0 0 0-16z" fill="currentColor" stroke="none" opacity=".5"/><circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="3.6" ry="8"/><path d="M4 12h16"/></svg>',
}
function panel() {
  if (typeof document === 'undefined') return
  if (!state.on) {
    tucked = false; showDock(); el?.remove(); el = null; info = null; fields = []; toolButtons = []; shadeButtons = []; rows = new Map(); built = ''; setListHot(null)
    if (TOOL_PAGE) { document.getElementById('bt-left')?.replaceChildren(); document.getElementById('bt-tools')?.replaceChildren() }
    return
  }
  if (!document.getElementById('be-style')) {
    const st = document.createElement('style')
    st.id = 'be-style'
    st.textContent = PANEL_CSS
    document.head.appendChild(st)
  }
  // (rebuilt only when the list of pieces changes; the numbers are just rewritten as one is dragged)
  const sig = [...registry].map(([k, r]) => `${k}<${r.parent ?? ''}`).join('|') + '#' + Object.entries(state.groups).map(([k, g]) => `${k}:${g.name}:${g.members.join(',')}`).join(';')
  if (!el || built !== sig) {
    el?.remove()
    el = document.createElement('div')
    // (the editor's: docked down the right as its inspector, never moved, sized or folded away (item 178))
    el.className = TOOL_PAGE ? 'be be-docked' : 'be'
    if (tucked && !TOOL_PAGE) requestAnimationFrame(() => setTucked(true))
    const h = (tag: string, cls?: string, text?: string) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n }
    // (its top edge a grip: dragged up, the panel grows taller (it stands on the bottom); the height kept for next time)
    const grip = h('div', 'be-grip')
    grip.title = T().resize
    const panel = el
    const keptH = Number(localStorage.getItem(KEY_PH) ?? 0)
    const fit = (px: number) => Math.max(220, Math.min(window.innerHeight - 110, px))
    if (keptH > 0 && !TOOL_PAGE) { panel.style.height = `${fit(keptH)}px`; panel.style.maxHeight = 'none' }
    grip.onpointerdown = (e) => {
      e.preventDefault(); e.stopPropagation()
      const y0 = e.clientY, h0 = panel.offsetHeight
      grip.setPointerCapture(e.pointerId)
      grip.onpointermove = (m) => { panel.style.height = `${fit(h0 + (y0 - m.clientY))}px`; panel.style.maxHeight = 'none' }
      grip.onpointerup = () => {
        grip.onpointermove = null; grip.onpointerup = null
        try { localStorage.setItem(KEY_PH, String(panel.offsetHeight)) } catch { /* (not kept) */ }
      }
    }
    el.appendChild(grip)
    // the tool bar down the left edge: Move (W), Rotate (R), Scale (S)
    const bar = h('div', 'be-tools')
    toolButtons = (['select', 'move', 'rotate', 'scale'] as Tool[]).map((t) => {
      const b = h('button', 'be-tool') as HTMLButtonElement
      b.innerHTML = TOOL_ICONS[t]
      b.title = T().tools[t]
      b.onclick = () => setTool(t)
      bar.appendChild(b)
      return b
    })
    // (and below the tools: the axes gone by (the room's or the piece's own), and the pivot mode)
    bar.appendChild(h('div', 'be-tool-gap'))
    spaceButton = h('button', 'be-tool be-tool-text') as HTMLButtonElement
    spaceButton.onclick = () => setSpace(state.space === 'local' ? 'world' : 'local')
    pivotButton = h('button', 'be-tool be-tool-text') as HTMLButtonElement
    pivotButton.onclick = togglePivotMode
    // (and the pivot put back at the middle of a box round it: AB the box squared to the shop, OB the one along the piece itself (item 70))
    const aabbButton = h('button', 'be-tool be-tool-text', 'AB') as HTMLButtonElement
    aabbButton.title = T().pivotAabb
    aabbButton.onclick = () => resetPivot('aabb')
    const obbButton = h('button', 'be-tool be-tool-text', 'OB') as HTMLButtonElement
    obbButton.title = T().pivotObb
    obbButton.onclick = () => resetPivot('obb')
    // (and the walking paths' map on the floor (item 168))
    pathsButton = h('button', 'be-tool be-tool-text', '線') as HTMLButtonElement
    pathsButton.title = T().paths
    pathsButton.onclick = () => setPaths(!state.paths)
    // (and with the map out, a keep-clear patch put down)
    zoneButton = h('button', 'be-tool be-tool-text', '＋') as HTMLButtonElement
    zoneButton.title = T().zoneAdd
    zoneButton.onclick = () => addZone()
    // (and the floor's grid, how many stand in each cell (item 1555))
    gridButton = h('button', 'be-tool be-tool-text', '格') as HTMLButtonElement
    gridButton.title = T().grid
    gridButton.onclick = () => setGrid(!state.grid)
    bar.append(spaceButton, pivotButton, aabbButton, obbButton, pathsButton, zoneButton, gridButton)
    // (the editor: the five ways the scene's drawn along the top bar after the tools (item 191), as the editors' view-mode buttons; in the
    // game's own panel the keys 1 to 5 alone, its tools a column down its side)
    shadeButtons = []
    if (TOOL_PAGE) {
      bar.appendChild(h('div', 'be-tool-gap'))
      shadeButtons = SHADES.map((s) => {
        const b = h('button', 'be-tool') as HTMLButtonElement
        b.innerHTML = SHADE_ICONS[s]
        b.onclick = () => setShade(s)
        bar.appendChild(b)
        return b
      })
    }
    const main = h('div', 'be-main')
    const head = h('div', 'be-head', T().title)
    head.appendChild(h('small', '', T().keys))
    // (the panel folded down to its title bar, and shut (leaving the mode, as G or Esc))
    const minB = h('button', 'be-win') as HTMLButtonElement
    withGlyph(minB, 'minus', '', 12)
    minB.title = T().minimize
    minB.onclick = (e) => { e.stopPropagation(); setTucked(true) }
    const closeB = h('button', 'be-win be-close') as HTMLButtonElement
    withGlyph(closeB, 'close', '', 12)
    closeB.title = T().close
    closeB.onclick = (e) => { e.stopPropagation(); toggleEdit() }
    head.append(minB, closeB)
    // (the title bar drags the whole panel about the window, as a window's does; kept inside the window, and where it's left kept)
    const place = (x: number, b: number) => {
      const w = panel.offsetWidth || 292, hh = panel.offsetHeight || 200
      panel.style.left = `${Math.max(0, Math.min(window.innerWidth - w, x))}px`
      panel.style.bottom = `${Math.max(0, Math.min(window.innerHeight - Math.min(hh, 40), b))}px`
    }
    try {
      const kept = JSON.parse(localStorage.getItem(KEY_PPOS) ?? 'null')
      if (Array.isArray(kept) && kept.length === 2 && !TOOL_PAGE) requestAnimationFrame(() => place(kept[0], kept[1]))
    } catch { /* (none kept) */ }
    head.style.cursor = 'move'
    head.onpointerdown = (e) => {
      if ((e.target as HTMLElement).closest('button')) return
      e.preventDefault(); e.stopPropagation()
      const r = panel.getBoundingClientRect()
      const dx = e.clientX - r.left, db = (window.innerHeight - e.clientY) - (window.innerHeight - r.bottom)
      head.setPointerCapture(e.pointerId)
      head.onpointermove = (m) => place(m.clientX - dx, window.innerHeight - m.clientY - db)
      head.onpointerup = () => {
        head.onpointermove = null; head.onpointerup = null
        try { localStorage.setItem(KEY_PPOS, JSON.stringify([parseFloat(panel.style.left), parseFloat(panel.style.bottom)])) } catch { /* (not kept) */ }
      }
    }
    const body = h('div', 'be-body')
    const section = (title: string) => {
      const sec = h('div', 'be-sec'), st = h('div', 'be-st', title), sc = h('div', 'be-sc')
      st.onclick = () => sec.classList.toggle('shut')
      sec.append(st, sc)
      body.appendChild(sec)
      return sc
    }
    // Outliner: every piece that can be taken hold of, a search above, the chosen one lit
    // (the backdrop behind the shop: its colour picked here, the glow in its middle and the dark at its edges following it; kept in the browser)
    const bgRow = section(T().backdrop)
    const pick = h('input', 'be-color') as HTMLInputElement
    pick.type = 'color'
    pick.value = backdropColor()
    pick.oninput = () => setBackdrop(pick.value)
    const bgReset = h('button', 'be-btn', T().backdropReset) as HTMLButtonElement
    bgReset.onclick = () => { setBackdrop(BACKDROP_DEFAULT); pick.value = BACKDROP_DEFAULT }
    bgRow.append(pick, bgReset)
    const out = section(T().outliner)
    summary = h('div', 'be-sum') as HTMLDivElement
    out.appendChild(summary)
    trisLine = h('div', 'be-sum be-tris', T().sceneTris(sceneTris)) as HTMLDivElement
    trisLine.title = T().sceneTrisTip
    out.appendChild(trisLine)
    const find = h('input', 'be-find') as HTMLInputElement
    find.placeholder = T().find
    const list = h('div', 'be-list')
    // (a piece dropped on the list's empty space, not on a group: out of its group)
    list.ondragover = (e) => { if (dragging && (e.target === list)) { e.preventDefault(); list.classList.add('be-drop') } }
    list.ondragleave = () => list.classList.remove('be-drop')
    list.ondrop = (e) => { if (e.target !== list) return; e.preventDefault(); list.classList.remove('be-drop'); if (dragging) moveIntoGroup(dragging, null); dragging = null }
    rows = new Map()
    rowTab = new Map()
    rowUnder = new Map()
    let building: ListTab = 'scene'
    // (the views' areas first (each with its view's number, as the views' spots have it), the other groups, each with what's in it under it, folded
    // away until opened; then every piece in no group)
    const addRow = (id: string, label: string, depth: number, under: string[], kind: 'piece' | 'group' | 'area' = 'piece') => {
      const group = kind !== 'piece'
      const row = h('div', `be-row${group ? ' be-grow' : ''}${kind === 'area' ? ' be-area' : ''}`)
      if (group) {
        // (its arrow folds what's in it away, or opens it)
        const fold = h('span', 'be-fold')
        withGlyph(fold, open.has(id) ? 'caretD' : 'caretR', '', 10)
        fold.title = T().fold
        fold.onclick = (e) => {
          e.stopPropagation()
          if (open.has(id)) open.delete(id); else open.add(id)
          withGlyph(fold, open.has(id) ? 'caretD' : 'caretR', '', 10)
          keepOpen(); showRows?.()
        }
        row.appendChild(fold)
        // (a round dot before every group: a group at a glance (the owner's, item 69))
        if (kind === 'group') row.appendChild(h('span', 'be-dot'))
        // (a piece dropped on it is moved into it)
        row.ondragover = (e) => { if (dragging && dragging !== id) { e.preventDefault(); row.classList.add('be-drop') } }
        row.ondragleave = () => row.classList.remove('be-drop')
        row.ondrop = (e) => { e.preventDefault(); e.stopPropagation(); row.classList.remove('be-drop'); if (dragging) moveIntoGroup(dragging, id); dragging = null }
      } else {
        // (a piece's row dragged: onto a group's, it goes into that group; onto the list's empty space, out of every group)
        row.draggable = true
        row.ondragstart = (e) => { dragging = id; e.dataTransfer?.setData('text/plain', id) }
        row.ondragend = () => { dragging = null; list.classList.remove('be-drop') }
      }
      const num = kind === 'area' ? VIEW_SPOTS.findIndex((v) => AREA + v.id === id) : -1
      if (num >= 0) row.appendChild(h('b', 'be-num', String(num + 1)))
      row.appendChild(document.createTextNode((depth > 0 && !group ? '└ ' : '') + label))
      if (depth) row.style.paddingLeft = `${12 + depth * 16}px`
      row.title = kind === 'area' ? T().rowArea : group ? T().rowGroup : T().rowPiece
      row.onclick = (e) => {
        const ev = e as MouseEvent
        // (Shift: the run from the row clicked last; Ctrl: this one added or taken off (item 280))
        if (!group && ev.shiftKey && anchor && anchor !== id && registry.has(anchor)) { pickRange(anchor, id); return }
        if (!group && (ev.ctrlKey || ev.metaKey || ev.shiftKey)) { pickToggle(id); anchor = id; return }
        anchor = group ? null : id
        // (a piece hidden by hand (H), chosen from the list: shown again)
        if (state.hidden.includes(id)) state.hidden = state.hidden.filter((x) => x !== id)
        if (!group) registry.get(id)?.focus()
        state.picked = []
        select(id)
      }
      // (the row under the pointer lights its piece in the scene, or every piece of its group, to find it there before it's chosen)
      row.onmouseenter = () => setListHot(id)
      row.onmouseleave = () => setListHot(null)
      list.appendChild(row)
      rows.set(id, row as HTMLDivElement)
      rowTab.set(id, building)
      rowUnder.set(id, under)
    }
    // (each piece followed by the pieces inside it, a step further in, as an outliner's hierarchy)
    const childrenOf = (id: string) => [...registry].filter(([, r]) => r.parent === id).map(([k]) => k)
    const addTree = (id: string, depth: number, under: string[] = []) => {
      addRow(id, pieceName(registry.get(id)!.label, lang), depth, under)
      for (const k of childrenOf(id)) if (!groupOf(k)) addTree(k, depth + 1, under)
    }
    const addGroup = (gid: string, depth: number, under: string[] = []) => {
      const g = state.groups[gid]
      const n = leavesOf(state.groups, gid).filter((m) => registry.has(m)).length
      addRow(gid, `${pieceName(g.name, lang)}（${n}）`, depth, under, isArea(gid) ? 'area' : 'group')
      for (const m of g.members) {
        if (state.groups[m]) addGroup(m, depth + 1, [...under, gid])
        else if (registry.has(m)) addTree(m, depth + 1, [...under, gid])
      }
    }
    // (in two tabs: the scene's pieces, and the views' cameras)
    const isCam = (id: string) => id.startsWith('viewcam-')
    const tops = Object.keys(state.groups).filter((gid) => !groupOf(gid))
    const areaAt = (gid: string) => VIEW_SPOTS.findIndex((v) => AREA + v.id === gid)
    for (const gid of tops.filter(isArea).sort((a, b) => areaAt(a) - areaAt(b))) addGroup(gid, 0)
    for (const gid of tops.filter((g) => !isArea(g))) addGroup(gid, 0)
    for (const [id, r] of registry) if (!isCam(id) && !groupOf(id) && !(r.parent && registry.has(r.parent))) addTree(id, 0)
    building = 'camera'
    for (const [id, r] of registry) if (isCam(id) && !groupOf(id) && !(r.parent && registry.has(r.parent))) addTree(id, 0)
    const tabs = h('div', 'be-tabs')
    const tabButtons = (['scene', 'camera'] as const).map((t) => {
      const b = h('button', 'be-tab', t === 'scene' ? T().sceneHead : T().cameraHead) as HTMLButtonElement
      b.onclick = () => { listTab = t; showRows?.() }
      tabs.appendChild(b)
      return [t, b] as const
    })
    // (only the rows of the tab shown, and of those only what's not folded away in a group, or (searching) what the search finds, folded or not)
    showRows = () => {
      const q = find.value.trim().toLowerCase()
      for (const [id, row] of rows) {
        const shown = q ? (row.textContent ?? id).toLowerCase().includes(q) : (rowUnder.get(id) ?? []).every((g) => open.has(g))
        row.style.display = rowTab.get(id) === listTab && shown ? '' : 'none'
        const fold = row.querySelector<HTMLElement>('.be-fold')
        if (fold) withGlyph(fold, open.has(id) ? 'caretD' : 'caretR', '', 10)
      }
      for (const [t, b] of tabButtons) b.classList.toggle('on', t === listTab)
    }
    find.oninput = () => showRows?.()
    out.append(find, tabs, list)
    // (the list taller or shorter by the grip under it, to see more of it at once; the height kept for next time)
    const lgrip = h('div', 'be-lgrip')
    lgrip.title = T().resize
    const keptLH = Number(localStorage.getItem(KEY_LH) ?? 0)
    const fitL = (px: number) => Math.max(90, Math.min(window.innerHeight - 260, px))
    if (keptLH > 0 && !TOOL_PAGE) list.style.height = `${fitL(keptLH)}px`
    lgrip.onpointerdown = (e) => {
      e.preventDefault(); e.stopPropagation()
      const y0 = e.clientY, h0 = list.offsetHeight
      lgrip.setPointerCapture(e.pointerId)
      lgrip.onpointermove = (m) => { list.style.height = `${fitL(h0 + (m.clientY - y0))}px` }
      lgrip.onpointerup = () => {
        lgrip.onpointermove = null; lgrip.onpointerup = null
        try { localStorage.setItem(KEY_LH, String(list.offsetHeight)) } catch { /* (not kept) */ }
      }
    }
    out.appendChild(lgrip)
    // Transform: what's chosen, then Location, Rotation, Scale each as X / Y / Z stacked, a reset beside each
    const tr = section(T().transform)
    // (which axes the handles and the place fields go by, always in sight, a click switches them)
    spaceBadge = h('button', 'be-space') as HTMLButtonElement
    spaceBadge.onclick = () => setSpace(state.space === 'local' ? 'world' : 'local')
    tr.appendChild(spaceBadge)
    info = h('div', 'be-name') as HTMLDivElement
    tr.appendChild(info)
    fields = []
    const group = (label: string, step: string, get: (id: string) => V3, set: (id: string, v: V3) => void, rest: V3, stepper = false) => {
      const g = h('div', 'be-grp'), gl = h('div', 'be-gl', label)
      const back = h('button') as HTMLButtonElement
      withGlyph(back, 'undo', '', 11)
      back.title = T().resetRow(label)
      back.onclick = () => { const id = state.selected; if (id) { beginChange(); set(id, [...rest] as V3); save() } }
      gl.appendChild(back)
      g.appendChild(gl)
      ;['X', 'Y', 'Z'].forEach((axis, k) => {
        const f = h('label', `be-f ${axis.toLowerCase()}`)
        f.appendChild(h('b', '', axis))
        const inp = document.createElement('input')
        inp.type = 'number'
        inp.step = step
        inp.oninput = () => {
          const id = state.selected
          if (!id || inp.value === '' || Number.isNaN(Number(inp.value))) return
          const v = [...get(id)] as V3
          v[k] = Number(inp.value)
          set(id, v)
        }
        inp.onfocus = () => beginChange()
        inp.onchange = () => save()
        f.appendChild(inp)
        if (stepper) {
          // (the scale rows: − and + beside each axis, a twentieth smaller or bigger along it; its letter picks the axis for the − and + keys)
          const minus = h('button', 'be-st1', '−') as HTMLButtonElement, plus = h('button', 'be-st1', '+') as HTMLButtonElement
          minus.title = T().shrink(axis); plus.title = T().grow(axis)
          minus.onclick = () => nudgeScale(-1, k as 0 | 1 | 2); plus.onclick = () => nudgeScale(1, k as 0 | 1 | 2)
          f.append(minus, plus)
          f.firstElementChild!.addEventListener('click', () => setScaleAxis(k as 0 | 1 | 2))
          ;(f.firstElementChild as HTMLElement).style.cursor = 'pointer'
          ;(f.firstElementChild as HTMLElement).title = T().pickAxis(axis)
        }
        g.appendChild(f)
        fields.push(inp)
      })
      tr.appendChild(g)
    }
    // (each read from the piece's zero (its frozen place, turn and size, if it has one) and written back onto it)
    group(T().location, '0.01', readLoc, (id, v) => { const z = zeroOf(id).o, w = fromRoom(id, v); moveTo(id, [w[0] + z[0], w[1] + z[1], w[2] + z[2]]) }, [0, 0, 0])
    group(T().rotation, '5', readRot, (id, v) => { const z = zeroOf(id).r; turnTo(id, [v[0] + z[0], v[1] + z[1], v[2] + z[2]]) }, [0, 0, 0])
    group(T().scale, '0.05', readScale, (id, v) => { const z = zeroOf(id).s; scaleTo(id, [v[0] * z[0], v[1] * z[1], v[2] * z[2]]) }, [1, 1, 1], true)
    // (the keys, as in Maya, at a glance)
    // (each key and what it does a chip of its own, never broken across a line (the owner's: nothing on two lines); the chips flow on)
    const keys = h('div', 'be-keys')
    // (on a Mac, Ctrl is ⌘ (the owner's))
    const mac = isMac(navigator.platform, navigator.userAgent)
    for (const item of T().hotkeys.split(/\n|　|\s{3,}/).map((x) => x.trim()).filter(Boolean)) {
      keys.appendChild(h('span', 'be-key', mac ? item.replace(/Ctrl\+Z／Y|Ctrl\+Z \/ Y/, '⌘+Z／⌘+Shift+Z').replace(/Ctrl/g, '⌘') : item))
    }
    tr.appendChild(keys)
    // Render: how the chosen piece is drawn (its shading, its material, its outline, its shadows), for it alone (a group: each of its members)
    const rs = section(T().render)
    rs.title = T().renderTip
    const rsNote = h('div', 'be-note', T().renderNone)
    rs.appendChild(rsNote)
    const targets = () => { const id = state.selected; return !id ? [] : leavesOf(state.groups, id) }
    type Opt = { label: string; key: keyof RenderPref; choices: [string, RenderPref[keyof RenderPref]][] }
    const opts: Opt[] = [
      { label: T().shade, key: 'shade', choices: [[T().shadeSmooth, 'smooth'], [T().shadeFlat, 'flat']] },
      { label: T().look, key: 'look', choices: [[T().lookKeep, 'keep'], [T().lookToon, 'toon'], [T().lookReal, 'real'], [T().lookUnlit, 'unlit']] },
      { label: T().ink, key: 'ink', choices: [[T().on, true], [T().off, false]] },
      { label: T().cast, key: 'cast', choices: [[T().on, true], [T().off, false]] },
      { label: T().receive, key: 'receive', choices: [[T().on, true], [T().off, false]] },
    ]
    const chips: { key: keyof RenderPref; value: RenderPref[keyof RenderPref]; el: HTMLButtonElement }[] = []
    for (const o of opts) {
      const row = h('div', 'be-rrow')
      row.appendChild(h('span', 'be-rl', o.label))
      for (const [text, value] of o.choices) {
        const b = h('button', 'be-chip', text) as HTMLButtonElement
        b.onclick = () => { for (const id of targets()) setRenderPref(id, { [o.key]: value } as RenderPref) }
        row.appendChild(b)
        chips.push({ key: o.key, value, el: b })
      }
      rs.appendChild(row)
    }
    const rReset = h('button', 'be-btn', T().renderReset) as HTMLButtonElement
    rReset.onclick = () => { for (const id of targets()) clearRenderPref(id) }
    rs.appendChild(rReset)
    renderView = () => {
      const ids = targets()
      const p = ids.length ? renderPrefOf(ids[0]) : {}
      rsNote.style.display = ids.length ? 'none' : ''
      rReset.disabled = !ids.length
      for (const c of chips) {
        c.el.disabled = !ids.length
        c.el.classList.toggle('on', !!ids.length && (p[c.key] ?? RENDER_DEFAULT[c.key]) === c.value)
      }
    }
    const foot = h('div', 'be-foot')
    const mk = (text: string, title: string, fn: () => void, cls = '') => {
      const b = h('button', cls, text) as HTMLButtonElement
      b.title = title
      b.onclick = fn
      return b
    }
    foot.append(
      mk(T().freeze, T().freezeTip, () => freezeSelected()),
      mk(T().pivotHome, T().pivotHomeTip, () => resetPivot('foot')),
      mk(T().group, T().groupTip, makeGroup),
      mk(T().ungroup, T().ungroupTip, () => dissolveGroup()),
      mk(T().rename, T().renameTip, () => { const g = state.selected ? state.groups[state.selected] : null; if (g) { const n = window.prompt(T().renamePrompt, g.name); if (n) renameGroup(state.selected!, n) } }),
      mk(T().undo, 'Ctrl+Z', undo), mk(T().redo, 'Ctrl+Y', redo),
      // (item 1799: what's chosen saved as a 3D model, or the whole shop)
      mk(T().exportGlb, T().exportGlbTip, () => { void import('./editor/exportModel').then((m) => m.exportNow()) }),
      mk(T().resetAll, T().resetAllTip, () => { if (window.confirm(T().resetAllAsk)) resetAll() }, 'warn'),
      // (the editor never leaves editing: it saves and discards where it is (item 178))
      TOOL_PAGE ? mk(T().discard, T().discardTip, discardEdit) : mk(T().cancel, T().cancelTip, () => cancelEdit()),
      TOOL_PAGE ? mk(T().save, T().saveTip, saveEdit, 'ok') : mk(T().confirm, T().confirmTip, () => confirmEdit(), 'ok'),
    )
    main.append(head, body, foot)
    el.append(bar, main)
    // (the editor: its tools along the top bar, its outliner down the left (EditorShell's places for them))
    if (TOOL_PAGE) {
      document.getElementById('bt-tools')?.replaceChildren(bar)
      document.getElementById('bt-left')?.replaceChildren(out.parentElement!)
    }
    document.body.appendChild(el)
    built = sig
  }
  ;(['select', 'move', 'rotate', 'scale'] as Tool[]).forEach((t, k) => toolButtons[k]?.classList.toggle('on', state.tool === t))
  if (spaceBadge) {
    withGlyph(spaceBadge, state.space === 'world' ? 'globe' : 'box', state.space === 'world' ? T().spaceBadgeWorld : T().spaceBadgeLocal, 12)
    spaceBadge.title = T().spaceBadgeTip
    spaceBadge.classList.toggle('local', state.space === 'local')
  }
  if (spaceButton) spaceButton.classList.toggle('local', state.space === 'local')
  if (spaceButton) { spaceButton.textContent = state.space === 'local' ? T().spaceLocalShort : T().spaceWorldShort; spaceButton.title = state.space === 'local' ? T().spaceLocal : T().spaceWorld }
  if (pivotButton) { pivotButton.textContent = 'D'; pivotButton.title = T().pivot; pivotButton.classList.toggle('on', state.pivotMode) }
  if (pathsButton) { pathsButton.title = T().paths; pathsButton.classList.toggle('on', state.paths) }
  if (zoneButton) { zoneButton.title = T().zoneAdd; zoneButton.style.display = state.paths ? '' : 'none' }
  if (gridButton) { gridButton.title = T().grid; gridButton.classList.toggle('on', state.grid) }
  shadeButtons.forEach((b, k) => { const s = SHADES[k]; b.classList.toggle('on', state.shade === s); b.title = T().shadeKey(T().shades[s], k + 1) })
  for (const [id, row] of rows) { row.classList.toggle('on', state.selected === id); row.classList.toggle('multi', state.picked.includes(id)); row.classList.toggle('off', state.hidden.includes(id)) }
  // (a new pick shows its own tab: a camera picked in the scene brings up the cameras)
  if (state.selected !== tabFollows) {
    tabFollows = state.selected
    const t = state.selected ? rowTab.get(state.selected) : undefined
    if (t) listTab = t
    // (and the groups it's in opened, so its row is there to see, scrolled to)
    const under = state.selected ? rowUnder.get(state.selected) ?? [] : []
    if (under.some((g) => !open.has(g))) { for (const g of under) open.add(g); keepOpen() }
    const row = state.selected ? rows.get(state.selected) : undefined
    if (row) requestAnimationFrame(() => row.scrollIntoView({ block: 'nearest' }))
  }
  showRows?.()
  if (summary) {
    // (how much furniture there is: every piece that can be taken hold of, how many have been moved, turned or sized from where they began, and the groups)
    const pieces = [...registry.keys()]
    const moved = pieces.filter((id) => offsetOf(id).some((v) => Math.abs(v) > 1e-6) || rotationOf(id).some((v) => Math.abs(v) > 1e-6) || scaleOf(id).some((v) => Math.abs(v - 1) > 1e-6)).length
    summary.textContent = T().summary(pieces.length, moved, Object.keys(state.groups).length)
  }
  el?.querySelectorAll('.be-grp:last-of-type .be-f').forEach((f, k) => f.classList.toggle('axon', scaleAxis === k))
  renderView?.()
  if (info) {
    const id = state.selected
    const r = id ? registry.get(id) : null
    info.innerHTML = id ? `${state.groups[id] ? glyphSvg('group', 11) + ' ' + pieceName(state.groups[id].name, lang) + T().groupMark : r ? pieceName(r.label, lang) : id}` : `<em>${T().nothing}</em>`
    const st = id ? statsOf(id) : null
    if (st) info.innerHTML += `<div class="be-stats">${T().stats(st.tris, st.verts, st.meshes)}</div>`
    // (the others picked with it, moved, turned and sized along with it (item 280))
    const along = id ? alongWith(id).length : 0
    if (along) info.innerHTML += `<div class="be-stats">${T().alongWith(along)}</div>`
    const values = id ? [...readLoc(id), ...readRot(id), ...readScale(id)] : []
    fields.forEach((f, k) => {
      f.disabled = !id
      if (id && document.activeElement !== f) f.value = k < 3 ? values[k].toFixed(3) : k < 6 ? values[k].toFixed(0) : values[k].toFixed(2)
      if (!id) f.value = ''
    })
  }
}

// (the Render section follows its settings as they change)
const offRenderPrefs = onRenderPrefs(() => { if (state.on) panel() })

/** whether keys pressed there are words being written. (Item 2026: a slider's not one: the last one moved keeps the keys, and G after it, back to the game to
 * see what it did, did nothing) */
export const typedInto = (t: EventTarget | null) => (t instanceof HTMLInputElement && !/^(range|checkbox|radio|button|color)$/.test(t.type)) || t instanceof HTMLTextAreaElement || (t instanceof HTMLElement && t.isContentEditable)

// ---- the key (once, whichever pieces are mounted)
if (typeof window !== 'undefined') {
  const onKey = (e: KeyboardEvent) => {
    const typing = typedInto(e.target)
    // (Ctrl+Z / Ctrl+Y in edit mode, unless it's text being typed into a field, which has its own)
    if ((e.ctrlKey || e.metaKey) && state.on && !typing) {
      const k = e.key.toLowerCase()
      if (k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return }
      if (k === 'y') { e.preventDefault(); redo(); return }
      // (the editor: Ctrl+S saves, as every editor's does (not the browser's saving of the page))
      if (k === 's' && TOOL_PAGE) { e.preventDefault(); saveEdit(); return }
    }
    // (H hides what's chosen, Alt+H shows all that's hidden: by the key's place, as Alt+H types another letter on a Mac)
    if (state.on && !typing && !e.repeat && !e.ctrlKey && !e.metaKey && e.code === 'KeyH') { e.preventDefault(); if (e.altKey) showHidden(); else hideSelected(); return }
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    if (state.on && !typing) {
      const k = e.key.toLowerCase()
      // (X, Y, Z choose the axis the + and - keys scale along (again, all three together); + and - scale the chosen piece)
      if (k === 'x' || k === 'y' || k === 'z') { e.preventDefault(); setScaleAxis(({ x: 0, y: 1, z: 2 } as const)[k]); return }
      // (as Maya's + and -: the handles bigger or smaller on the screen, not the piece; the panel's − / + scale the piece)
      if (k === '+' || k === '=') { e.preventDefault(); setGizmoSize(1); return }
      if (k === '-' || k === '_') { e.preventDefault(); setGizmoSize(-1); return }
      if (k === 'd') { e.preventDefault(); togglePivotMode(); return }
      // (as in Maya: Q select, W move, E rotate, R scale; the tool's key pressed again while it's on flips its axes between the world's and the
      // object's own, as Maya's W/E held for its marking menu does; 1 to 5 the ways the scene's drawn)
      const t: Tool | null = k === 'q' ? 'select' : k === 'w' ? 'move' : k === 'e' ? 'rotate' : k === 'r' ? 'scale' : null
      if (t) {
        e.preventDefault()
        if (t === state.tool && t !== 'select') setSpace(state.space === 'local' ? 'world' : 'local')
        else setTool(t)
        return
      }
      // (as in Maya: F frames what's picked, A the whole shop, Esc lets go of it)
      if (k === 'f') { e.preventDefault(); frameSelected(); return }
      if (k === 'a') { e.preventDefault(); window.dispatchEvent(new CustomEvent('edit-frame-all')); return }
      // (Esc: lets go of what's picked; with nothing picked, leaves the developer mode, as G does)
      // (in the editor it never leaves: it's always editing there)
      if (k === 'escape') { e.preventDefault(); if (state.selected || state.picked.length) { state.picked = []; select(null) } else if (!TOOL_PAGE) toggleEdit(); return }
      // (Delete: a keep-clear patch chosen, taken up (item 168))
      if ((k === 'delete' || k === 'backspace') && state.selected?.startsWith('pathzone-')) { e.preventDefault(); removeZone(state.selected); return }
      // (and a waypoint (item 189))
      if ((k === 'delete' || k === 'backspace') && state.selected?.startsWith('pathvia-')) { e.preventDefault(); removeVia(state.selected); return }
      // (1 to 5: the ways the scene's drawn (item 191; 4 the wireframe still, as Maya's))
      const sh = k.length === 1 ? '12345'.indexOf(k) : -1
      if (sh >= 0) { e.preventDefault(); setShade(SHADES[sh]); return }
    }
    if ((e.key !== 'g' && e.key !== 'G') || typing) return
    // (G: the developer mode on and off right here, at once (item 233, the owner's 「現在按下G會載入，能否像之前那樣直接使用???」: since item 178
    // it opened the shop's editor in a tab of its own, the whole shop loaded again); Shift+G opens that editor. In the editor it's always on)
    if (TOOL_PAGE) return
    if (e.shiftKey && !state.on) openEditor()
    else toggleEdit()
  }
  window.addEventListener('keydown', onKey)
  // (a hot update swaps this module for a new copy: the old one's key let go of (or G was heard by every copy left behind, each with its own
  // developer mode, one more with every edit), its panel and notice taken away)
  replaces(import.meta.hot, () => { window.removeEventListener('keydown', onKey); offRenderPrefs(); el?.remove(); toastEl?.remove() })
  if (import.meta.env?.DEV) (window as unknown as { __edit?: unknown }).__edit = { groupFrame, framesOf: (id: string) => [frames.get(id), framesObj.get(id)], get: getEdit, moveTo, turnTo, setPivot, resetPivot, resetAllPivots, select, toggle: toggleEdit, resetAll, areaCheck, confirm: confirmEdit, cancel: cancelEdit, setLocked, undo, redo, setTool, setPaths, setGrid, frame: (id: string) => frames.get(id), cams: () => viewCams?.() }
}
