// (item 1541, the owner's 「老闆及客人的手機也應該跟著優化，跟櫃檯的品質差不多。」: his was a red slab with a strip of made-up posts sliding up it,
// whatever he read out) The boss's phone (item 475's) as the customers' is (scene/people/phoneLook's: its rounded case, the black glass round its
// screen, the cameras up in the corner of its back; the same size in his hand as theirs in theirs), its case red as it was, against his white
// coat; and its screen his own, the app he reads out from (game/staff/bossPhone's face): the port's prices, a video, the shop's own page with its
// reviews, the weather, the news. Painted as it changes (another app, another day, the language switched), its clock as the minute turns,
// never every frame; its middle scrolled as he flicks at it, its top and foot staying put as an app's do. Three draws, as it was: the body (its
// case, glass, cameras in one, coloured on its points), its ink, its screen.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { BossPhoneApp } from '@/data/bossLines'
import type { Lang } from '@/data/i18n'
import { type BossPhoneFace, type Catch, bossPhoneFace, phoneDrawn, phonePainted, phoneRepaint } from '@/game/staff/bossPhone'
import { type Clock, dateAt, hhmm } from '@/game/world/clock'
import type { Sky } from '@/game/world/weather'
import { PHONE, phonePieces } from '@/scene/people/phoneLook'
import {
  type C, beerPhoto, bell, bookmark, box, chevronLeft, clipText, dot, dots, downArrow, fillPoly, fishPhoto, fishShape, fontOf, heart, homeBar, house,
  inLang, menuLines, pageLang, person, pill, pin, plusBox, ring, rule, search, seq, shareArrow, star, stars, statusBar, stroke, text, thumbUp,
  vgrad, within, wrapText,
} from '@/scene/people/phoneDraw'
import { NO_RAY } from '@/scene/interact/pickable'
import { colourVertices } from '@/scene/render/StaticBatch'
import { inkModel } from '@/scene/render/inkHull'
import { warmLater, whenWarm } from '@/scene/render/Prewarm'

/** his case's colour (item 475's red) */
const CASE = '#c8432b'
const BODY_MAT = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true })

// ---- the screen: one shape of three strips, its top and its foot fixed, its middle the window the app's long middle is scrolled through
const SX = PHONE.w / 2 - PHONE.edgeX, SY = PHONE.h / 2 - PHONE.edgeY, SZ = -PHONE.d / 2 - 0.0005
/** the screen in its picture's pixels: 256 across, as long as its shape is */
const W = 256, SH = Math.round((W * SY) / SX)
/** the picture's height; the gap between its parts (black: what their smaller copies take in, far off) */
const PH = 1024, GAP = 8
/** each app's fixed top and foot (pixels: the rest's the window its middle scrolls in) */
const LAYOUT: Record<BossPhoneApp, { head: number; foot: number }> = {
  market: { head: 88, foot: 58 }, video: { head: 168, foot: 58 }, reviews: { head: 64, foot: 58 }, weather: { head: 66, foot: 46 }, news: { head: 100, foot: 58 },
}
const SCREEN_GEO = (() => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 3), 3))
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(12 * 3).map((_, i) => (i % 3 === 2 ? -1 : 0)), 3))
  // (its UVs rewritten as its middle's scrolled)
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12 * 2), 2).setUsage(THREE.DynamicDrawUsage))
  // (each strip's corners: its left top, right top, right foot, left foot as seen from in front (its right at -x), wound to face -z)
  g.setIndex([0, 3, 2, 0, 2, 1, 4, 7, 6, 4, 6, 5, 8, 11, 10, 8, 10, 9])
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, SZ), Math.hypot(SX, SY))
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-SX, -SY, SZ), new THREE.Vector3(SX, SY, SZ))
  return g
})()
/** strip `k` from `p0` to `p1` down the screen (pixels), showing the picture's rows `t0` to `t1` */
function strip(k: number, p0: number, p1: number, t0: number, t1: number) {
  const pos = SCREEN_GEO.attributes.position as THREE.BufferAttribute, uv = SCREEN_GEO.attributes.uv as THREE.BufferAttribute
  const y0 = SY - (p0 / SH) * 2 * SY, y1 = SY - (p1 / SH) * 2 * SY
  pos.setXYZ(k * 4, SX, y0, SZ); pos.setXYZ(k * 4 + 1, -SX, y0, SZ); pos.setXYZ(k * 4 + 2, -SX, y1, SZ); pos.setXYZ(k * 4 + 3, SX, y1, SZ)
  uv.setXY(k * 4, 0, t0 / PH); uv.setXY(k * 4 + 1, 1, t0 / PH); uv.setXY(k * 4 + 2, 1, t1 / PH); uv.setXY(k * 4 + 3, 0, t1 / PH)
}

const SCREEN = (() => {
  if (typeof document === 'undefined') return null
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = PH
  const t = new THREE.CanvasTexture(cv)
  // (the picture runs top to bottom, as the canvas does; its lettering held whole whatever the textures' cap, as the till's phone's)
  t.flipY = false
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  t.userData.capScale = 2
  return { c: cv.getContext('2d')!, t }
})()
const SCREEN_MAT = new THREE.MeshBasicMaterial({ map: SCREEN?.t ?? null, toneMapped: false })

/** his phone's body: phoneLook's pieces but its screen, each coloured on its points (its case his red), one shape */
const BODY_GEO = (() => {
  const pieces = phonePieces(), shown = pieces.filter((p) => p.pic !== 4)
  for (const p of shown) colourVertices(p.geo, new THREE.Color(p.pic === 5 ? CASE : p.colour))
  const g = mergeGeometries(shown.map((p) => p.geo))!
  for (const p of pieces) p.geo.dispose()
  return g
})()
/** his phone, its middle at its origin (phoneLook's frame: along it +y, its screen on its -z side, its right edge seen from in front at -x) */
export function makeBossPhone() {
  const g = new THREE.Group()
  const body = new THREE.Mesh(BODY_GEO, BODY_MAT), screen = new THREE.Mesh(SCREEN_GEO, SCREEN_MAT)
  g.add(body, screen)
  inkModel(body, () => false, { width: 0.0022, weld: true })
  g.traverse((o) => { o.raycast = NO_RAY })
  return g
}
// (its programs linked with the page's, not as he first takes it out)
if (typeof document !== 'undefined') { const g = new THREE.Group(); g.add(makeBossPhone()); warmLater(g) }

