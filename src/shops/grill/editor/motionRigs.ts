// (item 1828) Whose motions the editor's on: the staff's (the acting laid over their work, game/staff/crewMotions) or the customers' (their actions,
// data/motions). Each with its motions' names, its joints as they're to be called, how far they go, and where its changes are kept.
import { MOTION_IDS, type MotionId } from '@/data/motions'
import { GUEST_REACH, handAsked } from '@/game/guests/clipSheet'
import { CLIPS } from '@/game/guests/motion'
import { REACH, type Channel, type Motion, type TrackId } from '@/game/staff/acting'
import { CREW_MOTION_NAMES, FROM_WAIST, OWN_LENGTH, type CrewMotionId, type MotionName } from '@/game/staff/crewMotions'
import { changedMotions, editedMotion, motionChanged, oldMotion, onMotions, setMotion, shopMotion } from '@/scene/people/crewMotionStore'
import { changedClips, guestChanged, guestSheet, onGuestMotions, setGuestSheet, shopSheet } from '@/scene/people/guestMotionStore'

type Said = { zh: string; ja: string; en: string }
/** what on the figure's taken hold of (motionPlayer's PoseHolds), and the group of joints it moves; a hand by whose it is, their own right the one
 * to their -x (the staff's figures call that one L, and so do their channels; the customers' actions call it right) */
export type Hold = 'body' | 'head' | 'right' | 'left'
export type Rig = {
  key: 'crew' | 'guest'
  /** the motions, in their groups */
  groups: readonly (Said & { motions: readonly (Said & { id: string })[] })[]
  /** which channels each hand's are: `r`'s or `l`'s */
  hands: Record<'right' | 'left', 'r' | 'l'>
  /** the joints, by what they're taken hold of by */
  joints: readonly (Said & { hold: Hold; rows: readonly (Said & { c: Channel })[] })[]
  reach: Record<Channel, number>
  /** whether a key says how it's come to (a customer's are all smooth) */
  eases: boolean
  first: string
  of: (id: string) => Motion
  /** the shop's own */
  own: (id: string) => Motion
  changed: (id: string) => boolean
  /** one changed before the shop's own was made over, that doesn't go with it any more: kept, not played */
  old: (id: string) => Motion | null
  set: (id: string, m: Motion | null, keep?: boolean) => void
  on: (f: () => void) => () => void
  /** a hand that goes where it's asked in this motion: not to be moved */
  fixed: (id: string, h: Hold) => boolean
  /** (item 2026) whether a joint shows in this motion at all: one done from the waist up has the rest of them where the shop has it (crewMotions' FROM_WAIST) */
  shows: (id: string, c: Channel) => boolean
  /** how long it is, the editor's to change (some are timed by the shop) */
  timed: (id: string) => boolean
  /** (item 2026) a hand of theirs put on something the shop has somewhere (a door's pull, a plate): where on it's the editor's to change */
  touches: (id: string) => boolean
}
/** what a motion at a door has besides: their hand on it, and how far they've drawn it by then */
export const DOOR_JOINTS: Said & { rows: readonly (Said & { c: TrackId })[] } = { zh: '門', ja: '戸', en: 'Door', rows: [{ c: 'grip', zh: '手扣門把', ja: '手をかける', en: 'Hand on it' }, { c: 'door', zh: '門拉開多少', ja: '戸の動き', en: 'Drawn' }] }
export const atDoor = (rig: Rig, id: string) => !!rig.own(id).tracks.door
const HAND = (h: 'r' | 'l'): (Said & { c: Channel })[] => [
  { c: `${h}y`, zh: '高低', ja: '高さ', en: 'Height' }, { c: `${h}x`, zh: '往外', ja: '外へ', en: 'Out' }, { c: `${h}z`, zh: '往前', ja: '前へ', en: 'Forward' }, { c: `${h}w`, zh: '手腕', ja: '手首', en: 'Wrist' }]
const RIGHT = { hold: 'right', zh: '右手', ja: '右手', en: 'Right hand' } as const, LEFT = { hold: 'left', zh: '左手', ja: '左手', en: 'Left hand' } as const

