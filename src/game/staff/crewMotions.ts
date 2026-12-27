// The staff's motions, as they're made (items 1828, 1829): for each thing a figure does, the acting laid over it (acting.ts). The numbers here
// are the shop's own; what's changed in developer mode's motion editor is kept in the browser over them (scene/people/crewMotionStore) till
// it's put here. Times run 0..1 over the job's own beat, the hands' touch where the job has it: what they do in between is the acting's.
import type { Motion } from './acting'

export type CrewMotionId =
  | 'stand' | 'sit' | 'walk' | 'greet'
  | 'take' | 'skewer' | 'lay' | 'turn' | 'fan' | 'season' | 'baste' | 'dust' | 'lift' | 'plate' | 'coal' | 'watch' | 'rush'
  | 'chop' | 'straighten' | 'gather' | 'press' | 'stir' | 'toss' | 'grate' | 'shape' | 'scoop' | 'pour' | 'splash' | 'drain' | 'heave'
  | 'serve' | 'clear' | 'wipe' | 'wash' | 'till'
  | 'slideOpen' | 'slideShut' | 'shoveDoor'
  | 'sweat' | 'neck' | 'clack' | 'swap' | 'peer' | 'nodTo' | 'reachUp'
/** a motion's names, and whose it is: by the fire, at the board and the kitchen's counter, about the floor, at a door or a lid, anyone's, one of the small things between jobs */
export type MotionName = { id: CrewMotionId; at: 'fire' | 'kitchen' | 'floor' | 'door' | 'any' | 'break'; zh: string; ja: string; en: string }
export const CREW_MOTION_NAMES: readonly MotionName[] = [
  { id: 'take', at: 'fire', zh: '拿料', ja: '材料を取る', en: 'Take food' },
  { id: 'skewer', at: 'fire', zh: '穿串', ja: '串を打つ', en: 'Skewer' },
  { id: 'lay', at: 'fire', zh: '上火', ja: '火にかける', en: 'Put on grill' },
  { id: 'turn', at: 'fire', zh: '翻面', ja: '裏返す', en: 'Turn over' },
  { id: 'fan', at: 'fire', zh: '搧風', ja: 'あおぐ', en: 'Fan coals' },
  { id: 'season', at: 'fire', zh: '撒調味', ja: '塩を振る', en: 'Season' },
  { id: 'baste', at: 'fire', zh: '刷醬', ja: 'タレを塗る', en: 'Baste' },
  { id: 'dust', at: 'fire', zh: '撒粉', ja: '粉を振る', en: 'Dust' },
  { id: 'lift', at: 'fire', zh: '取下', ja: '火から下ろす', en: 'Take off grill' },
  { id: 'plate', at: 'fire', zh: '裝盤', ja: '盛り付け', en: 'Plate up' },
  { id: 'coal', at: 'fire', zh: '夾炭', ja: '炭をつぐ', en: 'Add charcoal' },
  { id: 'watch', at: 'fire', zh: '顧火（閒）', ja: '火の番・暇', en: 'Watch (slack)' },
  { id: 'rush', at: 'fire', zh: '顧火（忙）', ja: '火の番・忙', en: 'Watch (busy)' },
  { id: 'chop', at: 'kitchen', zh: '切菜', ja: '刻む', en: 'Chop' },
  { id: 'straighten', at: 'kitchen', zh: '順直魚身', ja: '魚を整える', en: 'Straighten' },
  { id: 'gather', at: 'kitchen', zh: '推攏肉塊', ja: '肉を寄せる', en: 'Push together' },
  { id: 'press', at: 'kitchen', zh: '按平', ja: '押さえる', en: 'Press down' },
  { id: 'stir', at: 'kitchen', zh: '攪拌', ja: 'かき混ぜる', en: 'Stir' },
  { id: 'toss', at: 'kitchen', zh: '翻鍋', ja: '鍋を振る', en: 'Toss the pan' },
  { id: 'grate', at: 'kitchen', zh: '磨泥', ja: 'おろす', en: 'Grate' },
  { id: 'shape', at: 'kitchen', zh: '捏飯糰', ja: 'おにぎり', en: 'Shape rice' },
  { id: 'scoop', at: 'kitchen', zh: '舀', ja: 'すくう', en: 'Scoop' },
  { id: 'pour', at: 'kitchen', zh: '倒', ja: '注ぐ', en: 'Pour' },
  { id: 'splash', at: 'kitchen', zh: '潑水', ja: '水を打つ', en: 'Splash water' },
  { id: 'drain', at: 'kitchen', zh: '瀝油', ja: '油を切る', en: 'Drain oil' },
  { id: 'heave', at: 'kitchen', zh: '扛起來', ja: '持ち上げる', en: 'Heave up' },
  { id: 'serve', at: 'floor', zh: '上菜', ja: '配膳', en: 'Serve' },
  { id: 'clear', at: 'floor', zh: '收盤', ja: '皿を下げる', en: 'Clear' },
  { id: 'wipe', at: 'floor', zh: '擦桌', ja: '拭く', en: 'Wipe down' },
  { id: 'wash', at: 'floor', zh: '洗碗', ja: '皿洗い', en: 'Wash up' },
  { id: 'till', at: 'floor', zh: '結帳', ja: '会計', en: 'At the till' },
  { id: 'slideOpen', at: 'door', zh: '開拉門', ja: '引き戸を開ける', en: 'Slide a door open' },
  { id: 'slideShut', at: 'door', zh: '關拉門', ja: '引き戸を閉める', en: 'Slide a door shut' },
  { id: 'shoveDoor', at: 'door', zh: '頂門', ja: '肩で開ける', en: 'Shoulder a door' },
  { id: 'stand', at: 'any', zh: '站著', ja: '立つ', en: 'Stand' },
  { id: 'sit', at: 'floor', zh: '坐著', ja: '座る', en: 'Sit' },
  { id: 'walk', at: 'any', zh: '走路', ja: '歩く', en: 'Walk' },
  { id: 'greet', at: 'any', zh: '打招呼', ja: 'あいさつ', en: 'Greet' },
  { id: 'sweat', at: 'break', zh: '擦汗', ja: '汗を拭く', en: 'Wipe the brow' },
  { id: 'neck', at: 'break', zh: '扭脖子', ja: '首を回す', en: 'Roll the neck' },
  { id: 'swap', at: 'break', zh: '換手', ja: '持ち替える', en: 'Change hands' },
  { id: 'clack', at: 'break', zh: '敲夾子', ja: 'トング鳴らし', en: 'Clack tongs' },
  { id: 'peer', at: 'break', zh: '彎腰看火', ja: '火をのぞく', en: 'Check coals' },
  { id: 'nodTo', at: 'break', zh: '跟旁邊點頭', ja: '隣にうなずく', en: 'Nod to crew' },
  { id: 'reachUp', at: 'break', zh: '伸展', ja: '伸び', en: 'Stretch up' },
]

/** (item 2026) those that take as long as they're made to (their `s`): the rest go with the job they're part of, as long as that takes */
export const OWN_LENGTH: ReadonlySet<CrewMotionId> = new Set(['slideOpen', 'slideShut', 'shoveDoor', 'stand', 'sit', 'watch', 'rush', 'wipe', 'sweat', 'neck', 'swap', 'clack', 'peer', 'nodTo', 'reachUp'])