// ---- what's on it, and how far its middle's scrolled
const DRAWN = phoneDrawn()
/** when it was last asked to show what it shows (every frame he has it out) */
let SHOWN_AT = -1e9
let FACE: BossPhoneFace | null = null
/** the minute it was last painted whole at (its sky's tones: by day or by night) */
const TONE_AT = { minute: 12 * 60 }
const SCROLL = { at: 0, to: 0, max: 0, dir: 1 }
/** its picture made what's to be shown now (all of it, or its clock): nothing done if it's that already */
export function paintBossPhone(app: BossPhoneApp, ck: Clock, lang: Lang) {
  SHOWN_AT = performance.now()
  paint(app, ck, lang)
}
function paint(app: BossPhoneApp, ck: Clock, lang: Lang) {
  if (!SCREEN) return
  const what = phoneRepaint(DRAWN, app, ck, lang)
  if (!what) return
  const { c, t } = SCREEN, l = LAYOUT[app], words = T[lang]
  inLang(lang)
  if (what === 'all') {
    FACE = bossPhoneFace(app, ck)
    TONE_AT.minute = ck.minute
    c.fillStyle = '#000000'; c.fillRect(0, 0, W, PH)
    const bodyAt = l.head + l.foot + 2 * GAP, bodyH = PH - bodyAt
    let long = 0
    part(c, 0, l.head, () => APPS[app].head(c, FACE!, words, ck))
    part(c, l.head + GAP, l.foot, () => APPS[app].foot(c, words, l.foot, FACE!))
    part(c, bodyAt, bodyH, () => { long = APPS[app].body(c, FACE!, words, ck, bodyH) })
    corners(c, l)
    seams(c, l)
    strip(0, 0, l.head, 0, l.head)
    strip(2, SH - l.foot, SH, l.head + GAP, l.head + GAP + l.foot)
    SCREEN_GEO.attributes.position.needsUpdate = true
    SCROLL.max = Math.max(0, Math.min(bodyH, long + 14) - (SH - l.head - l.foot))
    SCROLL.at = SCROLL.to = 0
    SCROLL.dir = 1
    scrollTo(0)
  } else if (FACE) {
    part(c, 0, l.head, () => APPS[app].head(c, FACE!, words, ck))
    corners(c, l)
    seams(c, l)
  }
  phonePainted(DRAWN, app, ck, lang)
  t.needsUpdate = true
}
// (each app painted once soon after loading, one at a time between frames, in the page's language: the first painting of each (its lettering
// and its sizes first met, its code first run) took 13 to 60 ms in a headless Chrome, a stop in the picture the first time he'd have taken his
// phone out to it; each after, another app or another day, 1 to 3 ms. Not while he has it out: what's on it stays his)
if (SCREEN) whenWarm(() => {
  const apps = Object.keys(LAYOUT) as BossPhoneApp[], ck: Clock = { day: 1, minute: 12 * 60 }
  const idle = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  const next = (i: number) => {
    if (i >= apps.length) return
    const go = () => {
      if (performance.now() - SHOWN_AT < 1000) { next(i); return }
      paint(apps[i], ck, pageLang())
      next(i + 1)
    }
    if (idle) idle(go, { timeout: 4000 }); else setTimeout(go, 400)
  }
  next(0)
})
/** a part of the picture: drawn by `f` in its own frame (its top left the origin), kept to its rows */
function part(c: C, y: number, h: number, f: () => void) {
  c.save(); c.translate(0, y); c.beginPath(); c.rect(0, 0, W, h); c.clip(); f(); c.restore()
}
/** the screen's corners round (black past them, as the glass round it): the top's two on its top, the foot's on its foot */
function corners(c: C, l: { head: number; foot: number }) {
  const r = 20
  c.save(); c.beginPath(); c.rect(0, 0, W, l.head); c.clip()
  c.fillStyle = '#000000'; c.beginPath(); c.rect(0, 0, W, SH); c.roundRect(0, 0, W, SH, r); c.fill('evenodd')
  c.restore()
  const fy = l.head + GAP
  c.save(); c.beginPath(); c.rect(0, fy, W, l.foot); c.clip()
  c.fillStyle = '#000000'; c.beginPath(); c.rect(0, fy + l.foot - SH, W, SH); c.roundRect(0, fy + l.foot - SH, W, SH, r); c.fill('evenodd')
  c.restore()
}
/** the gaps between the parts filled with their edges' own rows (half each), so a smaller copy of the picture, far off, takes in no black
 * where one part meets the next on the screen */
function seams(c: C, l: { head: number; foot: number }) {
  const cv = c.canvas, h = GAP / 2, fy = l.head + GAP, by = fy + l.foot + GAP
  c.drawImage(cv, 0, l.head - 1, W, 1, 0, l.head, W, h)
  c.drawImage(cv, 0, fy, W, 1, 0, fy - h, W, h)
  c.drawImage(cv, 0, fy + l.foot - 1, W, 1, 0, fy + l.foot, W, h)
  c.drawImage(cv, 0, by, W, 1, 0, by - h, W, h)
}
/** its middle shown from `px` down it */
function scrollTo(px: number) {
  if (!DRAWN.app) return
  const l = LAYOUT[DRAWN.app], top = l.head + l.foot + 2 * GAP + px
  strip(1, l.head, SH - l.foot, top, top + SH - l.head - l.foot)
  SCREEN_GEO.attributes.uv.needsUpdate = true
}
/** taken out again: its page back at its top (what he reads out is up there) */
export function openBossPhone() {
  SCROLL.at = SCROLL.to = 0
  SCROLL.dir = 1
  scrollTo(0)
}
/** a flick of his thumb: on down it by a little under half a screen; at its end, back up it the same way, and down again from its top */
export function flickBossPhone() {
  if (!DRAWN.app || SCROLL.max <= 0) return
  const l = LAYOUT[DRAWN.app], step = Math.round((SH - l.head - l.foot) * 0.42)
  if (SCROLL.dir > 0 && SCROLL.to >= SCROLL.max) SCROLL.dir = -1
  else if (SCROLL.dir < 0 && SCROLL.to <= 0) SCROLL.dir = 1
  SCROLL.to = Math.min(SCROLL.max, Math.max(0, SCROLL.to + SCROLL.dir * step))
}
/** the scroll eased toward where it's flicked to (its strip's place along the picture rewritten only while it moves) */
export function easeBossPhone(dt: number) {
  const d = SCROLL.to - SCROLL.at
  if (Math.abs(d) < 0.3) { if (d) { SCROLL.at = SCROLL.to; scrollTo(SCROLL.at) } return }
  SCROLL.at += d * Math.min(1, dt * 9)
  scrollTo(SCROLL.at)
}