const at = (k: MotionName['at']) => CREW_MOTION_NAMES.filter((x) => x.at === k)
/** (the motions whose hands the shop puts on something) */
const HANDS_AT: ReadonlySet<string> = new Set<CrewMotionId>(['slideOpen', 'slideShut', 'pushDoor', 'openLid', 'serve', 'clear', 'change'])
/** (item 2026: those the shop has both hands in, all the way: on a tray, a broom, a box, a phone) */
const HANDS_FULL: ReadonlySet<string> = new Set<CrewMotionId>(['carry', 'change', 'sweep', 'mop', 'fromHigh', 'fromLow', 'setDown', 'openLid', 'shoveDoor', 'climb', 'descend', 'call', 'swipe', 'feed'])
/** (what's moved of them whole; and the customers' whose hands, and whose time, are the shop's: on a stool, a leaf, the chopsticks) */
const TRUNK: ReadonlySet<Channel> = new Set<Channel>(['nod', 'sway', 'turn', 'up', 'squash'])
const SHOP_HANDS: ReadonlySet<string> = new Set<MotionId>(['shoes', 'sitDown', 'standUp', 'fridge', 'pay', 'bite', 'sip'])
export const CREW_RIG: Rig = {
  key: 'crew', first: 'turn', reach: REACH, eases: true, hands: { right: 'l', left: 'r' },
  groups: [{ zh: '燒烤', ja: '焼き場', en: 'Grill', motions: at('fire') }, { zh: '廚房', ja: '厨房', en: 'Kitchen', motions: at('kitchen') }, { zh: '外場', ja: 'ホール', en: 'Floor', motions: at('floor') }, { zh: '開門', ja: '戸', en: 'Doors', motions: at('door') }, { zh: '平常', ja: 'ふだん', en: 'Any time', motions: at('any') }, { zh: '空檔', ja: '合間', en: 'Breaks', motions: at('break') }],
  joints: [
    { hold: 'body', zh: '身體', ja: '体', en: 'Body', rows: [
      { c: 'nod', zh: '前後傾', ja: '前後傾斜', en: 'Lean' }, { c: 'sway', zh: '左右搖', ja: '横揺れ', en: 'Sway' }, { c: 'turn', zh: '轉身', ja: '体を回す', en: 'Turn' }, { c: 'up', zh: '起伏', ja: '上下', en: 'Rise' },
      { c: 'squash', zh: '壓扁', ja: 'つぶれる', en: 'Squash' }, { c: 'bend', zh: '彎腰', ja: '腰曲げ', en: 'Bend' }, { c: 'twist', zh: '扭腰', ja: '腰ひねり', en: 'Twist' }] },
    { hold: 'head', zh: '頭', ja: '頭', en: 'Head', rows: [{ c: 'hn', zh: '低頭抬頭', ja: 'うなずき', en: 'Nod' }, { c: 'ht', zh: '轉頭', ja: '振り向く', en: 'Turn' }, { c: 'hs', zh: '歪頭', ja: '首かしげ', en: 'Tilt' }] },
    { ...LEFT, rows: HAND('r') }, { ...RIGHT, rows: HAND('l') }],
  of: (id) => editedMotion(id as CrewMotionId), own: (id) => shopMotion(id as CrewMotionId), changed: (id) => motionChanged(id as CrewMotionId), old: (id) => oldMotion(id as CrewMotionId), set: (id, m, keep) => setMotion(id as CrewMotionId, m, keep), on: onMotions,
  fixed: (id, h) => (h === 'right' || h === 'left') && HANDS_FULL.has(id), shows: (id, c) => !TRUNK.has(c) || !FROM_WAIST.has(id as CrewMotionId), timed: (id) => OWN_LENGTH.has(id as CrewMotionId), touches: (id) => HANDS_AT.has(id),
}

