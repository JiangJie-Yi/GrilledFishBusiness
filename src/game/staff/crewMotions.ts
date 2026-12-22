// The staff's motions, as they're made (items 1828, 1829): for each thing a figure does, the acting laid over it (acting.ts). The numbers here
// are the shop's own; what's changed in developer mode's motion editor is kept in the browser over them (scene/people/crewMotionStore) till
// it's put here. Times run 0..1 over the job's own beat, the hands' touch where the job has it: what they do in between is the acting's.
import type { Motion } from './acting'

export type CrewMotionId =
  | 'stand' | 'walk' | 'greet'
  | 'take' | 'skewer' | 'lay' | 'turn' | 'fan' | 'season' | 'baste' | 'lift' | 'plate' | 'coal'
  | 'serve' | 'clear' | 'wipe' | 'wash' | 'till'
/** a motion's names, and whose it is: by the fire, about the floor, anyone's */
export type MotionName = { id: CrewMotionId; at: 'fire' | 'floor' | 'any'; zh: string; ja: string; en: string }
export const CREW_MOTION_NAMES: readonly MotionName[] = [
  { id: 'take', at: 'fire', zh: '拿料', ja: '材料を取る', en: 'Take food' },
  { id: 'skewer', at: 'fire', zh: '穿串', ja: '串を打つ', en: 'Skewer' },
  { id: 'lay', at: 'fire', zh: '上火', ja: '火にかける', en: 'Lay on the fire' },
  { id: 'turn', at: 'fire', zh: '翻面', ja: '返す', en: 'Turn over' },
  { id: 'fan', at: 'fire', zh: '搧風', ja: 'あおぐ', en: 'Fan the coals' },
  { id: 'season', at: 'fire', zh: '撒調味', ja: '塩を振る', en: 'Season' },
  { id: 'baste', at: 'fire', zh: '刷醬', ja: 'タレを塗る', en: 'Baste' },
  { id: 'lift', at: 'fire', zh: '取下', ja: '火から下ろす', en: 'Take off the fire' },
  { id: 'plate', at: 'fire', zh: '裝盤', ja: '盛り付け', en: 'Plate up' },
  { id: 'coal', at: 'fire', zh: '夾炭', ja: '炭をつぐ', en: 'Add charcoal' },
  { id: 'serve', at: 'floor', zh: '上菜', ja: '配膳', en: 'Serve' },
  { id: 'clear', at: 'floor', zh: '收盤', ja: '下げる', en: 'Clear' },
  { id: 'wipe', at: 'floor', zh: '擦桌', ja: '拭く', en: 'Wipe down' },
  { id: 'wash', at: 'floor', zh: '洗碗', ja: '皿洗い', en: 'Wash up' },
  { id: 'till', at: 'floor', zh: '結帳', ja: '会計', en: 'At the till' },
  { id: 'stand', at: 'any', zh: '站著', ja: '立っている', en: 'Stand' },
  { id: 'walk', at: 'any', zh: '走路', ja: '歩く', en: 'Walk' },
  { id: 'greet', at: 'any', zh: '打招呼', ja: 'あいさつ', en: 'Greet' },
]