// ---- the words, in each language
const T = {
  zh: {
    port: '漁港行情', portSub: '今日拍賣價・每公斤', cheap: '便宜', season: '當季', vsY: '較昨日', more: '其他魚種', updated: '資料更新 05:30',
    fish: { ayu: '香魚', aji: '竹筴魚', saba: '鯖魚', sanma: '秋刀魚', tai: '真鯛', ika: '魷魚', ebi: '明蝦' } as Record<Catch, string>,
    portTabs: ['行情', '新聞', '收藏', '我的'],
    vTitle: '海鷗搶魚大作戰，漁夫追了三條街', vMeta: '128萬次觀看・1 天前', channel: '港町日常', subs: '42萬位訂閱者', sub: '訂閱', likes: '8.6萬', share: '分享', dl: '下載',
    comments: '留言 2,341', cmts: [['小魚', '哈哈哈哈笑死'], ['阿凱', '漁夫的表情太好笑了'], ['吃貨小姐', '海鷗：這條是我的'], ['Amy Chen', '看了十遍還在笑']],
    next: ['漁港清晨的拍賣現場', '貓咪看到海鷗的反應'], nextMeta: ['港町日常・36萬次觀看', '動物日記・92萬次觀看'], vTabs: ['首頁', '短片', '', '訂閱', '你'],
    shop: '火鉢居酒屋', revTabs: ['總覽', '評論', '相片'], sort: ['最新', '評分最高'], guide: '在地嚮導・32 則評論', now: '剛剛', isNew: '新',
    review: '烤魚超好吃！外皮酥脆、魚肉多汁，老闆人也很好，下次還要再來！', helpful: '有幫助', older: [['佐藤 美咲', '3 天前', '氣氛很好，炭火的香味很棒。', 5], ['Kevin 林', '1 週前', '串燒好吃，價格也合理。', 4]] as [string, string, string, number][],
    mapTabs: ['探索', '已儲存', '貢獻', '更新'],
    city: '大阪市北區', here: '目前位置', today: '今天', tomorrow: '明天', week: ['週日', '週一', '週二', '週三', '週四', '週五', '週六'], hi: '最高', lo: '最低',
    rainP: '降雨機率', sky: { clear: '晴', cloudy: '多雲', rain: '雨', typhoon: '颱風' } as Record<Sky, string>, days5: '五日預報', humid: '濕度', wind: '風速', windDir: '北風',
    news: '每日新聞', newsTabs: ['焦點', '生活', '國際', '財經', '運動'], lead: '備長炭價格再漲　燒烤店業者叫苦', leadMeta: '財經・1 小時前',
    body: '備長炭的批發價格本月再度上漲。不少燒烤店和居酒屋表示，炭的成本一年比一年重，有的店已經在考慮調整菜單的價格。',
    related: '相關新聞', h2: '老字號醬油店　百年木桶還在用', meta2: '生活・3 小時前', h3: '研究：每天散步三十分鐘有助睡眠', meta3: '健康・4 小時前', newsTabsFoot: ['首頁', '影音', '追蹤', '我的'],
  },
  ja: {
    port: '港の相場', portSub: '本日のセリ値・1kgあたり', cheap: '安値', season: '旬', vsY: '前日比', more: 'その他の魚', updated: '05:30 更新',
    fish: { ayu: '鮎', aji: '鯵', saba: '鯖', sanma: '秋刀魚', tai: '真鯛', ika: 'スルメイカ', ebi: '車海老' } as Record<Catch, string>,
    portTabs: ['相場', 'ニュース', 'お気に入り', 'マイページ'],
    vTitle: 'カモメが魚を奪って大逃走、漁師さん三丁目まで追う', vMeta: '128万回視聴・1日前', channel: '港町ぐらし', subs: 'チャンネル登録者数 42万人', sub: '登録', likes: '8.6万', share: '共有', dl: 'オフライン',
    comments: 'コメント 2,341', cmts: [['ゆき', '笑いが止まらない'], ['けんじ', '漁師さんの顔よ'], ['まめ', 'カモメ「これは俺のだ」'], ['はるか', '10回見ても笑う']],
    next: ['早朝の漁港、セリの現場', 'カモメを見た猫の反応'], nextMeta: ['港町ぐらし・36万回視聴', 'どうぶつ日記・92万回視聴'], vTabs: ['ホーム', 'ショート', '', '登録', 'マイページ'],
    shop: '火鉢居酒屋', revTabs: ['概要', 'クチコミ', '写真'], sort: ['新しい順', '評価の高い順'], guide: 'ローカルガイド・クチコミ 32 件', now: 'たった今', isNew: 'NEW',
    review: '焼き魚が最高！皮はパリッと身はふっくら、大将も気さくでまた来たいお店です。', helpful: '参考になった', older: [['佐藤 美咲', '3日前', '雰囲気が良くて炭の香りが最高。', 5], ['Kevin 林', '1週間前', '串焼きが美味しくて値段も手頃。', 4]] as [string, string, string, number][],
    mapTabs: ['見つける', '保存済み', '投稿', '最新'],
    city: '大阪市北区', here: '現在地', today: '今日', tomorrow: '明日', week: ['日曜', '月曜', '火曜', '水曜', '木曜', '金曜', '土曜'], hi: '最高', lo: '最低',
    rainP: '降水確率', sky: { clear: '晴れ', cloudy: 'くもり', rain: '雨', typhoon: '台風' } as Record<Sky, string>, days5: '週間天気', humid: '湿度', wind: '風速', windDir: '北の風',
    news: '毎日ニュース', newsTabs: ['トップ', '生活', '国際', '経済', 'スポーツ'], lead: '備長炭がまた値上がり　焼き鳥店に悲鳴', leadMeta: '経済・1時間前',
    body: '備長炭の卸値が今月また上がった。焼き鳥店や居酒屋からは、炭代が年々重くなっているとの声が上がり、メニューの値上げを考える店も出てきた。',
    related: '関連ニュース', h2: '老舗の醤油蔵、百年の木桶いまも現役', meta2: '生活・3時間前', h3: '1日30分の散歩で睡眠の質が向上　新研究', meta3: '健康・4時間前', newsTabsFoot: ['ホーム', '動画', 'フォロー', 'マイページ'],
  },
  en: {
    port: 'Port Prices', portSub: "Today's auction · per kg", cheap: 'Cheap', season: 'In season', vsY: 'vs yesterday', more: 'More fish', updated: 'Updated 05:30',
    fish: { ayu: 'Sweetfish', aji: 'Horse mackerel', saba: 'Mackerel', sanma: 'Saury', tai: 'Sea bream', ika: 'Squid', ebi: 'Prawns' } as Record<Catch, string>,
    portTabs: ['Prices', 'News', 'Saved', 'Me'],
    vTitle: 'Seagull steals a fish, fisherman chases it three streets', vMeta: '1.2M views · 1 day ago', channel: 'Harbour Days', subs: '420K subscribers', sub: 'Subscribe', likes: '86K', share: 'Share', dl: 'Download',
    comments: 'Comments 2,341', cmts: [['foodie_kat', "I can't stop laughing"], ['Jake R.', "The fisherman's face!"], ['Anna K.', 'Seagull: mine now'], ['nightowl88', 'Watched it ten times']],
    next: ['Dawn at the fish auction', 'Cat meets a seagull'], nextMeta: ['Harbour Days · 360K views', 'Animal Diary · 920K views'], vTabs: ['Home', 'Shorts', '', 'Subs', 'You'],
    shop: 'Hibachi Izakaya', revTabs: ['Overview', 'Reviews', 'Photos'], sort: ['Newest', 'Highest'], guide: 'Local Guide · 32 reviews', now: 'just now', isNew: 'NEW',
    review: 'The grilled fish is amazing! Crisp skin, juicy inside, and the owner is lovely. Coming back for sure!', helpful: 'Helpful', older: [['Sarah Lee', '3 days ago', 'Lovely atmosphere, great charcoal smell.', 5], ['Kevin 林', 'a week ago', 'Tasty skewers, fair prices.', 4]] as [string, string, string, number][],
    mapTabs: ['Explore', 'Saved', 'Contribute', 'Updates'],
    city: 'Kita, Osaka', here: 'Current location', today: 'Today', tomorrow: 'Tomorrow', week: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], hi: 'H', lo: 'L',
    rainP: 'Chance of rain', sky: { clear: 'Sunny', cloudy: 'Cloudy', rain: 'Rain', typhoon: 'Typhoon' } as Record<Sky, string>, days5: '5-day forecast', humid: 'Humidity', wind: 'Wind', windDir: 'N',
    news: 'Daily News', newsTabs: ['Top', 'Life', 'World', 'Business', 'Sports'], lead: 'Charcoal prices rise again, and grill shops feel it', leadMeta: 'Business · 1 hour ago',
    body: 'Wholesale binchotan prices went up again this month. Grill shops and izakayas say charcoal costs more every year, and some are thinking of raising their menu prices.',
    related: 'Related', h2: 'Old soy sauce maker still uses 100-year-old barrels', meta2: 'Life · 3 hours ago', h3: 'Study: a 30-minute daily walk helps you sleep', meta3: 'Health · 4 hours ago', newsTabsFoot: ['Home', 'Video', 'Following', 'Me'],
  },
} satisfies Record<Lang, unknown>
type Words = (typeof T)['zh']

/** an app: its top (drawn again with its clock), its long middle (giving back how far down it drew: its scroll ends there), its foot */
type App = {
  head: (c: C, f: BossPhoneFace, t: Words, ck: Clock) => void
  body: (c: C, f: BossPhoneFace, t: Words, ck: Clock, h: number) => number
  foot: (c: C, t: Words, h: number, f: BossPhoneFace) => void
}

// ---- a foot of tabs: each its icon over its name, the first lit
function tabs(c: C, names: string[], h: number, on: string, off: string, bg: string, icons: ((x: number, y: number, col: string) => void)[], light = false) {
  c.fillStyle = bg; c.fillRect(0, 0, W, h)
  rule(c, 0, 0, W, light ? 'rgba(255,255,255,0.12)' : '#e3e3e3')
  const n = names.length, cw = W / n
  names.forEach((s, i) => {
    const x = cw * (i + 0.5), col = i === 0 ? on : off
    icons[i]?.(x, 16, col)
    if (s) text(c, s, x, 33, 8, col, { align: 'center', weight: i === 0 ? 700 : 500, max: cw - 6 })
  })
  homeBar(c, W, h, light)
}