const GUEST_NAMES: Record<MotionId, readonly [string, string, string]> = {
  slideOpen: ['開拉門', '戸を開ける', 'Slide open'], slideShut: ['關拉門', '戸を閉める', 'Slide shut'],
  shoes: ['換鞋', '靴を替える', 'Change shoes'], sitDown: ['坐下', '席に着く', 'Sit down'], standUp: ['起身', '席を立つ', 'Get up'], fridge: ['拿飲料', '飲み物を取る', 'Take a drink'],
  pay: ['付錢', 'お金を払う', 'Pay'], bite: ['夾菜吃', '一口食べる', 'A bite'], sip: ['喝一口', '一口飲む', 'A sip'],
  gassho: ['合掌開動', 'いただきます', 'Give thanks'], cheers: ['乾杯', '乾杯', 'Cheers'], raise: ['舉手點菜', '手を挙げる', 'Hand up'], crane: ['探頭看廚房', '厨房をのぞく', 'Peek over'], stretch: ['伸懶腰', '伸びをする', 'Stretch'],
  bow: ['鞠躬', 'おじぎ', 'Bow'], wave: ['揮手再見', '手を振る', 'Wave'], nod: ['點頭', 'うなずく', 'Nod'],
  laugh: ['大笑', '大笑い', 'Laugh'], hooray: ['歡呼', 'バンザイ', 'Hooray'], pump: ['握拳叫好', 'ガッツポーズ', 'Fist pump'], groan: ['唉一聲', 'ため息', 'Groan'], choke: ['嗆到', 'つーん', 'Wasabi!'], jolt: ['被雷嚇到', '雷に驚く', 'Jolt'],
  yawn: ['打呵欠', 'あくび', 'Yawn'], nodOff: ['打瞌睡', '舟を漕ぐ', 'Nod off'], nodDeep: ['睡著了', '眠り込む', 'Asleep'], startle: ['驚醒', '飛び起きる', 'Jolt awake'], comeTo: ['慢慢醒來', '目を覚ます', 'Come to'], nudgeR: ['推右邊的人', '右をつつく', 'Nudge right'], nudgeL: ['推左邊的人', '左をつつく', 'Nudge left'],
}
const some = (ids: readonly MotionId[]) => ids.filter((id) => MOTION_IDS.includes(id)).map((id) => ({ id, zh: GUEST_NAMES[id][0], ja: GUEST_NAMES[id][1], en: GUEST_NAMES[id][2] }))
export const GUEST_RIG: Rig = {
  key: 'guest', first: 'wave', reach: GUEST_REACH, eases: false, hands: { right: 'r', left: 'l' },
  groups: [{ zh: '用餐', ja: '食事', en: 'At table', motions: some(['bite', 'sip', 'raise', 'gassho', 'cheers', 'crane', 'stretch', 'fridge', 'pay']) }, { zh: '招呼', ja: 'あいさつ', en: 'Greeting', motions: some(['bow', 'wave', 'nod']) }, { zh: '進出', ja: '出入り', en: 'In and out', motions: some(['slideOpen', 'slideShut', 'shoes', 'sitDown', 'standUp']) },
    { zh: '情緒', ja: '気持ち', en: 'Feeling', motions: some(['laugh', 'hooray', 'pump', 'groan', 'choke', 'jolt']) }, { zh: '想睡', ja: '眠い', en: 'Sleepy', motions: some(['yawn', 'nodOff', 'nodDeep', 'startle', 'comeTo', 'nudgeR', 'nudgeL']) }],
  joints: [
    { hold: 'body', zh: '身體', ja: '体', en: 'Body', rows: [{ c: 'nod', zh: '前後傾', ja: '前後傾斜', en: 'Lean' }, { c: 'turn', zh: '轉身', ja: '体を回す', en: 'Turn' }, { c: 'up', zh: '起伏', ja: '上下', en: 'Rise' }] },
    { hold: 'head', zh: '頭', ja: '頭', en: 'Head', rows: [{ c: 'bend', zh: '低頭抬頭', ja: 'うなずき', en: 'Nod' }, { c: 'twist', zh: '轉頭', ja: '振り向く', en: 'Turn' }] },
    { ...RIGHT, rows: HAND('r') }, { ...LEFT, rows: HAND('l') }],
  of: (id) => guestSheet(id as MotionId), own: (id) => shopSheet(id as MotionId), changed: (id) => guestChanged(id as MotionId), old: () => null, set: (id, m, keep) => setGuestSheet(id as MotionId, m, keep), on: onGuestMotions,
  fixed: (id, h) => (h === 'right' || h === 'left') && (SHOP_HANDS.has(id) || handAsked(CLIPS[id as MotionId], h)), shows: () => true, timed: (id) => id !== 'gassho' && id !== 'cheers' && !SHOP_HANDS.has(id), touches: (id) => id === 'slideOpen' || id === 'slideShut',
}
/** everything that's been changed, the staff's and the customers', as it'd be written into the shop's own */
export const allChanges = () => { const crew = changedMotions(), guests = changedClips(); return { ...(Object.keys(crew).length ? { crewMotions: crew } : {}), ...(Object.keys(guests).length ? { guestMotions: guests } : {}) } }