export const CREW_MOTIONS: Record<CrewMotionId, Motion> = {
  // (item 2026: a sliding door drawn open with the right hand on its pull, to their left (the other hand: the other way about). `grip`, the hand on it; `door`, how much of its way it's drawn by then:
  // let go of on the go, it rolls the rest of it by itself (game/world/doorHands). Out to the pull; the fingers hooked in it, a give at the knees; drawn, slow and then quick, their weight going over
  // with it; let go of, and up again)
  slideOpen: { s: 1.5, tracks: {
    grip: [{ t: 0, v: 0 }, { t: 0.2, v: 1 }, { t: 0.64, v: 1 }, { t: 0.84, v: 0 }], door: [{ t: 0.2, v: 0 }, { t: 0.31, v: 0 }, { t: 0.64, v: 0.5, e: 'hit' }],
    nod: [{ t: 0, v: 0 }, { t: 0.18, v: 0.06 }, { t: 0.3, v: 0.11 }, { t: 0.62, v: 0.02 }, { t: 0.82, v: -0.02 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.17, v: -0.015 }, { t: 0.3, v: 0.075 }, { t: 0.6, v: -0.03 }, { t: 0.82, v: 0.012 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.2, v: 0.05 }, { t: 0.31, v: 0.065 }, { t: 0.63, v: -0.1 }, { t: 0.86, v: 0.02 }, { t: 1, v: 0 }], twist: [{ t: 0, v: 0 }, { t: 0.2, v: -0.12 }, { t: 0.31, v: -0.15 }, { t: 0.64, v: 0.2 }, { t: 0.88, v: -0.03 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.14, v: 0.12 }, { t: 0.34, v: 0.14 }, { t: 0.66, v: 0.02 }, { t: 1, v: 0 }], ht: [{ t: 0, v: 0 }, { t: 0.12, v: -0.22 }, { t: 0.34, v: -0.2 }, { t: 0.62, v: 0.12 }, { t: 0.84, v: 0 }, { t: 1, v: 0 }],
    rx: [{ t: 0, v: 0 }, { t: 0.3, v: 0.01 }, { t: 0.62, v: 0.05 }, { t: 0.9, v: 0 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.3, v: -0.015 }, { t: 0.62, v: 0.07 }, { t: 0.88, v: -0.01 }, { t: 1, v: 0 }],
    lx: [{ t: 0, v: 0 }, { t: 0.3, v: 0.01 }, { t: 0.62, v: 0.05 }, { t: 0.9, v: 0 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.3, v: -0.015 }, { t: 0.62, v: 0.07 }, { t: 0.88, v: -0.01 }, { t: 1, v: 0 }] } },
  // (turned back round to it: the same again the other way, softer: the last of it let run home by itself)
  slideShut: { s: 1.45, tracks: {
    grip: [{ t: 0, v: 0 }, { t: 0.22, v: 1 }, { t: 0.66, v: 1 }, { t: 0.86, v: 0 }], door: [{ t: 0.22, v: 0 }, { t: 0.31, v: 0 }, { t: 0.66, v: 0.52, e: 'hit' }],
    nod: [{ t: 0, v: 0 }, { t: 0.2, v: 0.05 }, { t: 0.31, v: 0.08 }, { t: 0.66, v: 0.04 }, { t: 0.86, v: -0.01 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.18, v: -0.01 }, { t: 0.31, v: 0.05 }, { t: 0.62, v: -0.02 }, { t: 0.84, v: 0.02 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.22, v: 0.05 }, { t: 0.32, v: 0.06 }, { t: 0.66, v: -0.08 }, { t: 0.88, v: 0.01 }, { t: 1, v: 0 }], twist: [{ t: 0, v: 0 }, { t: 0.22, v: -0.14 }, { t: 0.32, v: -0.15 }, { t: 0.67, v: 0.18 }, { t: 0.9, v: 0 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.16, v: 0.1 }, { t: 0.36, v: 0.12 }, { t: 0.72, v: 0.08 }, { t: 0.84, v: 0.14 }, { t: 1, v: 0 }], ht: [{ t: 0, v: 0 }, { t: 0.14, v: -0.2 }, { t: 0.36, v: -0.16 }, { t: 0.68, v: 0.14 }, { t: 0.88, v: 0.02 }, { t: 1, v: 0 }],
    rx: [{ t: 0, v: 0 }, { t: 0.62, v: 0.04 }, { t: 0.9, v: 0 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.31, v: -0.01 }, { t: 0.64, v: 0.05 }, { t: 0.9, v: 0 }, { t: 1, v: 0 }],
    lx: [{ t: 0, v: 0 }, { t: 0.62, v: 0.04 }, { t: 0.9, v: 0 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.31, v: -0.01 }, { t: 0.64, v: 0.05 }, { t: 0.9, v: 0 }, { t: 1, v: 0 }] } },
  // (their arms full: side on to it, a shoulder up against it (`grip`), a give, and along with it a step or two; left to roll on)
  shoveDoor: { s: 1.7, tracks: {
    grip: [{ t: 0, v: 0 }, { t: 0.26, v: 1 }, { t: 0.66, v: 1 }, { t: 0.88, v: 0 }], door: [{ t: 0.26, v: 0 }, { t: 0.35, v: 0 }, { t: 0.66, v: 0.42, e: 'hit' }],
    nod: [{ t: 0, v: 0 }, { t: 0.24, v: -0.03 }, { t: 0.35, v: 0.03 }, { t: 0.62, v: 0.13 }, { t: 0.86, v: 0.01 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.2, v: -0.01 }, { t: 0.35, v: 0.09 }, { t: 0.62, v: -0.02 }, { t: 0.86, v: 0.02 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.26, v: 0.1 }, { t: 0.36, v: 0.14 }, { t: 0.64, v: 0.12 }, { t: 0.88, v: -0.01 }, { t: 1, v: 0 }], up: [{ t: 0, v: 0 }, { t: 0.42, v: 0.012 }, { t: 0.5, v: 0 }, { t: 0.58, v: 0.014 }, { t: 0.68, v: 0 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.2, v: 0.06 }, { t: 0.36, v: 0.14 }, { t: 0.66, v: 0.04 }, { t: 1, v: 0 }], ht: [{ t: 0, v: 0 }, { t: 0.18, v: -0.25 }, { t: 0.4, v: -0.18 }, { t: 0.7, v: 0.05 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.34, v: -0.07 }, { t: 0.66, v: -0.04 }, { t: 1, v: 0 }] } },
  // (weight going from one foot to the other, a breath, a look round now and then: never quite still)
  stand: { s: 5.2, loop: true, tracks: {
    up: [{ t: 0.2, v: 0.004 }, { t: 0.7, v: -0.004 }], squash: [{ t: 0.08, v: -0.01 }, { t: 0.32, v: 0.016 }, { t: 0.58, v: -0.01 }, { t: 0.84, v: 0.016 }], sway: [{ t: 0.06, v: 0.045 }, { t: 0.34, v: 0.05 }, { t: 0.5, v: -0.04 }, { t: 0.88, v: -0.045 }], twist: [{ t: 0.14, v: 0.06 }, { t: 0.36, v: 0.05 }, { t: 0.58, v: -0.06 }, { t: 0.86, v: -0.04 }],
    hs: [{ t: 0.1, v: -0.05 }, { t: 0.38, v: -0.03 }, { t: 0.56, v: 0.06 }, { t: 0.9, v: 0.03 }], hn: [{ t: 0.2, v: 0.02 }, { t: 0.45, v: 0.07 }, { t: 0.62, v: 0 }, { t: 0.94, v: 0.06 }], ht: [{ t: 0.16, v: 0.1 }, { t: 0.4, v: 0.08 }, { t: 0.6, v: -0.12 }, { t: 0.85, v: -0.05 }],
    ry: [{ t: 0.15, v: 0.014 }, { t: 0.42, v: -0.01 }, { t: 0.65, v: 0.02 }, { t: 0.92, v: -0.008 }], ly: [{ t: 0.2, v: -0.01 }, { t: 0.5, v: 0.018 }, { t: 0.8, v: -0.008 }], rz: [{ t: 0.2, v: 0.01 }, { t: 0.7, v: -0.012 }], lz: [{ t: 0.1, v: -0.012 }, { t: 0.6, v: 0.014 }] } },
  // (sat, from the waist up: the seat has the rest of them, the counter their hands)
  sit: { s: 6.4, loop: true, tracks: {
    bend: [{ t: 0.15, v: 0.018 }, { t: 0.42, v: -0.012 }, { t: 0.7, v: 0.03 }, { t: 0.92, v: 0 }], twist: [{ t: 0.1, v: 0.045 }, { t: 0.4, v: 0.055 }, { t: 0.56, v: -0.045 }, { t: 0.9, v: -0.035 }],
    hs: [{ t: 0.12, v: 0.05 }, { t: 0.4, v: 0.04 }, { t: 0.58, v: -0.06 }, { t: 0.92, v: -0.03 }], hn: [{ t: 0.2, v: 0.02 }, { t: 0.45, v: 0.07 }, { t: 0.62, v: 0 }, { t: 0.94, v: 0.06 }],
    ht: [{ t: 0.16, v: -0.06 }, { t: 0.4, v: -0.09 }, { t: 0.54, v: 0.1 }, { t: 0.82, v: 0.07 }] } },
  // (t the step's own: a left and a right to a round, the +x hand forward at 0.75, the other at 0.25. The shoulders round against the hips with the hands,
  // the head kept to where they're going, a dip onto each foot and up off it)
  walk: { s: 0.7, loop: true, tracks: {
    up: [{ t: 0, v: -0.004 }, { t: 0.25, v: 0.012 }, { t: 0.5, v: -0.004 }, { t: 0.75, v: 0.012 }], squash: [{ t: 0.04, v: 0.02 }, { t: 0.28, v: -0.014 }, { t: 0.54, v: 0.02 }, { t: 0.78, v: -0.014 }], twist: [{ t: 0.25, v: 0.11 }, { t: 0.75, v: -0.11 }], sway: [{ t: 0.12, v: -0.025 }, { t: 0.62, v: 0.025 }], nod: [{ t: 0, v: 0.02 }, { t: 0.5, v: 0.02 }],
    ht: [{ t: 0.27, v: -0.07 }, { t: 0.77, v: 0.07 }], hs: [{ t: 0.2, v: 0.04 }, { t: 0.7, v: -0.04 }], hn: [{ t: 0.05, v: 0.035 }, { t: 0.3, v: 0 }, { t: 0.55, v: 0.035 }, { t: 0.8, v: 0 }],
    rz: [{ t: 0.25, v: -0.06 }, { t: 0.75, v: 0.07 }], ry: [{ t: 0.25, v: 0.01 }, { t: 0.5, v: -0.012 }, { t: 0.75, v: 0.035 }], rw: [{ t: 0.25, v: -0.15 }, { t: 0.75, v: 0.35 }], lz: [{ t: 0.25, v: 0.07 }, { t: 0.75, v: -0.06 }], ly: [{ t: 0.25, v: 0.035 }, { t: 0.5, v: -0.012 }, { t: 0.75, v: 0.01 }], lw: [{ t: 0.25, v: 0.35 }, { t: 0.75, v: -0.15 }] } },
  // (a nod to one of their own near them: the chin up, down with the shoulders after it and up again, a hand lifted from their side if it's free)
  greet: { s: 0.95, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.18, v: -0.03 }, { t: 0.44, v: 0.05 }, { t: 0.7, v: 0.01 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.18, v: -0.03 }, { t: 0.44, v: 0.035 }, { t: 0.72, v: -0.012 }, { t: 1, v: 0 }],
    bend: [{ t: 0, v: 0 }, { t: 0.2, v: -0.03 }, { t: 0.46, v: 0.08 }, { t: 0.74, v: 0.01 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.18, v: -0.13 }, { t: 0.4, v: 0.26, e: 'snap' }, { t: 0.5, v: 0.24 }, { t: 0.74, v: -0.05 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.4, v: 0.06 }, { t: 0.8, v: 0.03 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.32, v: 0.15, e: 'over' }, { t: 0.66, v: 0.13 }, { t: 1, v: 0 }], rz: [{ t: 0, v: 0 }, { t: 0.32, v: 0.08 }, { t: 0.66, v: 0.07 }, { t: 1, v: 0 }], rx: [{ t: 0, v: 0 }, { t: 0.32, v: 0.04 }, { t: 0.5, v: 0.07 }, { t: 0.66, v: 0.03 }, { t: 1, v: 0 }] } },
  // ---- by the fire (item 1829, the owner's 「目前的動作太過拘束、死板，尤其是正在燒烤的時候」): each drawn back a little first, gone into with the whole body, and
  // let settle. The hands' touches are the grill's: `lay` and `lift` go by game/staff/fireActs' carryAt (0.207 the tongs on it, 0.552 over by its
  // place, 0.793 let go of), `turn` by its flipAt (0.296 on it, 0.759 let go of), the seasonings' by its DAB_BEATS; the head's own turn
  // to what he's at isn't here (Boss's look)
  take: { s: 0.9, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.18, v: -0.05 }, { t: 0.48, v: 0.13 }, { t: 0.6, v: 0.12 }, { t: 0.86, v: -0.03 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.18, v: -0.03 }, { t: 0.48, v: 0.055 }, { t: 0.76, v: -0.035 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.2, v: -0.03 }, { t: 0.5, v: 0.06 }, { t: 0.82, v: -0.02 }, { t: 1, v: 0 }], turn: [{ t: 0, v: 0 }, { t: 0.18, v: -0.05 }, { t: 0.5, v: 0.08 }, { t: 0.84, v: -0.02 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.18, v: 0.03 }, { t: 0.48, v: 0.15 }, { t: 0.66, v: 0.12 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.5, v: 0.1 }, { t: 0.8, v: -0.05 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.28, v: 0.09 }, { t: 0.5, v: 0 }, { t: 0.78, v: 0.1 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.3, v: 0.05 }, { t: 0.5, v: 0 }, { t: 0.8, v: 0.06 }, { t: 1, v: 0 }] } },
  // (a rod pushed in, twice over: drawn back with the elbow, shoved in with the shoulder and his weight, the other hand pressing down on it)
  skewer: { s: 0.9, tracks: {
    nod: [{ t: 0, v: 0.04 }, { t: 0.22, v: 0 }, { t: 0.46, v: 0.12, e: 'hit' }, { t: 0.68, v: 0.02 }, { t: 0.94, v: 0.14, e: 'hit' }, { t: 1, v: 0.13 }],
    squash: [{ t: 0, v: 0 }, { t: 0.22, v: -0.04 }, { t: 0.46, v: 0.07, e: 'hit' }, { t: 0.68, v: -0.03 }, { t: 0.94, v: 0.08, e: 'hit' }, { t: 1, v: 0.07 }],
    turn: [{ t: 0, v: 0 }, { t: 0.22, v: 0.12 }, { t: 0.46, v: -0.07, e: 'hit' }, { t: 0.68, v: 0.1 }, { t: 0.94, v: -0.09, e: 'hit' }, { t: 1, v: -0.09 }],
    sway: [{ t: 0, v: 0 }, { t: 0.22, v: 0.05 }, { t: 0.46, v: -0.04, e: 'hit' }, { t: 0.68, v: 0.04 }, { t: 0.94, v: -0.05, e: 'hit' }, { t: 1, v: -0.05 }],
    hn: [{ t: 0, v: 0.14 }, { t: 0.46, v: 0.2 }, { t: 1, v: 0.18 }], hs: [{ t: 0, v: 0 }, { t: 0.22, v: -0.08 }, { t: 0.94, v: 0.08 }, { t: 1, v: 0.08 }],
    rx: [{ t: 0, v: 0 }, { t: 0.22, v: 0.05 }, { t: 0.46, v: 0, e: 'hit' }, { t: 0.68, v: 0.05 }, { t: 0.94, v: 0, e: 'hit' }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0.02 }, { t: 0.22, v: 0.05 }, { t: 0.46, v: 0, e: 'hit' }, { t: 0.68, v: 0.04 }, { t: 0.94, v: 0, e: 'hit' }, { t: 1, v: 0 }],
    ly: [{ t: 0, v: 0.03 }, { t: 0.2, v: 0.02 }, { t: 0.46, v: 0 }, { t: 1, v: 0 }] } },
  // (gathered over it, up with its weight, his chest back from the heat as it goes over, down into the salt with his weight on it, up and clear)
  lay: { s: 1.45, tracks: {
    squash: [{ t: 0, v: 0 }, { t: 0.19, v: 0.06 }, { t: 0.21, v: 0.06 }, { t: 0.34, v: -0.07, e: 'snap' }, { t: 0.55, v: -0.03 }, { t: 0.74, v: 0.08 }, { t: 0.793, v: 0.08 }, { t: 0.9, v: -0.035 }, { t: 1, v: 0 }],
    nod: [{ t: 0, v: 0 }, { t: 0.21, v: 0.03 }, { t: 0.37, v: -0.12 }, { t: 0.55, v: -0.08 }, { t: 0.76, v: 0.04 }, { t: 0.793, v: 0.04 }, { t: 0.92, v: -0.06 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.2, v: -0.04 }, { t: 0.4, v: 0.11 }, { t: 0.62, v: -0.03 }, { t: 0.793, v: -0.02 }, { t: 1, v: 0 }],
    turn: [{ t: 0, v: 0 }, { t: 0.2, v: -0.05 }, { t: 0.36, v: 0.09 }, { t: 0.55, v: 0 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0.05 }, { t: 0.2, v: 0.14 }, { t: 0.34, v: -0.08 }, { t: 0.55, v: 0.03 }, { t: 0.76, v: 0.17 }, { t: 0.86, v: 0.15 }, { t: 1, v: 0.02 }],
    hs: [{ t: 0, v: 0 }, { t: 0.2, v: 0.05 }, { t: 0.42, v: -0.08 }, { t: 0.78, v: 0.08 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.09, v: 0.07 }, { t: 0.2, v: 0 }, { t: 0.38, v: 0.1 }, { t: 0.55, v: 0.02 }, { t: 0.8, v: 0 }, { t: 0.9, v: 0.09 }, { t: 1, v: 0 }], rz: [{ t: 0, v: 0 }, { t: 0.2, v: 0 }, { t: 0.36, v: -0.05 }, { t: 0.55, v: 0.02 }, { t: 0.8, v: 0 }, { t: 0.9, v: -0.07 }, { t: 1, v: 0 }],
    lx: [{ t: 0, v: 0 }, { t: 0.2, v: 0.03 }, { t: 0.38, v: 0.15 }, { t: 0.58, v: 0.05 }, { t: 0.78, v: -0.04 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.2, v: 0.03 }, { t: 0.38, v: 0.13 }, { t: 0.58, v: 0.06 }, { t: 0.78, v: -0.03 }, { t: 0.9, v: 0.06 }, { t: 1, v: 0 }],
    lz: [{ t: 0, v: 0 }, { t: 0.2, v: 0.06 }, { t: 0.38, v: -0.06 }, { t: 0.6, v: 0.06 }, { t: 0.78, v: 0.11 }, { t: 1, v: 0 }] } },
  // (his shoulders round to it, wound up; the wrist over, his weight going across with it; a look at the side that's come up)
  turn: { s: 1.08, tracks: {
    squash: [{ t: 0, v: 0 }, { t: 0.27, v: 0.07 }, { t: 0.31, v: 0.07 }, { t: 0.5, v: -0.07, e: 'snap' }, { t: 0.68, v: 0.02 }, { t: 1, v: 0 }],
    nod: [{ t: 0, v: 0 }, { t: 0.296, v: 0.06 }, { t: 0.52, v: -0.05 }, { t: 0.76, v: 0.03 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.296, v: -0.08 }, { t: 0.62, v: 0.1 }, { t: 0.76, v: 0.07 }, { t: 1, v: 0 }],
    turn: [{ t: 0, v: 0 }, { t: 0.296, v: 0.12 }, { t: 0.62, v: -0.16 }, { t: 0.78, v: -0.12 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0.03 }, { t: 0.296, v: 0.12 }, { t: 0.52, v: 0 }, { t: 0.76, v: 0.15 }, { t: 0.9, v: 0.12 }, { t: 1, v: 0.02 }],
    hs: [{ t: 0, v: 0 }, { t: 0.296, v: -0.1 }, { t: 0.62, v: 0.17 }, { t: 0.88, v: 0.14 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.12, v: 0.08 }, { t: 0.296, v: 0 }, { t: 0.5, v: 0.04 }, { t: 0.759, v: 0 }, { t: 0.88, v: 0.09 }, { t: 1, v: 0 }], rz: [{ t: 0, v: 0 }, { t: 0.759, v: 0 }, { t: 0.88, v: -0.07 }, { t: 1, v: 0 }],
    rw: [{ t: 0, v: 0 }, { t: 0.296, v: -0.25 }, { t: 0.6, v: 0.7 }, { t: 0.76, v: 0.6 }, { t: 1, v: 0 }],
    lx: [{ t: 0, v: 0 }, { t: 0.296, v: 0.02 }, { t: 0.58, v: 0.15 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.296, v: 0.03 }, { t: 0.58, v: 0.14 }, { t: 1, v: 0 }], lz: [{ t: 0, v: 0 }, { t: 0.296, v: 0.05 }, { t: 0.58, v: -0.07 }, { t: 1, v: 0 }] } },
  // (a stroke of it, tied to the fan's own (uchiwa's fanStroke: swept down by 0.35, lifted back over the rest): his whole trunk in it)
  fan: { s: 0.33, loop: true, tracks: {
    nod: [{ t: 0.02, v: -0.045 }, { t: 0.36, v: 0.1 }], turn: [{ t: 0.04, v: 0.14 }, { t: 0.42, v: -0.12 }], sway: [{ t: 0.06, v: 0.07 }, { t: 0.44, v: -0.055 }], squash: [{ t: 0.33, v: 0.045 }, { t: 0.98, v: -0.04 }],
    hn: [{ t: 0.1, v: 0.02 }, { t: 0.46, v: -0.08 }], hs: [{ t: 0.12, v: -0.06 }, { t: 0.5, v: 0.06 }],
    ry: [{ t: 0, v: 0.055 }, { t: 0.35, v: -0.01 }], rx: [{ t: 0, v: 0.03 }, { t: 0.38, v: -0.02 }], ly: [{ t: 0.05, v: -0.01 }, { t: 0.4, v: 0.035 }], lx: [{ t: 0.05, v: 0 }, { t: 0.4, v: 0.04 }] } },
  // (a pinch of salt from up high: the hand up with it, up on his toes, three flicks along the piece, his body going a little with each; then in to look)
  season: { s: 0.9, tracks: {
    ry: [{ t: 0, v: -0.1 }, { t: 0.27, v: 0.13, e: 'over' }, { t: 0.36, v: 0.07, e: 'hit' }, { t: 0.44, v: 0.12 }, { t: 0.52, v: 0.06, e: 'hit' }, { t: 0.6, v: 0.11 }, { t: 0.68, v: 0.05, e: 'hit' }, { t: 0.78, v: 0.08 }, { t: 1, v: -0.02 }],
    rx: [{ t: 0, v: 0.02 }, { t: 0.27, v: 0.09 }, { t: 0.7, v: -0.09 }, { t: 1, v: 0 }], rz: [{ t: 0, v: -0.08 }, { t: 0.27, v: 0.03 }, { t: 0.75, v: 0.02 }, { t: 1, v: -0.03 }],
    rw: [{ t: 0, v: 0 }, { t: 0.27, v: 0.6 }, { t: 0.36, v: -0.25, e: 'hit' }, { t: 0.44, v: 0.5 }, { t: 0.52, v: -0.25, e: 'hit' }, { t: 0.6, v: 0.5 }, { t: 0.68, v: -0.25, e: 'hit' }, { t: 1, v: 0 }],
    up: [{ t: 0, v: 0 }, { t: 0.27, v: 0.022 }, { t: 0.36, v: 0.008 }, { t: 0.44, v: 0.02 }, { t: 0.52, v: 0.008 }, { t: 0.6, v: 0.018 }, { t: 0.7, v: 0.004 }, { t: 1, v: 0 }],
    squash: [{ t: 0, v: 0.03 }, { t: 0.27, v: -0.06 }, { t: 0.7, v: -0.03 }, { t: 0.86, v: 0.03 }, { t: 1, v: 0 }], nod: [{ t: 0, v: 0.03 }, { t: 0.27, v: -0.08 }, { t: 0.7, v: -0.04 }, { t: 0.86, v: 0.09 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.27, v: 0.07 }, { t: 0.7, v: -0.06 }, { t: 1, v: 0 }], turn: [{ t: 0, v: 0 }, { t: 0.27, v: 0.08 }, { t: 0.7, v: -0.08 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0.1 }, { t: 0.27, v: -0.1 }, { t: 0.7, v: -0.04 }, { t: 0.86, v: 0.12 }, { t: 1, v: 0.02 }], hs: [{ t: 0, v: 0 }, { t: 0.27, v: -0.1 }, { t: 0.86, v: 0.13 }, { t: 1, v: 0 }],
    lx: [{ t: 0, v: 0 }, { t: 0.3, v: 0.07 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.3, v: -0.03 }, { t: 1, v: 0 }] } },
  // (two long strokes of the brush up the length of it, leant in, his shoulders going with them)
  baste: { s: 0.9, tracks: {
    ry: [{ t: 0, v: -0.06 }, { t: 0.18, v: -0.09 }, { t: 0.42, v: 0.1 }, { t: 0.53, v: -0.08 }, { t: 0.77, v: 0.11 }, { t: 1, v: 0 }], rz: [{ t: 0, v: -0.04 }, { t: 0.18, v: 0.02 }, { t: 0.42, v: 0.05 }, { t: 0.53, v: 0.01 }, { t: 0.77, v: 0.05 }, { t: 1, v: -0.02 }],
    rx: [{ t: 0, v: 0 }, { t: 0.18, v: 0.05 }, { t: 0.42, v: 0.02 }, { t: 0.53, v: -0.05 }, { t: 0.77, v: -0.02 }, { t: 1, v: 0 }], rw: [{ t: 0, v: 0 }, { t: 0.18, v: -0.4 }, { t: 0.42, v: 0.5 }, { t: 0.53, v: -0.35 }, { t: 0.77, v: 0.5 }, { t: 1, v: 0 }],
    nod: [{ t: 0, v: 0 }, { t: 0.18, v: 0.09 }, { t: 0.42, v: 0.03 }, { t: 0.53, v: 0.09 }, { t: 0.77, v: 0.03 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.18, v: 0.07 }, { t: 0.42, v: -0.04 }, { t: 0.53, v: 0.06 }, { t: 0.77, v: -0.04 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.2, v: 0.06 }, { t: 0.44, v: 0.02 }, { t: 0.55, v: -0.06 }, { t: 0.8, v: -0.03 }, { t: 1, v: 0 }], turn: [{ t: 0, v: 0 }, { t: 0.2, v: 0.07 }, { t: 0.55, v: -0.07 }, { t: 1, v: 0 }],
    hs: [{ t: 0, v: 0 }, { t: 0.2, v: 0.12 }, { t: 0.55, v: -0.12 }, { t: 1, v: 0 }], hn: [{ t: 0, v: 0.05 }, { t: 0.18, v: 0.12 }, { t: 0.42, v: -0.03 }, { t: 0.53, v: 0.1 }, { t: 0.77, v: -0.04 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.4, v: 0.04 }, { t: 1, v: 0 }] } },
  // (a powder off the spoon: held out over it, the other hand come up to tap it off, twice)
  dust: { s: 0.9, tracks: {
    ry: [{ t: 0, v: -0.06 }, { t: 0.28, v: 0.09, e: 'over' }, { t: 0.42, v: 0.05, e: 'hit' }, { t: 0.5, v: 0.09 }, { t: 0.62, v: 0.05, e: 'hit' }, { t: 0.72, v: 0.08 }, { t: 1, v: 0 }], rw: [{ t: 0, v: 0 }, { t: 0.28, v: -0.2 }, { t: 0.42, v: 0.2, e: 'hit' }, { t: 0.5, v: -0.1 }, { t: 0.62, v: 0.2, e: 'hit' }, { t: 1, v: 0 }],
    lx: [{ t: 0, v: 0 }, { t: 0.3, v: -0.08 }, { t: 0.42, v: -0.12, e: 'hit' }, { t: 0.52, v: -0.07 }, { t: 0.62, v: -0.12, e: 'hit' }, { t: 0.74, v: -0.06 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.3, v: 0.27 }, { t: 0.7, v: 0.27 }, { t: 1, v: 0 }], lz: [{ t: 0, v: 0 }, { t: 0.3, v: 0.12 }, { t: 0.7, v: 0.12 }, { t: 1, v: 0 }],
    nod: [{ t: 0, v: 0 }, { t: 0.3, v: 0.05 }, { t: 0.8, v: 0.07 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0.02 }, { t: 0.28, v: -0.04 }, { t: 0.42, v: 0.03, e: 'hit' }, { t: 0.5, v: -0.02 }, { t: 0.62, v: 0.03, e: 'hit' }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.35, v: 0.05 }, { t: 0.75, v: -0.04 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.35, v: 0.12 }, { t: 0.8, v: 0.08 }, { t: 1, v: 0 }], hn: [{ t: 0, v: 0.06 }, { t: 0.35, v: 0.02 }, { t: 0.42, v: 0.07 }, { t: 0.5, v: 0.02 }, { t: 0.62, v: 0.07 }, { t: 0.85, v: 0.1 }, { t: 1, v: 0 }] } },
  // (set himself, up out of the salt with it with his back, his chin away from the smoke; round to the plate with a look at how it's done, his other
  // hand under it, and set down as if it'd break)
  lift: { s: 1.45, tracks: {
    squash: [{ t: 0, v: 0 }, { t: 0.18, v: 0.07 }, { t: 0.207, v: 0.07 }, { t: 0.4, v: -0.075, e: 'snap' }, { t: 0.54, v: -0.01 }, { t: 0.75, v: 0.05 }, { t: 0.793, v: 0.05 }, { t: 0.9, v: -0.025 }, { t: 1, v: 0 }],
    up: [{ t: 0, v: 0 }, { t: 0.207, v: 0 }, { t: 0.3, v: 0.02 }, { t: 0.43, v: 0 }, { t: 1, v: 0 }],
    nod: [{ t: 0, v: 0 }, { t: 0.207, v: 0.04 }, { t: 0.39, v: -0.16 }, { t: 0.55, v: -0.03 }, { t: 0.77, v: 0.05 }, { t: 0.793, v: 0.05 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.2, v: -0.05 }, { t: 0.42, v: 0.11 }, { t: 0.66, v: 0 }, { t: 1, v: 0 }], turn: [{ t: 0, v: 0 }, { t: 0.2, v: -0.06 }, { t: 0.38, v: 0.08 }, { t: 0.58, v: 0 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0.04 }, { t: 0.2, v: 0.1 }, { t: 0.33, v: -0.2, e: 'snap' }, { t: 0.54, v: 0.13 }, { t: 0.78, v: 0.24 }, { t: 0.88, v: 0.2 }, { t: 1, v: 0.03 }], hs: [{ t: 0, v: 0 }, { t: 0.32, v: -0.08 }, { t: 0.6, v: 0.15 }, { t: 0.86, v: 0.12 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.09, v: 0.07 }, { t: 0.2, v: 0 }, { t: 0.36, v: 0.11 }, { t: 0.55, v: 0.02 }, { t: 0.8, v: 0 }, { t: 0.9, v: 0.07 }, { t: 1, v: 0 }], rz: [{ t: 0, v: 0 }, { t: 0.2, v: 0 }, { t: 0.34, v: -0.06 }, { t: 0.55, v: 0 }, { t: 0.8, v: 0 }, { t: 0.9, v: -0.06 }, { t: 1, v: 0 }],
    lx: [{ t: 0, v: 0 }, { t: 0.2, v: 0.03 }, { t: 0.34, v: 0.14 }, { t: 0.56, v: -0.05 }, { t: 0.79, v: -0.05 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.2, v: 0.02 }, { t: 0.34, v: 0.15 }, { t: 0.56, v: 0.03 }, { t: 0.79, v: 0 }, { t: 0.9, v: 0.05 }, { t: 1, v: 0 }], lz: [{ t: 0, v: 0 }, { t: 0.34, v: -0.05 }, { t: 0.56, v: 0.1 }, { t: 0.79, v: 0.12 }, { t: 1, v: 0 }] } },
  // (between one thing and the next, little on: his weight on one foot, then the other; a breath; the hands never quite still)
  watch: { s: 6.4, loop: true, tracks: {
    sway: [{ t: 0.05, v: 0.075 }, { t: 0.36, v: 0.08 }, { t: 0.5, v: -0.065 }, { t: 0.88, v: -0.07 }], up: [{ t: 0.05, v: 0 }, { t: 0.43, v: -0.012 }, { t: 0.56, v: 0.004 }, { t: 0.96, v: -0.012 }],
    squash: [{ t: 0.08, v: -0.012 }, { t: 0.22, v: 0.01 }, { t: 0.43, v: 0.035 }, { t: 0.57, v: -0.012 }, { t: 0.74, v: 0.01 }, { t: 0.96, v: 0.035 }], turn: [{ t: 0.1, v: 0.07 }, { t: 0.36, v: 0.06 }, { t: 0.56, v: -0.08 }, { t: 0.86, v: -0.05 }],
    hs: [{ t: 0.1, v: -0.08 }, { t: 0.38, v: -0.05 }, { t: 0.58, v: 0.09 }, { t: 0.9, v: 0.05 }], hn: [{ t: 0.15, v: 0.03 }, { t: 0.42, v: 0.09 }, { t: 0.6, v: 0.01 }, { t: 0.95, v: 0.08 }],
    ry: [{ t: 0.12, v: 0.02 }, { t: 0.4, v: -0.015 }, { t: 0.62, v: 0.045 }, { t: 0.92, v: -0.01 }], rx: [{ t: 0.2, v: 0.03 }, { t: 0.65, v: -0.02 }], ly: [{ t: 0.2, v: -0.015 }, { t: 0.5, v: 0.03 }, { t: 0.85, v: -0.01 }], lz: [{ t: 0.1, v: 0.02 }, { t: 0.6, v: -0.05 }] } },
  // (and with a lot on: leant in over it, light on his feet, the hands up and ready)
  rush: { s: 1.9, loop: true, tracks: {
    nod: [{ t: 0.1, v: 0.08 }, { t: 0.35, v: 0.055 }, { t: 0.6, v: 0.085 }, { t: 0.85, v: 0.055 }], sway: [{ t: 0.12, v: 0.07 }, { t: 0.42, v: 0.06 }, { t: 0.62, v: -0.07 }, { t: 0.92, v: -0.06 }], squash: [{ t: 0.02, v: -0.02 }, { t: 0.16, v: 0.05 }, { t: 0.34, v: 0.01 }, { t: 0.52, v: -0.02 }, { t: 0.66, v: 0.05 }, { t: 0.84, v: 0.01 }],
    up: [{ t: 0.02, v: 0.01 }, { t: 0.16, v: -0.004 }, { t: 0.52, v: 0.01 }, { t: 0.66, v: -0.004 }], turn: [{ t: 0.14, v: 0.09 }, { t: 0.42, v: 0.07 }, { t: 0.64, v: -0.09 }, { t: 0.92, v: -0.07 }], hs: [{ t: 0.16, v: -0.06 }, { t: 0.66, v: 0.06 }], hn: [{ t: 0.16, v: 0.06 }, { t: 0.4, v: 0 }, { t: 0.66, v: 0.06 }, { t: 0.9, v: 0 }],
    ry: [{ t: 0.05, v: 0.09 }, { t: 0.2, v: 0.05 }, { t: 0.55, v: 0.1 }, { t: 0.7, v: 0.05 }], rx: [{ t: 0.2, v: 0.03 }, { t: 0.7, v: -0.03 }], ly: [{ t: 0.05, v: 0.06 }, { t: 0.2, v: 0.03 }, { t: 0.55, v: 0.07 }, { t: 0.7, v: 0.03 }], lx: [{ t: 0.2, v: -0.02 }, { t: 0.7, v: 0.04 }], lz: [{ t: 0.15, v: 0.03 }, { t: 0.65, v: 0 }] } },
  // (set down as if it'd break, a hair to one side and the other, then back off it for a look at it with his head on one side)
  plate: { s: 1.1, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.16, v: -0.04 }, { t: 0.48, v: 0.13 }, { t: 0.62, v: 0.12 }, { t: 0.84, v: -0.06 }, { t: 1, v: 0 }], bend: [{ t: 0, v: 0 }, { t: 0.5, v: 0.07 }, { t: 0.66, v: 0.06 }, { t: 0.84, v: 0 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.16, v: -0.02 }, { t: 0.5, v: 0.045 }, { t: 0.8, v: -0.03 }, { t: 1, v: 0 }], twist: [{ t: 0, v: 0 }, { t: 0.48, v: 0.05 }, { t: 0.62, v: -0.05 }, { t: 0.84, v: 0 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.5, v: 0.04 }, { t: 0.84, v: -0.04 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.44, v: 0.16 }, { t: 0.62, v: 0.18 }, { t: 0.84, v: -0.02 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.5, v: -0.06 }, { t: 0.62, v: 0.06 }, { t: 0.84, v: 0.14 }, { t: 0.93, v: 0.12 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.28, v: 0.1 }, { t: 0.5, v: 0 }, { t: 0.62, v: 0 }, { t: 0.84, v: 0.08 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.3, v: 0.06 }, { t: 0.52, v: 0 }, { t: 0.62, v: 0 }, { t: 0.86, v: 0.07 }, { t: 1, v: 0 }], rz: [{ t: 0, v: 0 }, { t: 0.62, v: 0 }, { t: 0.84, v: -0.05 }, { t: 1, v: 0 }], lz: [{ t: 0, v: 0 }, { t: 0.62, v: 0 }, { t: 0.86, v: -0.05 }, { t: 1, v: 0 }] } },
  // (item 1832: one stick of charcoal with the irons, from the last let go of to this one let go of: snapped back from the fire, turned round to the
  // crate, down on the stick (0.455), up with its weight, back from the heat as it's swung over, in after it as it's let go. The hand on the irons is
  // where they are in the shop: its keys are only for the editor's stage)
  coal: { s: 2.2, tracks: {
    nod: [{ t: 0, v: 0.05 }, { t: 0.1, v: -0.03, e: 'snap' }, { t: 0.3, v: 0 }, { t: 0.455, v: 0.05 }, { t: 0.56, v: -0.03, e: 'snap' }, { t: 0.8, v: -0.05 }, { t: 1, v: 0.05 }],
    twist: [{ t: 0, v: 0 }, { t: 0.14, v: -0.16 }, { t: 0.36, v: -0.03 }, { t: 0.5, v: 0 }, { t: 0.64, v: 0.14 }, { t: 0.86, v: 0.03 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.36, v: 0.025 }, { t: 0.5, v: 0.03 }, { t: 0.72, v: -0.015 }, { t: 1, v: 0 }],
    squash: [{ t: 0, v: 0.03 }, { t: 0.1, v: -0.01, e: 'snap' }, { t: 0.34, v: 0 }, { t: 0.455, v: 0.05 }, { t: 0.56, v: -0.04, e: 'snap' }, { t: 0.78, v: 0 }, { t: 1, v: 0.03 }],
    rx: [{ t: 0, v: 0 }, { t: 0.6, v: 0.03 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0.03 }, { t: 0.14, v: 0 }, { t: 0.62, v: 0.11 }, { t: 0.84, v: 0.09 }, { t: 1, v: 0.03 }],
    lx: [{ t: 0, v: 0 }, { t: 0.36, v: 0.07 }, { t: 0.6, v: 0.03 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0.05 }, { t: 0.36, v: 0.1 }, { t: 0.455, v: 0.04 }, { t: 0.62, v: 0.2 }, { t: 1, v: 0.05 }],
    lz: [{ t: 0, v: 0.12 }, { t: 0.2, v: 0.04 }, { t: 0.455, v: 0.08 }, { t: 0.7, v: 0.06 }, { t: 1, v: 0.12 }] } },
  // ---- at the board and the counter (item 1829, the owner's 「目前的動作太過拘束、死板」: the cooks chopped the same for everything, their hands under the
  // table's top and their bodies still; the third cook stock-still over the pots). The hands are where the work has them, but for the knife's:
  // only how it comes up off the board is here
  // (a stroke of the knife: up, its point first, over the next place (the board's), and down through it to the board, stopped dead at 0.86; the whole of him
  // in it, a little)
  chop: { s: 0.26, loop: true, tracks: {
    ly: [{ t: 0.04, v: 0 }, { t: 0.46, v: 0.08 }, { t: 0.86, v: 0, e: 'hit' }], lz: [{ t: 0.04, v: 0 }, { t: 0.46, v: -0.025 }, { t: 0.86, v: 0, e: 'hit' }], lw: [{ t: 0.04, v: 0 }, { t: 0.46, v: 0.22 }, { t: 0.86, v: 0, e: 'hit' }],
    nod: [{ t: 0.42, v: 0.05 }, { t: 0.88, v: 0.09, e: 'hit' }], squash: [{ t: 0.42, v: -0.014 }, { t: 0.88, v: 0.024, e: 'hit' }], twist: [{ t: 0.42, v: -0.05 }, { t: 0.88, v: 0.04, e: 'hit' }], sway: [{ t: 0.4, v: 0.016 }, { t: 0.88, v: -0.016 }],
    hn: [{ t: 0.42, v: 0.1 }, { t: 0.88, v: 0.16, e: 'hit' }], hs: [{ t: 0.3, v: 0.08 }, { t: 0.8, v: 0.05 }] } },
  // (a whole fish stroked straight: from its middle out to its two ends by 0.62, up and back to its middle)
  straighten: { s: 0.3, loop: true, tracks: {
    nod: [{ t: 0.05, v: 0.04 }, { t: 0.55, v: 0.1 }], squash: [{ t: 0.05, v: -0.012 }, { t: 0.5, v: 0.03 }], twist: [{ t: 0.2, v: 0.04 }, { t: 0.7, v: -0.04 }], sway: [{ t: 0.1, v: -0.02 }, { t: 0.6, v: 0.02 }],
    hn: [{ t: 0.05, v: 0.1 }, { t: 0.55, v: 0.19 }], hs: [{ t: 0.3, v: 0.08 }, { t: 0.8, v: -0.04 }] } },
  // (pieces pushed up together from their two ends, his weight behind both hands: in by 0.42, held to 0.58, off them again)
  gather: { s: 0.3, loop: true, tracks: {
    nod: [{ t: 0.08, v: 0.03 }, { t: 0.42, v: 0.1, e: 'hit' }, { t: 0.58, v: 0.09 }], squash: [{ t: 0.1, v: -0.025 }, { t: 0.42, v: 0.05, e: 'hit' }, { t: 0.58, v: 0.045 }], sway: [{ t: 0.08, v: 0.03 }, { t: 0.42, v: -0.02, e: 'hit' }, { t: 0.6, v: -0.02 }],
    hn: [{ t: 0.08, v: 0.08 }, { t: 0.42, v: 0.18, e: 'hit' }, { t: 0.6, v: 0.16 }], hs: [{ t: 0.1, v: -0.05 }, { t: 0.45, v: 0.07 }, { t: 0.6, v: 0.06 }] } },
  // (pressed down flat under both hands: up on his toes a little, down on it by 0.36, held to 0.5)
  press: { s: 0.4, loop: true, tracks: {
    up: [{ t: 0.06, v: 0.01 }, { t: 0.36, v: -0.004, e: 'hit' }, { t: 0.5, v: -0.004 }], nod: [{ t: 0.06, v: 0 }, { t: 0.36, v: 0.1, e: 'hit' }, { t: 0.5, v: 0.09 }], squash: [{ t: 0.08, v: -0.03 }, { t: 0.36, v: 0.07, e: 'hit' }, { t: 0.5, v: 0.055 }],
    hn: [{ t: 0.06, v: 0.05 }, { t: 0.36, v: 0.16, e: 'hit' }, { t: 0.5, v: 0.15 }], hs: [{ t: 0.1, v: -0.05 }, { t: 0.6, v: 0.05 }] } },
  // (once round the pot: away from him at 0, to his left at 0.25: his weight going round with the ladle)
  stir: { s: 1.26, loop: true, tracks: {
    nod: [{ t: 0.04, v: 0.075 }, { t: 0.54, v: 0.005 }], sway: [{ t: 0.29, v: 0.055 }, { t: 0.79, v: -0.055 }], turn: [{ t: 0.27, v: 0.05 }, { t: 0.77, v: -0.05 }], squash: [{ t: 0.1, v: 0.012 }, { t: 0.6, v: -0.008 }],
    hn: [{ t: 0.05, v: 0.15 }, { t: 0.55, v: 0.06 }], hs: [{ t: 0.33, v: -0.06 }, { t: 0.83, v: 0.06 }] } },
  // (the pan shaken over the flame, then what's in it thrown up and caught, at 0.25: drawn back and down first, up after it with his eyes on it)
  toss: { s: 2.73, loop: true, tracks: {
    squash: [{ t: 0.04, v: 0 }, { t: 0.15, v: 0.065 }, { t: 0.24, v: -0.05, e: 'hit' }, { t: 0.33, v: 0.05 }, { t: 0.42, v: 0 }, { t: 0.94, v: 0 }], up: [{ t: 0.15, v: 0 }, { t: 0.25, v: 0.018 }, { t: 0.33, v: 0 }, { t: 0.94, v: 0 }],
    nod: [{ t: 0.04, v: 0.05 }, { t: 0.15, v: 0.12 }, { t: 0.25, v: -0.05 }, { t: 0.34, v: 0.1 }, { t: 0.44, v: 0.05 }, { t: 0.94, v: 0.05 }], sway: [{ t: 0.05, v: -0.02 }, { t: 0.15, v: -0.05 }, { t: 0.25, v: 0.04 }, { t: 0.38, v: 0.02 }, { t: 0.52, v: -0.03 }, { t: 0.62, v: 0.03 }, { t: 0.72, v: -0.03 }, { t: 0.82, v: 0.03 }, { t: 0.92, v: -0.02 }],
    turn: [{ t: 0.15, v: -0.06 }, { t: 0.27, v: 0.05 }, { t: 0.45, v: 0 }, { t: 0.92, v: 0 }], hn: [{ t: 0.05, v: 0.12 }, { t: 0.15, v: 0.16 }, { t: 0.26, v: -0.14 }, { t: 0.35, v: 0.16 }, { t: 0.46, v: 0.12 }, { t: 0.94, v: 0.12 }], hs: [{ t: 0.2, v: 0.05 }, { t: 0.36, v: -0.05 }, { t: 0.6, v: 0.05 }, { t: 0.85, v: -0.02 }] } },
  // (pushed down the grater with his shoulder behind it till 0.62, drawn back up it light)
  grate: { s: 0.59, loop: true, tracks: {
    nod: [{ t: 0.04, v: 0.02 }, { t: 0.56, v: 0.09 }], twist: [{ t: 0.04, v: 0.07 }, { t: 0.56, v: -0.07 }], sway: [{ t: 0.06, v: -0.025 }, { t: 0.58, v: 0.025 }], squash: [{ t: 0.04, v: -0.012 }, { t: 0.52, v: 0.03 }],
    hn: [{ t: 0.04, v: 0.09 }, { t: 0.56, v: 0.16 }], hs: [{ t: 0.1, v: 0.05 }, { t: 0.6, v: -0.03 }] } },
  // (a rice ball: pressed three times, at 1/6, 1/2 and 5/6, turned in between; over it with his head on one side, then the other)
  shape: { s: 2.4, loop: true, tracks: {
    squash: [{ t: 0.05, v: -0.015 }, { t: 0.167, v: 0.04 }, { t: 0.33, v: -0.015 }, { t: 0.5, v: 0.04 }, { t: 0.67, v: -0.015 }, { t: 0.833, v: 0.04 }], nod: [{ t: 0.05, v: 0.02 }, { t: 0.167, v: 0.08 }, { t: 0.33, v: 0.02 }, { t: 0.5, v: 0.08 }, { t: 0.67, v: 0.02 }, { t: 0.833, v: 0.09 }],
    sway: [{ t: 0.05, v: 0 }, { t: 0.167, v: 0.045 }, { t: 0.4, v: 0.02 }, { t: 0.5, v: -0.045 }, { t: 0.73, v: -0.02 }, { t: 0.833, v: 0.045 }], twist: [{ t: 0.1, v: 0.04 }, { t: 0.33, v: -0.05 }, { t: 0.67, v: 0.05 }, { t: 0.95, v: -0.02 }],
    hn: [{ t: 0.05, v: 0.08 }, { t: 0.167, v: 0.15 }, { t: 0.33, v: 0.08 }, { t: 0.5, v: 0.15 }, { t: 0.67, v: 0.08 }, { t: 0.833, v: 0.16 }], hs: [{ t: 0.1, v: 0.08 }, { t: 0.38, v: 0.07 }, { t: 0.5, v: -0.09 }, { t: 0.72, v: -0.07 }, { t: 0.87, v: 0.07 }] } },
  // (down into it, leant over to that side, and up with it carefully, eyes on it)
  scoop: { s: 0.9, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.12, v: -0.03 }, { t: 0.44, v: 0.15 }, { t: 0.56, v: 0.12 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.12, v: -0.02 }, { t: 0.46, v: 0.06 }, { t: 0.74, v: -0.025 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.46, v: 0.08 }, { t: 0.8, v: -0.02 }, { t: 1, v: 0 }],
    turn: [{ t: 0, v: 0 }, { t: 0.44, v: 0.06 }, { t: 0.8, v: -0.03 }, { t: 1, v: 0 }], hn: [{ t: 0, v: 0 }, { t: 0.36, v: 0.14 }, { t: 0.58, v: 0.16 }, { t: 0.82, v: 0.04 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.46, v: 0.12 }, { t: 0.8, v: -0.05 }, { t: 1, v: 0 }] } },
  // (tipped out: over it, held, the last of it shaken off with a flick at 0.86)
  pour: { s: 1, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.26, v: 0.09 }, { t: 0.74, v: 0.11 }, { t: 0.86, v: 0.02, e: 'snap' }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.28, v: 0.07 }, { t: 0.76, v: 0.08 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.3, v: 0.03 }, { t: 0.76, v: 0.035 }, { t: 0.86, v: -0.03, e: 'snap' }, { t: 1, v: 0 }], up: [{ t: 0, v: 0 }, { t: 0.76, v: 0 }, { t: 0.87, v: 0.01 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.3, v: 0.15 }, { t: 0.76, v: 0.17 }, { t: 0.9, v: 0.04 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.32, v: 0.13 }, { t: 0.76, v: 0.12 }, { t: 1, v: 0 }], twist: [{ t: 0, v: 0 }, { t: 0.3, v: 0.06 }, { t: 0.78, v: -0.03 }, { t: 1, v: 0 }] } },
  // (a dipper of water over the coals: drawn back with his shoulder by 0.16, flung at 0.46, then back from the steam with his face turned aside)
  splash: { s: 0.8, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.16, v: -0.07 }, { t: 0.46, v: 0.14, e: 'hit' }, { t: 0.6, v: 0.11 }, { t: 0.84, v: -0.09 }, { t: 1, v: 0 }], twist: [{ t: 0, v: 0 }, { t: 0.16, v: -0.14 }, { t: 0.46, v: 0.13, e: 'hit' }, { t: 0.6, v: 0.11 }, { t: 0.84, v: 0.02 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.16, v: -0.05 }, { t: 0.46, v: 0.04 }, { t: 0.84, v: -0.03 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.18, v: 0.05 }, { t: 0.42, v: -0.045, e: 'hit' }, { t: 0.62, v: 0.045 }, { t: 0.86, v: -0.01 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.2, v: 0.06 }, { t: 0.46, v: 0.14 }, { t: 0.62, v: 0.08 }, { t: 0.84, v: -0.16 }, { t: 1, v: 0 }], ht: [{ t: 0, v: 0 }, { t: 0.5, v: 0 }, { t: 0.84, v: 0.22 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.2, v: 0.06 }, { t: 0.46, v: -0.06 }, { t: 0.84, v: 0.08 }, { t: 1, v: 0 }] } },
  // (a fryer's basket up out of the oil: over it for the handle, up with it by 0.34, two jolts of it at 0.4 and 0.49, round to the rack beside it and tipped out
  // by 0.63, back, and down for the dish on the rack; the basket's own way's platerActs')
  drain: { s: 1.5, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.15, v: 0.1 }, { t: 0.2, v: 0.11 }, { t: 0.34, v: -0.02 }, { t: 0.403, v: 0.045, e: 'hit' }, { t: 0.446, v: 0 }, { t: 0.49, v: 0.05, e: 'hit' }, { t: 0.53, v: 0.01 }, { t: 0.63, v: 0.1 }, { t: 0.67, v: 0.1 }, { t: 0.78, v: -0.02 }, { t: 0.9, v: 0.09 }, { t: 1, v: 0 }],
    squash: [{ t: 0, v: 0 }, { t: 0.15, v: 0.05 }, { t: 0.2, v: 0.055 }, { t: 0.34, v: -0.045 }, { t: 0.403, v: 0.03, e: 'hit' }, { t: 0.446, v: -0.02 }, { t: 0.49, v: 0.032, e: 'hit' }, { t: 0.53, v: -0.01 }, { t: 0.63, v: 0.03 }, { t: 0.78, v: -0.01 }, { t: 0.9, v: 0.035 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.15, v: -0.02 }, { t: 0.34, v: 0.025 }, { t: 0.522, v: 0.01 }, { t: 0.63, v: -0.08 }, { t: 0.67, v: -0.08 }, { t: 0.78, v: 0 }, { t: 0.9, v: -0.04 }, { t: 1, v: 0 }], twist: [{ t: 0, v: 0 }, { t: 0.34, v: 0.03 }, { t: 0.522, v: 0.02 }, { t: 0.63, v: -0.13 }, { t: 0.67, v: -0.13 }, { t: 0.78, v: 0 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.15, v: 0.14 }, { t: 0.34, v: 0.08 }, { t: 0.507, v: 0.13 }, { t: 0.638, v: 0.16 }, { t: 0.78, v: 0.03 }, { t: 0.9, v: 0.13 }, { t: 1, v: 0 }], ht: [{ t: 0, v: 0 }, { t: 0.507, v: 0 }, { t: 0.63, v: -0.2 }, { t: 0.687, v: -0.18 }, { t: 0.9, v: -0.08 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.239, v: 0.06 }, { t: 0.638, v: -0.07 }, { t: 1, v: 0 }] } },
  // (down to it with his knees, a hold of it, up under it with his back and let settle on his arms)
  heave: { s: 0.9, tracks: {
    squash: [{ t: 0, v: 0 }, { t: 0.28, v: 0.12 }, { t: 0.42, v: 0.115 }, { t: 0.68, v: -0.06 }, { t: 0.86, v: 0.03 }, { t: 1, v: 0 }], nod: [{ t: 0, v: 0 }, { t: 0.28, v: 0.12 }, { t: 0.42, v: 0.13 }, { t: 0.7, v: -0.1 }, { t: 0.88, v: -0.03 }, { t: 1, v: 0 }], up: [{ t: 0, v: 0 }, { t: 0.44, v: 0 }, { t: 0.7, v: 0.014 }, { t: 0.86, v: 0 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.3, v: 0.03 }, { t: 0.5, v: -0.03 }, { t: 0.75, v: 0.03 }, { t: 1, v: 0 }], hn: [{ t: 0, v: 0 }, { t: 0.3, v: 0.12 }, { t: 0.45, v: 0.05 }, { t: 0.7, v: -0.12 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.5, v: 0.07 }, { t: 0.8, v: -0.04 }, { t: 1, v: 0 }] } },
  // ---- about the floor (item 1829: game/staff/floorActs says when; the hands the shop's, theirs here for the editor's figure)
  // (a breath in as it comes over, down with it onto the bar by 0.5; the eyes up at whoever it's for, and a small bow)
  serve: { s: 1.1, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.14, v: -0.04 }, { t: 0.5, v: 0.1 }, { t: 0.62, v: 0.03 }, { t: 0.8, v: 0.09 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.16, v: -0.03 }, { t: 0.5, v: 0.05 }, { t: 0.66, v: -0.01 }, { t: 0.82, v: 0.03 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.5, v: 0.04 }, { t: 0.8, v: 0 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.14, v: -0.04 }, { t: 0.46, v: 0.14 }, { t: 0.62, v: -0.06 }, { t: 0.8, v: 0.22, e: 'snap' }, { t: 0.88, v: 0.2 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.62, v: 0.05 }, { t: 0.86, v: 0.03 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.2, v: 0.08 }, { t: 0.5, v: 0 }, { t: 0.72, v: 0.06 }, { t: 1, v: 0 }] } },
  // (down to the plates with the knees, a hold of them at 0.36, up with the back and round to the tray with their weight)
  clear: { s: 0.9, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.14, v: -0.04 }, { t: 0.36, v: 0.12 }, { t: 0.5, v: 0.1 }, { t: 0.72, v: -0.05 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.14, v: -0.02 }, { t: 0.36, v: 0.06 }, { t: 0.6, v: -0.05 }, { t: 0.82, v: 0.02 }, { t: 1, v: 0 }],
    turn: [{ t: 0, v: 0 }, { t: 0.36, v: 0.06 }, { t: 0.72, v: -0.08 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.36, v: 0.04 }, { t: 0.76, v: -0.05 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.3, v: 0.12 }, { t: 0.7, v: 0.04 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.36, v: 0 }, { t: 0.7, v: 0.1 }, { t: 1, v: 0 }] } },
  wipe: { s: 0.8, loop: true, tracks: { twist: [{ t: 0.1, v: 0.16 }, { t: 0.6, v: -0.16 }], nod: [{ t: 0.1, v: 0.14 }, { t: 0.6, v: 0.18 }], sway: [{ t: 0.1, v: 0.05 }, { t: 0.6, v: -0.05 }] } },
  wash: { s: 0.7, loop: true, tracks: {
    nod: [{ t: 0.1, v: 0.05 }, { t: 0.6, v: 0.09 }], squash: [{ t: 0.1, v: -0.008 }, { t: 0.6, v: 0.02 }], twist: [{ t: 0.2, v: 0.07 }, { t: 0.7, v: -0.07 }], sway: [{ t: 0.12, v: 0.03 }, { t: 0.62, v: -0.03 }],
    hn: [{ t: 0.1, v: 0.1 }, { t: 0.6, v: 0.16 }], hs: [{ t: 0.3, v: 0.06 }, { t: 0.8, v: -0.05 }] } },
  // (sat, from the waist up: down over the keys as the bill's rung up, 0.2 to 0.8, a peck of the head at them; up at whoever's paying as they say what it comes to)
  till: { s: 1.3, tracks: {
    bend: [{ t: 0, v: 0 }, { t: 0.08, v: -0.02 }, { t: 0.24, v: 0.08 }, { t: 0.52, v: 0.05 }, { t: 0.76, v: 0.09 }, { t: 0.9, v: -0.02 }, { t: 1, v: 0 }], twist: [{ t: 0, v: 0 }, { t: 0.3, v: 0.05 }, { t: 0.6, v: -0.03 }, { t: 0.8, v: 0.04 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.2, v: 0.15 }, { t: 0.36, v: 0.07 }, { t: 0.5, v: 0.15 }, { t: 0.64, v: 0.08 }, { t: 0.78, v: 0.17 }, { t: 0.9, v: -0.08 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.4, v: 0.05 }, { t: 0.88, v: -0.06 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.14, v: 0.05 }, { t: 0.22, v: 0 }, { t: 0.36, v: 0.04 }, { t: 0.5, v: 0 }, { t: 0.64, v: 0.04 }, { t: 0.79, v: 0 }, { t: 0.9, v: 0.05 }, { t: 1, v: 0 }] } },
  // ---- the small things between jobs (item 1829: game/staff/breaks says when), from standing easy, the hands at the sides
  // (the back of a hand up to the brow, drawn across it, flicked dry)
  sweat: { s: 1.9, tracks: {
    ly: [{ t: 0, v: 0 }, { t: 0.14, v: 0.24 }, { t: 0.28, v: 0.594 }, { t: 0.44, v: 0.62 }, { t: 0.55, v: 0.63 }, { t: 0.72, v: 0.3 }, { t: 0.8, v: 0.12, e: 'hit' }, { t: 0.88, v: 0.16 }, { t: 1, v: 0 }], lz: [{ t: 0, v: 0 }, { t: 0.14, v: 0.24 }, { t: 0.28, v: 0.222 }, { t: 0.33, v: 0.225 }, { t: 0.42, v: 0.258 }, { t: 0.55, v: 0.264 }, { t: 0.63, v: 0.3 }, { t: 0.72, v: 0.29 }, { t: 0.8, v: 0.16 }, { t: 1, v: 0 }],
    lx: [{ t: 0, v: 0 }, { t: 0.14, v: 0.05 }, { t: 0.28, v: -0.102 }, { t: 0.33, v: -0.111 }, { t: 0.55, v: -0.293 }, { t: 0.72, v: -0.04 }, { t: 0.8, v: 0.14, e: 'hit' }, { t: 1, v: 0 }],
    lw: [{ t: 0, v: 0 }, { t: 0.14, v: 0.4 }, { t: 0.28, v: 1.25 }, { t: 0.55, v: 1.2 }, { t: 0.72, v: 0.7 }, { t: 0.8, v: -0.2, e: 'hit' }, { t: 0.88, v: 0.1 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.26, v: 0.12 }, { t: 0.42, v: 0.01 }, { t: 0.55, v: -0.05 }, { t: 0.72, v: -0.06 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.28, v: 0.1 }, { t: 0.55, v: -0.14 }, { t: 0.75, v: 0 }, { t: 1, v: 0 }], ht: [{ t: 0, v: 0 }, { t: 0.28, v: 0.08 }, { t: 0.55, v: -0.16 }, { t: 0.78, v: 0 }, { t: 1, v: 0 }],
    squash: [{ t: 0, v: 0 }, { t: 0.12, v: 0.03 }, { t: 0.34, v: -0.03 }, { t: 0.6, v: -0.04 }, { t: 0.82, v: 0.04 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.4, v: 0.05 }, { t: 0.8, v: -0.03 }, { t: 1, v: 0 }], nod: [{ t: 0, v: 0 }, { t: 0.6, v: -0.05 }, { t: 0.82, v: 0.02 }, { t: 1, v: 0 }] } },
  // (the head rolled over from one shoulder to the other, a shrug to finish)
  neck: { s: 2.1, tracks: {
    hs: [{ t: 0, v: 0 }, { t: 0.2, v: 0.3 }, { t: 0.32, v: 0.31 }, { t: 0.56, v: -0.3 }, { t: 0.68, v: -0.31 }, { t: 0.84, v: 0 }, { t: 1, v: 0 }], hn: [{ t: 0, v: 0 }, { t: 0.2, v: 0.05 }, { t: 0.44, v: 0.26 }, { t: 0.62, v: 0.04 }, { t: 0.84, v: -0.1 }, { t: 1, v: 0 }], ht: [{ t: 0, v: 0 }, { t: 0.26, v: -0.1 }, { t: 0.62, v: 0.1 }, { t: 0.84, v: 0 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.26, v: -0.05 }, { t: 0.62, v: 0.05 }, { t: 0.86, v: 0 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.76, v: 0.01 }, { t: 0.86, v: -0.05 }, { t: 1, v: 0, e: 'over' }],
    ry: [{ t: 0, v: 0 }, { t: 0.76, v: 0 }, { t: 0.86, v: 0.05 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.76, v: 0 }, { t: 0.86, v: 0.05 }, { t: 1, v: 0 }], rx: [{ t: 0, v: 0 }, { t: 0.3, v: 0.03 }, { t: 1, v: 0 }], lx: [{ t: 0, v: 0 }, { t: 0.6, v: 0.03 }, { t: 1, v: 0 }] } },
  // (the tongs up and clacked, twice over: tongsBeat's clacks, at 0.3, 0.42, 0.6)
  clack: { s: 1.15, tracks: {
    ry: [{ t: 0, v: 0 }, { t: 0.22, v: 0.14, e: 'over' }, { t: 0.3, v: 0.1, e: 'hit' }, { t: 0.36, v: 0.14 }, { t: 0.42, v: 0.1, e: 'hit' }, { t: 0.52, v: 0.15 }, { t: 0.6, v: 0.1, e: 'hit' }, { t: 0.7, v: 0.12 }, { t: 1, v: 0 }], rz: [{ t: 0, v: 0 }, { t: 0.22, v: -0.05 }, { t: 0.7, v: -0.05 }, { t: 1, v: 0 }],
    squash: [{ t: 0, v: 0 }, { t: 0.22, v: -0.04 }, { t: 0.3, v: 0.02, e: 'hit' }, { t: 0.36, v: -0.03 }, { t: 0.42, v: 0.02, e: 'hit' }, { t: 0.52, v: -0.04 }, { t: 0.6, v: 0.03, e: 'hit' }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.24, v: 0.1 }, { t: 0.56, v: -0.1 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.3, v: 0.07 }, { t: 0.36, v: 0 }, { t: 0.42, v: 0.07 }, { t: 0.52, v: -0.02 }, { t: 0.6, v: 0.09 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.24, v: 0.05 }, { t: 0.56, v: -0.05 }, { t: 1, v: 0 }], turn: [{ t: 0, v: 0 }, { t: 0.24, v: 0.06 }, { t: 0.56, v: -0.05 }, { t: 1, v: 0 }] } },
  // (the tongs over into the other hand, the one that had them shaken out and wiped down the apron, and back: both up before the chest as they're passed,
  // about 0.22 and 0.8 (tongsBeat's SWAP_OVER); the eyes on them, up at the fire in between)
  swap: { s: 2.6, tracks: {
    rx: [{ t: 0, v: 0 }, { t: 0.17, v: -0.19 }, { t: 0.27, v: -0.19 }, { t: 0.37, v: 0.06 }, { t: 0.5, v: 0.05 }, { t: 0.56, v: -0.04 }, { t: 0.68, v: -0.04 }, { t: 0.77, v: -0.19 }, { t: 0.84, v: -0.19 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.17, v: 0.39 }, { t: 0.27, v: 0.39 }, { t: 0.37, v: 0.24 }, { t: 0.41, v: 0.17 }, { t: 0.45, v: 0.24 }, { t: 0.49, v: 0.17 }, { t: 0.55, v: 0.18 }, { t: 0.6, v: 0.07 }, { t: 0.64, v: 0.17 }, { t: 0.69, v: 0.07 }, { t: 0.77, v: 0.39 }, { t: 0.84, v: 0.39 }, { t: 1, v: 0 }],
    rz: [{ t: 0, v: 0 }, { t: 0.17, v: 0.29 }, { t: 0.27, v: 0.29 }, { t: 0.38, v: 0.17 }, { t: 0.5, v: 0.17 }, { t: 0.56, v: 0.16 }, { t: 0.69, v: 0.16 }, { t: 0.77, v: 0.29 }, { t: 0.84, v: 0.29 }, { t: 1, v: 0 }],
    rw: [{ t: 0, v: 0 }, { t: 0.3, v: 0 }, { t: 0.37, v: 0.5 }, { t: 0.41, v: -0.4 }, { t: 0.45, v: 0.5 }, { t: 0.49, v: -0.4 }, { t: 0.55, v: 0.1 }, { t: 0.6, v: 0.3 }, { t: 0.64, v: 0.1 }, { t: 0.69, v: 0.3 }, { t: 0.76, v: 0 }, { t: 1, v: 0 }],
    lx: [{ t: 0, v: 0 }, { t: 0.17, v: -0.29 }, { t: 0.27, v: -0.29 }, { t: 0.4, v: -0.17 }, { t: 0.66, v: -0.17 }, { t: 0.77, v: -0.29 }, { t: 0.84, v: -0.29 }, { t: 1, v: 0 }],
    ly: [{ t: 0, v: 0 }, { t: 0.17, v: 0.38 }, { t: 0.27, v: 0.38 }, { t: 0.4, v: 0.34 }, { t: 0.54, v: 0.36 }, { t: 0.68, v: 0.34 }, { t: 0.77, v: 0.38 }, { t: 0.84, v: 0.38 }, { t: 1, v: 0 }],
    lz: [{ t: 0, v: 0 }, { t: 0.17, v: 0.29 }, { t: 0.27, v: 0.29 }, { t: 0.4, v: 0.28 }, { t: 0.68, v: 0.28 }, { t: 0.77, v: 0.29 }, { t: 0.84, v: 0.29 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.16, v: 0.12 }, { t: 0.27, v: 0.1 }, { t: 0.38, v: 0 }, { t: 0.56, v: 0.09 }, { t: 0.66, v: 0.02 }, { t: 0.79, v: 0.12 }, { t: 1, v: 0 }], ht: [{ t: 0, v: 0 }, { t: 0.2, v: 0.06 }, { t: 0.38, v: -0.16 }, { t: 0.5, v: -0.12 }, { t: 0.6, v: 0.14 }, { t: 0.79, v: 0.05 }, { t: 1, v: 0 }],
    hs: [{ t: 0, v: 0 }, { t: 0.42, v: -0.07 }, { t: 0.62, v: 0.08 }, { t: 0.82, v: 0 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.22, v: -0.03 }, { t: 0.42, v: 0.06 }, { t: 0.62, v: 0.05 }, { t: 0.8, v: -0.03 }, { t: 1, v: 0 }],
    turn: [{ t: 0, v: 0 }, { t: 0.42, v: 0.07 }, { t: 0.62, v: 0.09 }, { t: 0.8, v: 0 }, { t: 1, v: 0 }], nod: [{ t: 0, v: 0 }, { t: 0.2, v: 0.02 }, { t: 0.42, v: -0.03 }, { t: 0.6, v: 0.04 }, { t: 0.82, v: 0.02 }, { t: 1, v: 0 }],
    squash: [{ t: 0, v: 0 }, { t: 0.1, v: -0.02 }, { t: 0.22, v: 0.02 }, { t: 0.37, v: -0.02 }, { t: 0.41, v: 0.02 }, { t: 0.45, v: -0.01 }, { t: 0.49, v: 0.02 }, { t: 0.6, v: 0.03 }, { t: 0.7, v: -0.01 }, { t: 0.8, v: 0.02 }, { t: 1, v: 0 }] } },
  // (down with a hand on the knee for a look at the coals, along them and back, and up)
  peer: { s: 2.6, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.1, v: -0.03 }, { t: 0.3, v: 0.15 }, { t: 0.72, v: 0.14 }, { t: 0.92, v: -0.03 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.1, v: -0.02 }, { t: 0.3, v: 0.13 }, { t: 0.72, v: 0.12 }, { t: 0.9, v: -0.04 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.36, v: 0.08 }, { t: 0.62, v: -0.08 }, { t: 0.9, v: 0 }, { t: 1, v: 0 }],
    hn: [{ t: 0, v: 0 }, { t: 0.3, v: 0.2 }, { t: 0.72, v: 0.18 }, { t: 0.92, v: -0.08 }, { t: 1, v: 0 }], ht: [{ t: 0, v: 0 }, { t: 0.38, v: 0.3 }, { t: 0.46, v: 0.3 }, { t: 0.64, v: -0.3 }, { t: 0.72, v: -0.28 }, { t: 0.9, v: 0 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.38, v: -0.14 }, { t: 0.64, v: 0.14 }, { t: 0.9, v: 0 }, { t: 1, v: 0 }],
    lz: [{ t: 0, v: 0 }, { t: 0.3, v: 0.2 }, { t: 0.72, v: 0.2 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.3, v: 0.06 }, { t: 0.72, v: 0.06 }, { t: 1, v: 0 }], lx: [{ t: 0, v: 0 }, { t: 0.3, v: -0.08 }, { t: 0.72, v: -0.08 }, { t: 1, v: 0 }] } },
  // (a look round to whoever's beside them: chin up, a nod, a smaller one)
  nodTo: { s: 1.5, tracks: {
    ht: [{ t: 0, v: 0 }, { t: 0.2, v: 0.7 }, { t: 0.72, v: 0.7 }, { t: 0.94, v: 0 }, { t: 1, v: 0 }], turn: [{ t: 0, v: 0 }, { t: 0.26, v: 0.14 }, { t: 0.72, v: 0.14 }, { t: 1, v: 0 }], hn: [{ t: 0, v: 0 }, { t: 0.26, v: -0.12 }, { t: 0.4, v: 0.22, e: 'snap' }, { t: 0.5, v: 0 }, { t: 0.6, v: 0.13 }, { t: 0.74, v: 0 }, { t: 1, v: 0 }],
    nod: [{ t: 0, v: 0 }, { t: 0.26, v: -0.04 }, { t: 0.42, v: 0.08, e: 'snap' }, { t: 0.6, v: 0.02 }, { t: 1, v: 0 }], squash: [{ t: 0, v: 0 }, { t: 0.26, v: -0.03 }, { t: 0.42, v: 0.04 }, { t: 0.6, v: 0 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.34, v: 0.1, e: 'over' }, { t: 0.62, v: 0.08 }, { t: 1, v: 0 }], rz: [{ t: 0, v: 0 }, { t: 0.34, v: 0.08 }, { t: 0.62, v: 0.06 }, { t: 1, v: 0 }] } },
  // (a good stretch: both arms up and out, on tiptoe, let go of with a drop)
  reachUp: { s: 2.4, tracks: {
    ry: [{ t: 0, v: 0 }, { t: 0.1, v: -0.02 }, { t: 0.36, v: 0.62 }, { t: 0.6, v: 0.66 }, { t: 0.8, v: 0.02 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.1, v: -0.02 }, { t: 0.36, v: 0.62 }, { t: 0.6, v: 0.66 }, { t: 0.8, v: 0.02 }, { t: 1, v: 0 }], rx: [{ t: 0, v: 0 }, { t: 0.22, v: 0.2 }, { t: 0.36, v: 0.14 }, { t: 0.6, v: 0.1 }, { t: 0.72, v: 0.2 }, { t: 0.86, v: 0 }, { t: 1, v: 0 }], lx: [{ t: 0, v: 0 }, { t: 0.22, v: 0.2 }, { t: 0.36, v: 0.14 }, { t: 0.6, v: 0.1 }, { t: 0.72, v: 0.2 }, { t: 0.86, v: 0 }, { t: 1, v: 0 }],
    rw: [{ t: 0, v: 0 }, { t: 0.12, v: 0.1 }, { t: 0.36, v: 1.3 }, { t: 0.6, v: 1.38 }, { t: 0.8, v: 0.1 }, { t: 1, v: 0 }], lw: [{ t: 0, v: 0 }, { t: 0.12, v: 0.1 }, { t: 0.36, v: 1.3 }, { t: 0.6, v: 1.38 }, { t: 0.8, v: 0.1 }, { t: 1, v: 0 }],
    squash: [{ t: 0, v: 0 }, { t: 0.1, v: 0.04 }, { t: 0.38, v: -0.09 }, { t: 0.6, v: -0.1 }, { t: 0.78, v: 0.06 }, { t: 1, v: 0 }], up: [{ t: 0, v: 0 }, { t: 0.4, v: 0.02 }, { t: 0.6, v: 0.022 }, { t: 0.76, v: 0 }, { t: 1, v: 0 }], nod: [{ t: 0, v: 0 }, { t: 0.4, v: -0.08 }, { t: 0.6, v: -0.1 }, { t: 0.8, v: 0.05 }, { t: 1, v: 0 }], hn: [{ t: 0, v: 0 }, { t: 0.4, v: -0.14 }, { t: 0.6, v: -0.16 }, { t: 0.8, v: 0.1 }, { t: 1, v: 0 }],
    sway: [{ t: 0, v: 0 }, { t: 0.42, v: 0.05 }, { t: 0.58, v: -0.05 }, { t: 0.76, v: 0 }, { t: 1, v: 0 }], hs: [{ t: 0, v: 0 }, { t: 0.42, v: 0.08 }, { t: 0.58, v: -0.08 }, { t: 0.76, v: 0 }, { t: 1, v: 0 }] } },
}