/** the weather's marks: the sun (by night the moon), a cloud, a cloud with rain */
function skyIcon(c: C, x: number, y: number, s: number, sky: Sky, night = false) {
  const moon = (mx: number, my: number, r: number) => {
    c.fillStyle = '#f4e7b0'; c.beginPath(); c.arc(mx, my, r, Math.PI * 0.3, Math.PI * 1.75); c.arc(mx + r * 0.42, my - r * 0.24, r * 0.78, Math.PI * 1.62, Math.PI * 0.42, true); c.closePath(); c.fill()
  }
  const cloud = (cx: number, cy: number, k: number, col: string) => {
    c.fillStyle = col; c.beginPath()
    c.arc(cx - k * 0.42, cy + k * 0.08, k * 0.3, Math.PI * 0.5, Math.PI * 1.5)
    c.arc(cx - k * 0.1, cy - k * 0.14, k * 0.36, Math.PI * 1.05, Math.PI * 1.85)
    c.arc(cx + k * 0.3, cy + k * 0.02, k * 0.3, Math.PI * 1.3, Math.PI * 0.5)
    c.closePath(); c.fill()
  }
  if (sky === 'clear' && night) moon(x, y, s * 0.34)
  else if (sky === 'clear') {
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; stroke(c, [x + Math.cos(a) * s * 0.36, y + Math.sin(a) * s * 0.36, x + Math.cos(a) * s * 0.48, y + Math.sin(a) * s * 0.48], '#ffc531', Math.max(1.4, s * 0.07)) }
    dot(c, x, y, s * 0.26, '#ffc531'); dot(c, x - s * 0.06, y - s * 0.06, s * 0.15, 'rgba(255,240,170,0.8)')
  } else if (sky === 'cloudy') {
    if (night) moon(x + s * 0.2, y - s * 0.18, s * 0.2); else dot(c, x + s * 0.18, y - s * 0.16, s * 0.2, '#ffc531')
    cloud(x, y + s * 0.06, s * 0.9, '#e9eef4'); cloud(x + s * 0.02, y + s * 0.1, s * 0.82, '#ffffff')
  } else if (sky === 'typhoon') {
    // (item 1686: the typhoon's mark as the weather bureau draws it, two arms swept round its eye, behind a dark cloud; the rain from it blown
    // over hard)
    c.strokeStyle = '#ff6a5a'; c.lineWidth = Math.max(1.4, s * 0.08); c.lineCap = 'round'
    c.beginPath(); c.arc(x + s * 0.22, y - s * 0.2, s * 0.13, 0, Math.PI * 2); c.stroke()
    c.beginPath(); c.arc(x + s * 0.22, y - s * 0.2, s * 0.25, Math.PI * 1.05, Math.PI * 1.55); c.stroke()
    c.beginPath(); c.arc(x + s * 0.22, y - s * 0.2, s * 0.25, Math.PI * 0.05, Math.PI * 0.55); c.stroke()
    cloud(x - s * 0.04, y + s * 0.02, s * 0.86, '#9aa6b6')
    for (let i = 0; i < 4; i++) stroke(c, [x - s * 0.3 + i * s * 0.2, y + s * 0.26, x - s * 0.46 + i * s * 0.2, y + s * 0.42], '#4aa3ff', Math.max(1.4, s * 0.07))
  } else {
    cloud(x, y - s * 0.06, s * 0.9, sky === 'thunder' ? '#9aa6b6' : '#c9d3df')
    for (let i = 0; i < 3; i++) stroke(c, [x - s * 0.22 + i * s * 0.22, y + s * 0.22, x - s * 0.3 + i * s * 0.22, y + s * 0.42], '#4aa3ff', Math.max(1.4, s * 0.07))
    // (item 1707: a thunderstorm's, a bolt from its cloud over the rain)
    if (sky === 'thunder') stroke(c, [x + s * 0.06, y + s * 0.12, x - s * 0.06, y + s * 0.3, x + s * 0.06, y + s * 0.3, x - s * 0.06, y + s * 0.48], '#ffd23f', Math.max(1.6, s * 0.08))
  }
}

/** a fish of the port's, drawn small (`w` across): the fish their own colours, the squid and the prawn their own shapes */
function catchIcon(c: C, fish: Catch, x: number, y: number, w: number) {
  const h = w * 0.42
  if (fish === 'ika') {
    fillPoly(c, [x - w * 0.5, y, x - w * 0.05, y - h * 0.5, x + w * 0.12, y, x - w * 0.05, y + h * 0.5], '#f0c7b0')
    for (let i = -2; i <= 2; i++) stroke(c, [x + w * 0.1, y + i * h * 0.12, x + w * 0.5, y + i * h * 0.2], '#e2a98c', Math.max(1, w * 0.05))
    dot(c, x + w * 0.02, y - h * 0.08, Math.max(0.8, w * 0.04), '#222')
  } else if (fish === 'ebi') {
    c.strokeStyle = '#e8613a'; c.lineWidth = h * 0.5; c.lineCap = 'round'
    c.beginPath(); c.arc(x, y + h * 0.3, w * 0.3, Math.PI * 1.1, Math.PI * 1.95); c.stroke()
    stroke(c, [x - w * 0.32, y + h * 0.1, x - w * 0.5, y - h * 0.5], '#e8613a', Math.max(1, w * 0.03))
    fillPoly(c, [x + w * 0.28, y + h * 0.1, x + w * 0.5, y - h * 0.15, x + w * 0.48, y + h * 0.35], '#f08a5a')
  } else {
    const col: Record<string, [string, string]> = { ayu: ['#7d8a52', '#f1ecd2'], aji: ['#7f97a8', '#e9eef2'], saba: ['#3f7d8a', '#e8eef0'], sanma: ['#5a6f8f', '#e6ebf2'], tai: ['#e2707a', '#fbe3e0'] }
    const [back, belly] = col[fish]
    fishShape(c, x, y, fish === 'sanma' ? w * 1.1 : w, fish === 'sanma' ? h * 0.7 : h, back, belly)
    if (fish === 'saba') for (let i = 0; i < 4; i++) stroke(c, [x - w * 0.15 + i * w * 0.1, y - h * 0.4, x - w * 0.1 + i * w * 0.1, y - h * 0.15], '#1f3f48', 1)
    if (fish === 'ayu') dot(c, x - w * 0.12, y - h * 0.05, h * 0.12, '#f2c94c')
  }
}
const yen = (n: number) => `¥${n.toLocaleString('en-US')}`
/** up (red, as prices go in Japan and Taiwan) or down (blue): its mark and the per cent */
function moved(c: C, x: number, y: number, change: number, px: number, align: CanvasTextAlign = 'right') {
  const col = change > 0 ? '#e5383b' : change < 0 ? '#1f7ae0' : '#8a8a8a'
  text(c, `${change > 0 ? '▲' : change < 0 ? '▼' : '－'} ${Math.abs(change)}%`, x, y, px, col, { align, weight: 700 })
}