export const CREW_MOTIONS: Record<CrewMotionId, Motion> = {
  // (weight going from one foot to the other, a breath, a look round now and then: never quite still)
  stand: { s: 4.2, loop: true, tracks: {
    up: [{ t: 0.2, v: 0.006 }, { t: 0.7, v: -0.006 }], sway: [{ t: 0.1, v: 0.035 }, { t: 0.55, v: -0.035 }], twist: [{ t: 0.3, v: 0.1 }, { t: 0.48, v: 0.1 }, { t: 0.8, v: -0.08 }],
    ry: [{ t: 0.25, v: 0.012 }, { t: 0.75, v: -0.008 }], ly: [{ t: 0.3, v: 0.012 }, { t: 0.8, v: -0.008 }] } },
  walk: { s: 0.62, loop: true, tracks: {
    up: [{ t: 0.12, v: -0.008 }, { t: 0.37, v: 0.02 }, { t: 0.62, v: -0.008 }, { t: 0.87, v: 0.02 }], twist: [{ t: 0.25, v: 0.12 }, { t: 0.75, v: -0.12 }], nod: [{ t: 0, v: 0.05 }, { t: 0.5, v: 0.05 }] } },
  greet: { s: 1.3, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.16, v: -0.1 }, { t: 0.42, v: 0.26, e: 'snap' }, { t: 0.66, v: 0.22 }, { t: 1, v: 0, e: 'over' }], squash: [{ t: 0, v: 0 }, { t: 0.16, v: -0.05 }, { t: 0.42, v: 0.07, e: 'snap' }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.3, v: 0.26, e: 'over' }, { t: 0.62, v: 0.24 }, { t: 1, v: 0 }], rx: [{ t: 0, v: 0 }, { t: 0.3, v: 0.08 }, { t: 0.42, v: 0.02 }, { t: 0.54, v: 0.1 }, { t: 0.66, v: 0.04 }, { t: 1, v: 0 }] } },
  // ---- by the fire: each drawn back a little first, gone into with the whole body, and let settle
  take: { s: 0.9, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.2, v: -0.05 }, { t: 0.5, v: 0.18, e: 'snap' }, { t: 1, v: 0, e: 'over' }], turn: [{ t: 0, v: 0 }, { t: 0.5, v: 0.12 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.28, v: 0.09 }, { t: 0.5, v: 0 }, { t: 0.78, v: 0.1 }, { t: 1, v: 0 }] } },
  skewer: { s: 0.8, tracks: {
    nod: [{ t: 0, v: 0.08 }, { t: 0.35, v: 0.03 }, { t: 0.6, v: 0.16, e: 'snap' }, { t: 1, v: 0.08 }], squash: [{ t: 0, v: 0 }, { t: 0.35, v: -0.02 }, { t: 0.6, v: 0.05, e: 'snap' }, { t: 1, v: 0 }],
    twist: [{ t: 0, v: 0 }, { t: 0.35, v: 0.08 }, { t: 0.6, v: -0.05, e: 'snap' }, { t: 1, v: 0 }], rx: [{ t: 0, v: 0 }, { t: 0.35, v: 0.06 }, { t: 0.6, v: 0, e: 'snap' }, { t: 1, v: 0 }] } },
  lay: { s: 1, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.22, v: -0.07 }, { t: 0.58, v: 0.2 }, { t: 0.74, v: 0.16 }, { t: 1, v: -0.02, e: 'over' }], bend: [{ t: 0, v: 0 }, { t: 0.58, v: 0.1 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.3, v: 0.06 }, { t: 0.62, v: -0.05 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.3, v: 0.13 }, { t: 0.58, v: 0 }, { t: 0.82, v: 0.09 }, { t: 1, v: 0 }], rz: [{ t: 0, v: 0 }, { t: 0.8, v: -0.06 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.5, v: 0.05 }, { t: 1, v: 0 }] } },
  turn: { s: 0.9, tracks: {
    nod: [{ t: 0, v: 0.02 }, { t: 0.2, v: 0.17 }, { t: 0.42, v: -0.08, e: 'snap' }, { t: 0.7, v: 0.09 }, { t: 1, v: 0.02 }], squash: [{ t: 0, v: 0 }, { t: 0.2, v: 0.06 }, { t: 0.42, v: -0.06, e: 'snap' }, { t: 0.72, v: 0.03 }, { t: 1, v: 0 }],
    turn: [{ t: 0, v: 0 }, { t: 0.2, v: 0.1 }, { t: 0.5, v: -0.14, e: 'snap' }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.2, v: 0 }, { t: 0.44, v: 0.12, e: 'snap' }, { t: 0.7, v: 0 }, { t: 1, v: 0 }], rw: [{ t: 0, v: 0 }, { t: 0.2, v: -0.2 }, { t: 0.48, v: 0.7, e: 'over' }, { t: 1, v: 0 }],
    lz: [{ t: 0, v: 0 }, { t: 0.4, v: -0.05 }, { t: 1, v: 0 }] } },
  fan: { s: 0.44, loop: true, tracks: {
    twist: [{ t: 0.1, v: 0.12 }, { t: 0.55, v: -0.1, e: 'snap' }], nod: [{ t: 0.1, v: 0.05 }, { t: 0.55, v: 0.14, e: 'snap' }], sway: [{ t: 0.1, v: 0.03 }, { t: 0.55, v: -0.03 }], up: [{ t: 0.1, v: 0.008 }, { t: 0.55, v: -0.006 }], lx: [{ t: 0.1, v: 0.02 }, { t: 0.55, v: 0.04 }] } },
  season: { s: 1.1, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.25, v: -0.09 }, { t: 0.8, v: -0.05 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.25, v: 0.24, e: 'over' }, { t: 0.78, v: 0.22 }, { t: 1, v: 0 }],
    rw: [{ t: 0, v: 0 }, { t: 0.25, v: 0.5 }, { t: 0.36, v: 0.2 }, { t: 0.47, v: 0.5 }, { t: 0.58, v: 0.2 }, { t: 0.69, v: 0.5 }, { t: 1, v: 0 }], up: [{ t: 0, v: 0 }, { t: 0.25, v: 0.02 }, { t: 0.8, v: 0.015 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.3, v: -0.06 }, { t: 0.75, v: 0.05 }, { t: 1, v: 0 }] } },
  baste: { s: 1, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.2, v: 0.14 }, { t: 0.85, v: 0.12 }, { t: 1, v: 0 }], twist: [{ t: 0, v: 0 }, { t: 0.25, v: 0.1 }, { t: 0.5, v: -0.08 }, { t: 0.75, v: 0.08 }, { t: 1, v: 0 }], rw: [{ t: 0, v: 0 }, { t: 0.25, v: 0.25 }, { t: 0.5, v: -0.15 }, { t: 0.75, v: 0.25 }, { t: 1, v: 0 }] } },
  lift: { s: 0.9, tracks: {
    nod: [{ t: 0, v: 0.05 }, { t: 0.25, v: 0.18 }, { t: 0.5, v: -0.08, e: 'snap' }, { t: 1, v: 0, e: 'over' }], squash: [{ t: 0, v: 0 }, { t: 0.25, v: 0.05 }, { t: 0.5, v: -0.05, e: 'snap' }, { t: 1, v: 0 }], turn: [{ t: 0, v: 0 }, { t: 0.4, v: 0.05 }, { t: 0.8, v: -0.14 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.25, v: 0 }, { t: 0.55, v: 0.14, e: 'over' }, { t: 1, v: 0 }] } },
  plate: { s: 1.1, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.2, v: -0.04 }, { t: 0.55, v: 0.2 }, { t: 0.75, v: 0.2 }, { t: 1, v: 0 }], bend: [{ t: 0, v: 0 }, { t: 0.6, v: 0.08 }, { t: 1, v: 0 }], twist: [{ t: 0, v: 0 }, { t: 0.62, v: 0.05 }, { t: 0.78, v: -0.05 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.3, v: 0.1 }, { t: 0.55, v: 0 }, { t: 0.86, v: 0.08, e: 'over' }, { t: 1, v: 0 }] } },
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
  // ---- about the floor
  serve: { s: 1, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.18, v: -0.05 }, { t: 0.55, v: 0.18 }, { t: 0.78, v: 0.12 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.5, v: 0.07 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.3, v: 0.08 }, { t: 0.55, v: 0 }, { t: 0.8, v: 0.07 }, { t: 1, v: 0 }] } },
  clear: { s: 0.9, tracks: { nod: [{ t: 0, v: 0 }, { t: 0.4, v: 0.18, e: 'snap' }, { t: 1, v: -0.02, e: 'over' }], turn: [{ t: 0, v: 0 }, { t: 0.4, v: 0.08 }, { t: 0.8, v: -0.06 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.4, v: 0 }, { t: 0.7, v: 0.1 }, { t: 1, v: 0 }] } },
  wipe: { s: 0.8, loop: true, tracks: { twist: [{ t: 0.1, v: 0.16 }, { t: 0.6, v: -0.16 }], nod: [{ t: 0.1, v: 0.14 }, { t: 0.6, v: 0.18 }], sway: [{ t: 0.1, v: 0.05 }, { t: 0.6, v: -0.05 }] } },
  wash: { s: 0.7, loop: true, tracks: { nod: [{ t: 0.1, v: 0.1 }, { t: 0.6, v: 0.14 }], twist: [{ t: 0.2, v: 0.07 }, { t: 0.7, v: -0.07 }], up: [{ t: 0.1, v: 0.005 }, { t: 0.6, v: -0.005 }] } },
  till: { s: 1.2, tracks: { nod: [{ t: 0, v: 0 }, { t: 0.3, v: 0.1 }, { t: 0.7, v: 0.06 }, { t: 1, v: 0 }], twist: [{ t: 0, v: 0 }, { t: 0.4, v: 0.08 }, { t: 0.8, v: -0.06 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.2, v: 0.03 }, { t: 0.3, v: 0 }, { t: 0.45, v: 0.03 }, { t: 0.55, v: 0 }, { t: 1, v: 0 }] } },
}