const APPS: Record<BossPhoneApp, App> = {
  // ---- the port's prices: the sweetfish's card (what he reads out), then the rest
  market: {
    head: (c, _f, t, ck) => {
      c.fillStyle = vgrad(c, 0, 88, ['#0b3a63', '#124b7c']); c.fillRect(0, 0, W, 88)
      statusBar(c, W, true, hhmm(ck.minute))
      chevronLeft(c, 14, 44, 14, '#ffffff', 2)
      text(c, t.port, 30, 44, 15, '#ffffff', { weight: 800, max: 150 })
      search(c, 236, 44, 15, '#ffffff', 1.8)
      const d = dateAt(ck)
      text(c, t.portSub, 16, 70, 9, 'rgba(255,255,255,0.78)', { max: 150 })
      pill(c, 178, 61, 66, 18, 'rgba(255,255,255,0.16)')
      text(c, `${d.getMonth() + 1}/${d.getDate()} ${t.week[d.getDay()]}`, 211, 70.5, 8.5, '#ffffff', { align: 'center', weight: 600, max: 60 })
    },
    body: (c, f, t, _ck, h) => {
      c.fillStyle = '#eef2f6'; c.fillRect(0, 0, W, h)
      const ayu = f.port.find((p) => p.fish === 'ayu')
      if (ayu) {
        box(c, 10, 12, W - 20, 118, 12, '#ffffff')
        box(c, 10, 12, 5, 118, 2.5, '#ff8a1f')
        c.fillStyle = vgrad(c, 22, 82, ['#dff1ff', '#f4fbff']); c.beginPath(); c.roundRect(24, 22, 96, 60, 8); c.fill()
        for (let i = 0; i < 3; i++) stroke(c, [28, 64 + i * 6, 116, 62 + i * 6], 'rgba(120,170,210,0.35)', 1)
        catchIcon(c, 'ayu', 72, 52, 74)
        text(c, t.fish.ayu, 130, 36, 16, '#111111', { weight: 800, max: 70 })
        pill(c, 130, 50, 44, 17, '#ff8a1f'); text(c, t.cheap, 152, 58.8, 9, '#ffffff', { align: 'center', weight: 800, max: 40 })
        text(c, yen(ayu.yen), 130, 90, 20, '#111111', { weight: 800 })
        c.font = fontOf(20, 800)
        text(c, '/kg', 132 + c.measureText(yen(ayu.yen)).width, 93, 9, '#7a7a7a')
        text(c, t.vsY, 24, 112, 9, '#7a7a7a', { max: 60 })
        moved(c, 90, 112, ayu.change, 11, 'left')
        // (its price over the week, down today)
        const xs = [150, 166, 182, 198, 214, 230], ys = [104, 101, 106, 100, 103, 120]
        stroke(c, xs.flatMap((x, i) => [x, ys[i]]), '#1f7ae0', 1.6)
        dot(c, 230, 120, 3, '#1f7ae0')
      }
      text(c, t.more, 14, 148, 9.5, '#6b7685', { weight: 700 })
      let y = 160
      for (const p of f.port) {
        if (p.fish === 'ayu') continue
        box(c, 10, y, W - 20, 50, 10, '#ffffff')
        catchIcon(c, p.fish, 40, y + 25, 40)
        text(c, t.fish[p.fish], 70, y + (p.tag ? 18 : 25), 12, '#111111', { weight: 700, max: 90 })
        if (p.tag === 'season') { pill(c, 70, y + 28, 34, 14, '#2ea44f'); text(c, t.season, 87, y + 35.3, 8, '#ffffff', { align: 'center', weight: 800, max: 30 }) }
        text(c, yen(p.yen), 236, y + 19, 12.5, '#111111', { align: 'right', weight: 800 })
        moved(c, 236, y + 35, p.change, 9)
        y += 56
      }
      text(c, t.updated, W / 2, y + 12, 8.5, '#8a94a0', { align: 'center' })
      return y + 24
    },
    foot: (c, t, h) => tabs(c, t.portTabs, h, '#124b7c', '#8a94a0', '#ffffff', [
      (x, y, col) => { stroke(c, [x - 8, y + 6, x - 3, y, x + 1, y + 3, x + 8, y - 6], col, 2); stroke(c, [x + 3, y - 6, x + 8, y - 6, x + 8, y - 1], col, 2) },
      (x, y, col) => { c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - 8, y - 7, 16, 14, 2); c.stroke(); stroke(c, [x - 5, y - 3, x + 5, y - 3], col, 1.3); stroke(c, [x - 5, y + 1, x + 2, y + 1], col, 1.3) },
      (x, y, col) => star(c, x, y, 8, col, 0, col),
      (x, y, col) => { ring(c, x, y - 3, 3.6, col, 1.5); c.strokeStyle = col; c.beginPath(); c.arc(x, y + 8, 7, Math.PI * 1.15, Math.PI * 1.85); c.stroke() },
    ]),
  },

  // ---- a funny video: a gull off with a fish, a fisherman after it; its title, the comments, what's next
  video: {
    head: (c, _f, _t, ck) => {
      c.fillStyle = '#0f0f0f'; c.fillRect(0, 0, W, 168)
      statusBar(c, W, true, hhmm(ck.minute))
      within(c, 0, 24, W, 144, 0, () => gullVideo(c, 0, 24, W, 144))
      text(c, '1:12 / 3:05', 8, 154, 8.5, '#ffffff', { weight: 600 })
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, 165, W, 2.6); c.fillStyle = '#ff0033'; c.fillRect(0, 165, 98, 2.6); dot(c, 98, 166.3, 4.6, '#ff0033')
    },
    body: (c, _f, t, _ck, h) => {
      c.fillStyle = '#0f0f0f'; c.fillRect(0, 0, W, h)
      wrapText(c, t.vTitle, 10, 16, 12.5, '#f1f1f1', W - 20, 17, 2, 700)
      text(c, t.vMeta, 10, 50, 8.5, '#aaaaaa')
      person(c, 22, 74, 12, 2)
      text(c, t.channel, 40, 69, 10, '#f1f1f1', { weight: 700, max: 110 })
      text(c, t.subs, 40, 81, 8, '#aaaaaa', { max: 110 })
      pill(c, 180, 62, 66, 24, '#f1f1f1'); text(c, t.sub, 213, 74.5, 9.5, '#0f0f0f', { align: 'center', weight: 700, max: 58 })
      pill(c, 10, 96, 96, 26, '#272727')
      thumbUp(c, 26, 109, 13, '#f1f1f1', 1.4); text(c, t.likes, 38, 109.5, 9, '#f1f1f1', { weight: 600 })
      c.fillStyle = '#4d4d4d'; c.fillRect(76, 100, 1, 18); thumbUp(c, 90, 110, 13, '#f1f1f1', 1.4, true)
      pill(c, 112, 96, 64, 26, '#272727'); shareArrow(c, 127, 109, 12, '#f1f1f1', 1.4); text(c, t.share, 137, 109.5, 9, '#f1f1f1', { weight: 600, max: 36 })
      pill(c, 182, 96, 64, 26, '#272727'); downArrow(c, 195, 109, 12, '#f1f1f1', 1.4); text(c, t.dl, 205, 109.5, 9, '#f1f1f1', { weight: 600, max: 38 })
      box(c, 10, 134, W - 20, 196, 10, '#212121')
      text(c, t.comments, 20, 150, 10, '#f1f1f1', { weight: 700 })
      t.cmts.forEach(([who, s], i) => {
        const y = 176 + i * 38
        person(c, 30, y + 4, 10, i + 3)
        text(c, who, 48, y - 3, 8, '#aaaaaa', { max: 180 })
        clipText(c, s, 48, y + 10, 10, '#f1f1f1', W - 70)
        thumbUp(c, 220, y + 10, 10, '#aaaaaa', 1.2)
      })
      t.next.forEach((s, i) => {
        const y = 344 + i * 72
        within(c, 10, y, 108, 61, 6, () => (i ? catThumb(c, 10, y, 108, 61) : auctionThumb(c, 10, y, 108, 61)))
        pill(c, 86, y + 47, 28, 11, 'rgba(0,0,0,0.75)'); text(c, i ? '4:48' : '12:30', 100, y + 52.8, 7, '#ffffff', { align: 'center', weight: 600 })
        wrapText(c, s, 126, y + 9, 10, '#f1f1f1', W - 136, 14, 2, 600)
        wrapText(c, t.nextMeta[i], 126, y + 40, 8, '#aaaaaa', W - 136, 11, 2)
      })
      return 344 + 2 * 72
    },
    foot: (c, t, h) => tabs(c, t.vTabs, h, '#ffffff', '#cfcfcf', '#0f0f0f', [
      (x, y, col) => house(c, x, y, 15, col),
      (x, y, col) => { c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - 6, y - 8, 12, 16, 4); c.stroke(); fillPoly(c, [x - 2, y - 3, x + 3, y, x - 2, y + 3], col) },
      (x, y, col) => { ring(c, x, y + 4, 12, col, 1.5); stroke(c, [x, y - 1, x, y + 9], col, 1.6); stroke(c, [x - 5, y + 4, x + 5, y + 4], col, 1.6) },
      (x, y, col) => { c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - 8, y - 5, 16, 12, 2); c.stroke(); fillPoly(c, [x - 2, y - 2, x + 3, y + 1, x - 2, y + 4], col); stroke(c, [x - 6, y - 8, x + 6, y - 8], col, 1.3) },
      (x, y) => person(c, x, y, 8, 1),
    ], true),
  },

  // ---- the shop's own page on the map app, the newest review on top: a guest's word on the grilled fish
  reviews: {
    head: (c, _f, t, ck) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, 64)
      statusBar(c, W, false, hhmm(ck.minute))
      chevronLeft(c, 14, 44, 14, '#202124', 2)
      text(c, t.shop, 30, 44, 14, '#202124', { weight: 800, max: 150 })
      shareArrow(c, 210, 44, 14, '#202124', 1.5)
      dots(c, 238, 44, 14, '#202124', true)
      rule(c, 0, 63, W, '#e8eaed')
    },
    body: (c, _f, t, _ck, h) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, h)
      within(c, 0, 0, W, 104, 0, () => shopFront(c, 0, 0, W, 104))
      let x = 14
      t.revTabs.forEach((s, i) => {
        c.font = fontOf(10.5, i === 1 ? 700 : 500)
        const w = c.measureText(s).width
        text(c, s, x, 122, 10.5, i === 1 ? '#1a73e8' : '#5f6368', { weight: i === 1 ? 700 : 500 })
        if (i === 1) box(c, x - 2, 132, w + 4, 2.6, 1.3, '#1a73e8')
        x += w + 26
      })
      rule(c, 0, 134, W, '#e8eaed')
      x = 12
      t.sort.forEach((s, i) => {
        c.font = fontOf(9, 600)
        const w = c.measureText(s).width + 22
        if (i === 0) pill(c, x, 144, w, 22, '#e8f0fe'); else { c.strokeStyle = '#dadce0'; c.lineWidth = 1; c.beginPath(); c.roundRect(x + 0.5, 144.5, w - 1, 21, 10.5); c.stroke() }
        text(c, s, x + w / 2, 155.5, 9, i === 0 ? '#1967d2' : '#3c4043', { align: 'center', weight: 600 })
        x += w + 6
      })
      // (the newest: a guest's five stars, just now, the grilled fish)
      person(c, 30, 196, 15, 0)
      text(c, '焼き魚好き', 52, 190, 11, '#202124', { weight: 700 })
      text(c, t.guide, 52, 204, 8.5, '#70757a', { max: 180 })
      stars(c, 16, 228, 5.4, 5, '#fbbc04', 1.4)
      text(c, t.now, 82, 228.5, 9, '#70757a')
      c.font = fontOf(9)
      const nw = c.measureText(t.now).width
      pill(c, 88 + nw, 221, 26, 15, '#e6f4ea'); text(c, t.isNew, 101 + nw, 228.8, 7.5, '#137333', { align: 'center', weight: 800, max: 22 })
      const lines = wrapText(c, t.review, 16, 250, 11, '#202124', W - 32, 16, 5)
      const py = 250 + lines * 16
      within(c, 16, py, 108, 80, 8, () => fishPhoto(c, 16, py, 108, 80))
      within(c, 130, py, 108, 80, 8, () => beerPhoto(c, 130, py, 108, 80))
      thumbUp(c, 24, py + 100, 13, '#5f6368', 1.4); text(c, `${t.helpful} 3`, 36, py + 100.5, 9, '#5f6368', { weight: 600 })
      shareArrow(c, 130, py + 100, 12, '#5f6368', 1.3); text(c, t.share, 140, py + 100.5, 9, '#5f6368', { weight: 600 })
      rule(c, 0, py + 118, W, '#e8eaed')
      let end = py + 134
      t.older.forEach(([who, ago, s, n], i) => {
        const y = py + 134 + i * 86
        person(c, 28, y + 10, 13, i + 3)
        text(c, who, 48, y + 4, 10.5, '#202124', { weight: 700, max: 180 })
        stars(c, 48, y + 19, 4.4, n, '#fbbc04', 1.1)
        text(c, ago, 104, y + 19.5, 8.5, '#70757a')
        end = y + 42 + wrapText(c, s, 16, y + 42, 10.5, '#202124', W - 32, 15, 2) * 15
      })
      return end
    },
    foot: (c, t, h) => tabs(c, t.mapTabs, h, '#1a73e8', '#5f6368', '#ffffff', [
      (x, y, col) => pin(c, x, y + 8, 18, col),
      (x, y, col) => bookmark(c, x, y, 15, col, 1.6),
      (x, y, col) => plusBox(c, x, y, 15, col, 1.5),
      (x, y, col) => bell(c, x, y, 16, col, 1.5),
    ]),
  },

  // ---- the weather: today now, tomorrow's card (what he reads out), the days ahead
  weather: {
    head: (c, f, t, ck) => {
      const [top, mid] = skyTones(f.days[0].sky, TONE_AT.minute)
      c.fillStyle = vgrad(c, 0, 66, [top, mid]); c.fillRect(0, 0, W, 66)
      statusBar(c, W, true, hhmm(ck.minute))
      pin(c, W / 2 - 46, 50, 13, '#ffffff', mid)
      text(c, t.city, W / 2 - 36, 42, 13, '#ffffff', { weight: 800, max: 110 })
      text(c, t.here, W / 2, 58, 8, 'rgba(255,255,255,0.8)', { align: 'center' })
      menuLines(c, 236, 42, 14, '#ffffff', 1.6)
    },
    body: (c, f, t, ck, h) => {
      const [, mid, low] = skyTones(f.days[0].sky, TONE_AT.minute)
      c.fillStyle = vgrad(c, 0, h, [mid, low, low]); c.fillRect(0, 0, W, h)
      const d0 = f.days[0], d1 = f.days[1]
      // (now: today's sky, how warm it is, today's high and low)
      skyIcon(c, 64, 58, 76, d0.sky, nightAt(TONE_AT.minute))
      c.font = '200 64px -apple-system, "Segoe UI Light", "Segoe UI", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#ffffff'
      c.fillText(`${f.now}°`, 118, 86)
      text(c, t.sky[d0.sky], 122, 104, 12, '#ffffff', { weight: 700 })
      text(c, `${t.hi} ${d0.hi}°  ${t.lo} ${d0.lo}°`, 122, 120, 9.5, 'rgba(255,255,255,0.85)', { max: 128 })
      // (tomorrow's card)
      box(c, 12, 140, W - 24, 92, 14, 'rgba(255,255,255,0.22)')
      text(c, `${t.tomorrow}・${t.week[d1.weekday]}`, 26, 160, 11, '#ffffff', { weight: 800, max: 120 })
      skyIcon(c, 54, 194, 46, d1.sky)
      text(c, t.sky[d1.sky], 88, 186, 18, '#ffffff', { weight: 800, max: 70 })
      text(c, `${t.hi} ${d1.hi}°  ${t.lo} ${d1.lo}°`, 88, 210, 9.5, 'rgba(255,255,255,0.9)', { max: 80 })
      text(c, t.rainP, 236, 184, 8.5, 'rgba(255,255,255,0.85)', { align: 'right', max: 70 })
      text(c, `${d1.rain}%`, 236, 204, 18, d1.rain >= 50 ? '#bfe2ff' : '#ffffff', { align: 'right', weight: 800 })
      // (the days ahead: each its name, its sky, its chance of rain, its low to its high)
      box(c, 12, 244, W - 24, 296, 14, 'rgba(255,255,255,0.16)')
      text(c, t.days5, 26, 262, 9.5, 'rgba(255,255,255,0.85)', { weight: 700 })
      rule(c, 24, 274, W - 48, 'rgba(255,255,255,0.25)')
      const lo = Math.min(...f.days.map((d) => d.lo)), hi = Math.max(...f.days.map((d) => d.hi))
      f.days.forEach((d, k) => {
        const y = 296 + k * 40
        text(c, k === 0 ? t.today : k === 1 ? t.tomorrow : t.week[d.weekday], 24, y, 10.5, '#ffffff', { weight: k === 1 ? 800 : 600, max: 60 })
        skyIcon(c, 97, y, 22, d.sky)
        text(c, d.rain >= 30 ? `${d.rain}%` : '', 111, y + 1, 8.5, '#bfe2ff', { weight: 700 })
        text(c, `${d.lo}°`, 150, y, 10, 'rgba(255,255,255,0.75)', { align: 'right' })
        pill(c, 156, y - 2.5, 50, 5, 'rgba(255,255,255,0.22)')
        const a = 156 + ((d.lo - lo) / Math.max(1, hi - lo)) * 50, b = 156 + ((d.hi - lo) / Math.max(1, hi - lo)) * 50
        pill(c, a, y - 2.5, Math.max(6, b - a), 5, '#ffd25f')
        text(c, `${d.hi}°`, 234, y, 10, '#ffffff', { align: 'right', weight: 700 })
        if (k < 5) rule(c, 24, y + 20, W - 48, 'rgba(255,255,255,0.14)')
      })
      // (how damp it is, the wind)
      // (item 1686: a typhoon's, damp through and a gale)
      const wet = d0.sky === 'typhoon' ? 96 : d0.sky === 'rain' ? 88 : d0.sky === 'thunder' ? 82 : d0.sky === 'cloudy' ? 71 : 56, wind = (d0.sky === 'typhoon' ? 17 : 2) + Math.floor(seq(ck.day)() * 4)
      box(c, 12, 552, 112, 84, 14, 'rgba(255,255,255,0.16)'); box(c, 132, 552, 112, 84, 14, 'rgba(255,255,255,0.16)')
      text(c, t.humid, 24, 570, 9, 'rgba(255,255,255,0.8)', { weight: 700 }); text(c, `${wet}%`, 24, 600, 22, '#ffffff', { weight: 700 })
      text(c, t.wind, 144, 570, 9, 'rgba(255,255,255,0.8)', { weight: 700 }); text(c, `${wind} m/s`, 144, 600, 20, '#ffffff', { weight: 700 })
      text(c, t.windDir, 144, 622, 9, 'rgba(255,255,255,0.8)')
      return 636
    },
    foot: (c, _t, h, f) => {
      c.fillStyle = skyTones(f.days[0].sky, TONE_AT.minute)[2]; c.fillRect(0, 0, W, h)
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, 0, W, h)
      c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(16, 10); c.lineTo(22, 7); c.lineTo(28, 10); c.lineTo(34, 7); c.lineTo(34, 21); c.lineTo(28, 24); c.lineTo(22, 21); c.lineTo(16, 24); c.closePath(); c.stroke()
      for (let i = 0; i < 3; i++) dot(c, W / 2 - 10 + i * 10, 15, 2.6, i === 0 ? '#ffffff' : 'rgba(255,255,255,0.4)')
      menuLines(c, 234, 15, 14, '#ffffff', 1.6)
      homeBar(c, W, h, true)
    },
  },

  // ---- the news: the charcoal's price up again
  news: {
    head: (c, _f, t, ck) => {
      c.fillStyle = '#c8102e'; c.fillRect(0, 0, W, 64)
      statusBar(c, W, true, hhmm(ck.minute))
      text(c, t.news, 14, 44, 15, '#ffffff', { weight: 800, max: 150 })
      search(c, 208, 44, 15, '#ffffff', 1.8)
      menuLines(c, 236, 44, 15, '#ffffff', 1.8)
      c.fillStyle = '#ffffff'; c.fillRect(0, 64, W, 36)
      let x = 12
      t.newsTabs.forEach((s, i) => {
        const on = i === 3
        c.font = fontOf(10, on ? 700 : 400)
        const w = c.measureText(s).width
        text(c, s, x, 82, 10, on ? '#c8102e' : '#5f5f5f', { weight: on ? 700 : 400 })
        if (on) box(c, x, 94, w, 2.6, 1.3, '#c8102e')
        x += w + 17
      })
      rule(c, 0, 99, W, '#e4e4e4')
    },
    body: (c, _f, t, _ck, h) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, h)
      within(c, 0, 0, W, 132, 0, () => charcoalPicture(c, 0, 0, W, 132))
      c.font = fontOf(8.5, 800)
      const tw = c.measureText(t.newsTabs[3]).width + 16
      pill(c, 10, 8, tw, 16, '#c8102e'); text(c, t.newsTabs[3], 10 + tw / 2, 16.3, 8.5, '#ffffff', { align: 'center', weight: 800 })
      const n = wrapText(c, t.lead, 12, 150, 14, '#111111', W - 24, 19, 3, 800)
      let y = 150 + n * 19
      text(c, t.leadMeta, 12, y, 8.5, '#8a8a8a')
      y += 20
      y += wrapText(c, t.body, 12, y, 10.5, '#333333', W - 24, 16, 6) * 16 + 8
      box(c, 0, y, W, 8, 0, '#f2f2f2')
      text(c, t.related, 12, y + 24, 11, '#111111', { weight: 800 })
      const more: [string, string, (x: number, y: number) => void][] = [
        [t.h2, t.meta2, (px, py) => barrels(c, px, py, 84, 62)],
        [t.h3, t.meta3, (px, py) => { c.fillStyle = vgrad(c, py, py + 62, ['#bfe3f5', '#e9f5ec']); c.fillRect(px, py, 84, 62); c.fillStyle = '#7cbf6a'; c.fillRect(px, py + 38, 84, 24); stroke(c, [px + 42, py + 62, px + 48, py + 46, px + 42, py + 38], '#e8dcc0', 5); dot(c, px + 16, py + 30, 9, '#3f8a4a'); dot(c, px + 68, py + 28, 10, '#3f8a4a'); person(c, px + 54, py + 46, 6, 1) }],
      ]
      more.forEach(([s, meta, pic], i) => {
        const ry = y + 40 + i * 80
        wrapText(c, s, 12, ry + 10, 11, '#111111', 138, 15, 3, 600)
        text(c, meta, 12, ry + 58, 8.5, '#8a8a8a')
        within(c, 160, ry, 84, 62, 6, () => pic(160, ry))
        rule(c, 12, ry + 72, W - 24, '#e9e9e9')
      })
      return y + 40 + 2 * 80
    },
    foot: (c, t, h) => tabs(c, t.newsTabsFoot, h, '#c8102e', '#8a8a8a', '#ffffff', [
      (x, y, col) => house(c, x, y, 15, col),
      (x, y, col) => { c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - 8, y - 6, 16, 12, 3); c.stroke(); fillPoly(c, [x - 2, y - 3, x + 3, y, x - 2, y + 3], col) },
      (x, y, col) => heart(c, x, y, 7, col, false, 1.5),
      (x, y, col) => { ring(c, x, y - 3, 3.6, col, 1.5); c.strokeStyle = col; c.beginPath(); c.arc(x, y + 8, 7, Math.PI * 1.15, Math.PI * 1.85); c.stroke() },
    ]),
  },
}

/** the weather app's sky: its top, its middle and its foot, by today's sky and whether it's dark */
const nightAt = (minute: number) => minute < 5 * 60 + 30 || minute >= 18 * 60
function skyTones(sky: Sky, minute: number): [string, string, string] {
  if (nightAt(minute)) return sky === 'clear' ? ['#0e1c3d', '#1d3263', '#2a3f72'] : ['#1b2233', '#2b3447', '#3a4559']
  return sky === 'clear' ? ['#2f7fd8', '#4d9be6', '#7cbcf0'] : sky === 'cloudy' ? ['#6d7f96', '#8798ad', '#a5b3c4'] : ['#46566b', '#5d6d82', '#7a899c']
}

// ---- pictures of his apps'
/** a gull flying off over the harbour with a fish in its beak, the fisherman running after it along the quay */
function gullVideo(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = vgrad(c, y, y + h * 0.62, ['#7fc3f2', '#cfe9fb']); c.fillRect(x, y, w, h * 0.62)
  c.fillStyle = vgrad(c, y + h * 0.6, y + h, ['#3d86c6', '#24598f']); c.fillRect(x, y + h * 0.6, w, h * 0.4)
  for (let i = 0; i < 6; i++) pill(c, x + ((i * 47) % w), y + h * (0.68 + (i % 3) * 0.08), 26, 1.6, 'rgba(255,255,255,0.45)')
  // (a boat at its mooring, the quay's planks, a crate)
  fillPoly(c, [x + w * 0.62, y + h * 0.6, x + w * 0.98, y + h * 0.6, x + w * 0.93, y + h * 0.7, x + w * 0.66, y + h * 0.7], '#f4f1ea')
  box(c, x + w * 0.72, y + h * 0.48, w * 0.12, h * 0.12, 2, '#e2523a'); stroke(c, [x + w * 0.78, y + h * 0.48, x + w * 0.78, y + h * 0.3], '#6b4a2a', 1.6)
  c.fillStyle = '#8a5a32'; c.fillRect(x, y + h * 0.74, w * 0.55, h * 0.26)
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(40,20,8,0.35)'; c.fillRect(x + i * w * 0.095, y + h * 0.74, 1.2, h * 0.26) }
  box(c, x + w * 0.38, y + h * 0.62, w * 0.12, h * 0.13, 2, '#b98a4a')
  // (the fisherman: his cap, his blue coat, his yellow boots, one arm out, running)
  const fx = x + w * 0.16, fy = y + h * 0.74
  stroke(c, [fx - 4, fy, fx - 10, fy - 14], '#f2c94c', 4); stroke(c, [fx + 4, fy, fx + 8, fy - 14], '#f2c94c', 4)
  box(c, fx - 9, fy - 36, 18, 24, 5, '#2f6fb5')
  stroke(c, [fx + 7, fy - 32, fx + 20, fy - 40], '#2f6fb5', 4.4); dot(c, fx + 21, fy - 41, 2.8, '#f3cba8')
  dot(c, fx, fy - 44, 7, '#f3cba8'); box(c, fx - 8, fy - 53, 16, 6, 3, '#e2523a')
  stroke(c, [fx + 2, fy - 45, fx + 5, fy - 43], '#3a2410', 1.2)
  for (let i = 0; i < 3; i++) stroke(c, [fx - 18 - i * 4, fy - 30 + i * 8, fx - 28 - i * 4, fy - 30 + i * 8], 'rgba(255,255,255,0.8)', 1.4)
  // (the gull: wings up, the fish in its beak)
  const gx = x + w * 0.56, gy = y + h * 0.3
  fillPoly(c, [gx - 4, gy, gx - 36, gy - 22, gx - 26, gy - 4], '#d9dee4')
  fillPoly(c, [gx + 4, gy, gx + 34, gy - 26, gx + 26, gy - 2], '#e8ecf0')
  fillPoly(c, [gx - 32, gy - 20, gx - 36, gy - 22, gx - 30, gy - 15], '#3a3f46'); fillPoly(c, [gx + 30, gy - 23, gx + 34, gy - 26, gx + 29, gy - 18], '#3a3f46')
  c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(gx, gy + 2, 16, 8, -0.15, 0, Math.PI * 2); c.fill()
  dot(c, gx + 14, gy - 4, 6, '#ffffff'); dot(c, gx + 16, gy - 6, 1.3, '#222')
  fillPoly(c, [gx + 19, gy - 4, gx + 28, gy - 2, gx + 19, gy], '#f2b632')
  fishShape(c, gx + 33, gy + 3, 18, 8, '#8fa3b5', '#eef2f5')
  for (let i = 0; i < 2; i++) stroke(c, [gx - 26 - i * 6, gy + 10 + i * 6, gx - 40 - i * 6, gy + 12 + i * 6], 'rgba(255,255,255,0.9)', 1.4)
}
/** the auction at dawn: rows of fish boxes on the market floor */
function auctionThumb(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = vgrad(c, y, y + h, ['#5a6f86', '#2f3d4f']); c.fillRect(x, y, w, h)
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
    const bx = x + 6 + k * (w / 4) + r * 4, by = y + 18 + r * 13
    box(c, bx, by, w / 4 - 6, 10, 1.5, '#e9eef3'); fishShape(c, bx + (w / 4 - 6) / 2, by + 5, w / 4 - 12, 5, '#7f97a8', '#e9eef2')
  }
  for (let i = 0; i < 3; i++) { dot(c, x + 20 + i * 34, y + 10, 4, '#f3cba8'); box(c, x + 15 + i * 34, y + 2, 10, 4, 2, '#2f6fb5') }
}
/** a cat on the sea wall looking up at a gull */
function catThumb(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = vgrad(c, y, y + h, ['#9fd3f7', '#e0f1fb']); c.fillRect(x, y, w, h)
  c.fillStyle = '#b9b2a4'; c.fillRect(x, y + h * 0.7, w, h * 0.3)
  dot(c, x + w * 0.3, y + h * 0.55, h * 0.16, '#f0a54a'); dot(c, x + w * 0.3, y + h * 0.36, h * 0.12, '#f0a54a')
  fillPoly(c, [x + w * 0.24, y + h * 0.3, x + w * 0.25, y + h * 0.16, x + w * 0.29, y + h * 0.26], '#f0a54a'); fillPoly(c, [x + w * 0.36, y + h * 0.3, x + w * 0.35, y + h * 0.16, x + w * 0.31, y + h * 0.26], '#f0a54a')
  fillPoly(c, [x + w * 0.66, y + h * 0.28, x + w * 0.56, y + h * 0.16, x + w * 0.64, y + h * 0.3], '#d9dee4'); fillPoly(c, [x + w * 0.7, y + h * 0.28, x + w * 0.82, y + h * 0.14, x + w * 0.74, y + h * 0.3], '#e8ecf0')
  c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x + w * 0.69, y + h * 0.31, 7, 4, 0, 0, Math.PI * 2); c.fill()
}
/** the shop's front: its dark wood, its white curtain with its name, its two red lanterns */
function shopFront(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = vgrad(c, y, y + h, ['#3b2618', '#24160d']); c.fillRect(x, y, w, h)
  for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x + i * (w / 9), y, 1.2, h) }
  box(c, x + w * 0.3, y + 6, w * 0.4, h * 0.5, 2, '#f2eee4')
  for (let i = 1; i < 3; i++) { c.fillStyle = '#d8d1c2'; c.fillRect(x + w * 0.3 + (i * w * 0.4) / 3, y + h * 0.18, 1, h * 0.38) }
  c.font = '700 22px "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif TC", "PMingLiU", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1d1a18'
  c.fillText('火鉢', x + w / 2, y + h * 0.3)
  for (const lx of [x + w * 0.16, x + w * 0.84]) {
    dot(c, lx, y + h * 0.48, 26, 'rgba(255,110,60,0.18)')
    box(c, lx - 13, y + h * 0.3, 26, 36, 12, '#d8382a')
    c.fillStyle = 'rgba(90,15,8,0.45)'; for (let k = 1; k < 4; k++) c.fillRect(lx - 12, y + h * 0.3 + k * 9, 24, 1)
    box(c, lx - 8, y + h * 0.3 - 3, 16, 4, 1, '#1d1412'); box(c, lx - 8, y + h * 0.3 + 35, 16, 4, 1, '#1d1412')
  }
  c.fillStyle = '#4a3020'; c.fillRect(x, y + h * 0.84, w, h * 0.16)
  pill(c, x + w - 44, y + h - 20, 36, 14, 'rgba(0,0,0,0.6)'); text(c, '1/24', x + w - 26, y + h - 12.8, 7.5, '#ffffff', { align: 'center', weight: 600 })
}
/** binchotan in its box, a price going up over it */
function charcoalPicture(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = vgrad(c, y, y + h, ['#5b4636', '#3a2b20']); c.fillRect(x, y, w, h)
  box(c, x + 14, y + 30, w * 0.62, h * 0.66, 4, '#c9a678')
  box(c, x + 20, y + 36, w * 0.62 - 12, h * 0.66 - 12, 3, '#2b2622')
  const q = seq(19)
  for (let r = 0; r < 6; r++) for (let k = 0; k < 2; k++) {
    const sx = x + 24 + k * (w * 0.62 - 20) * 0.5, sy = y + 42 + r * 12 + (k ? 4 : 0), sw = (w * 0.62 - 28) * 0.5
    box(c, sx, sy, sw, 9, 4.5, '#3d3a38'); box(c, sx + 2, sy + 1.5, sw - 4, 2, 1, 'rgba(200,200,210,0.35)')
    dot(c, sx + sw - 3, sy + 4.5, 3.2, '#8a8580'); dot(c, sx + sw - 3, sy + 4.5, 1.4 + q(), '#5a5652')
  }
  // (the price going up: a red line climbing, its arrow)
  const px = x + w * 0.66, ys = [h * 0.78, h * 0.7, h * 0.72, h * 0.55, h * 0.5, h * 0.28]
  stroke(c, ys.flatMap((yy, i) => [px + i * 13, y + yy]), '#ff4a4a', 3)
  fillPoly(c, [px + 65 + 9, y + h * 0.2, px + 65 - 6, y + h * 0.24, px + 65 + 2, y + h * 0.36], '#ff4a4a')
  pill(c, px - 2, y + 8, 56, 20, '#ffffff'); text(c, '¥ ↑', px + 26, y + 18.5, 11, '#c8102e', { align: 'center', weight: 800 })
}
/** a soy sauce maker's old wooden barrels */
function barrels(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = '#3b2a1e'; c.fillRect(x, y, w, h)
  for (let i = 0; i < 2; i++) {
    const bx = x + 6 + i * 40, by = y + 12
    box(c, bx, by, 34, h - 16, 6, '#8a5a32')
    for (let k = 0; k < 3; k++) { c.fillStyle = '#3a2a1a'; c.fillRect(bx, by + 8 + k * 14, 34, 2.4) }
    c.fillStyle = 'rgba(255,230,190,0.18)'; c.fillRect(bx + 4, by + 2, 5, h - 20)
  }
}
