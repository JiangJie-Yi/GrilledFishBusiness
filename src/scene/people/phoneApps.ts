import type { Lang } from '@/data/i18n'
import {
  avatar, blossomPhoto, bookmark, box, bubble, type C, camera, catPhoto, chevronLeft, clipText, dot, dots, fillPoly, fishPhoto, fontOf, heart, hgrad, homeBar, house, inLang,
  lanternPhoto, menuLines, mic, person, phoneIcon, pill, pin, plane, playTri, plusBox, ring, rule, search, seq, shareArrow, smiley, star, statusBar, stroke, text,
  vgrad, videoIcon, within, wrapText,
} from './phoneDraw'

/*
 * (item 1541) The apps on everybody's phones, drawn in the screen's own pixels (APP_W x APP_H), in the page's language: what a real one shows, its words short enough to be read off
 * it up close, its pictures drawn (no emoji). Where it is: Tenma in Osaka (data/story), the arcade round the corner. Every app's, account's and shop's name is made up.
 * (item 1951, the owner's 「每個人在使用手機的時候要有點回饋感」: eight still pictures they were, their finger swiping up one that never moved. Each app is its parts now: its top and its
 * foot, that stay; the long middle of it, that goes round as it's swiped up; what comes over it. phoneScreen puts them together on the glass as the phone's used, each frame, from
 * this one picture, painted once.)
 */
export const APP_W = 242, APP_H = 504
const W = APP_W, H = APP_H
/** the time on every phone (one picture for them all, painted once: an evening's, when they're in) */
const TIME = '20:46'

const T = {
  zh: {
    posts: [['yuki_eats', '大阪・天滿', '1,284 個讚', '炭火烤的魚，皮好脆～'], ['tenma_walk', '扇町公園', '932 個讚', '今年的花開得早'], ['neko.daily', '在家', '3,017 個讚', '他說他沒有偷吃']] as const,
    chatWho: '小美', online: '上線中', read: '已讀',
    talk: [['你吃飯了嗎？', '還沒～好餓'], ['下次一起去吃烤魚', '好啊！我要烤飯糰'], ['今天好累喔', '辛苦了，早點休息'], ['週末有空嗎？', '有啊，去哪？'], ['你看這個，笑死', '哈哈哈哈哈'], ['到家跟我說一聲', '好，你也是']] as const,
    typing: '好啊好啊，週末一起去', cands: ['到', '去', '好', '來', '要', '回'],
    space: '空白', enter: '換行', level: '關卡 23', moves: '步數', goal: '目標', score: '分數',
    find: '搜尋這裡', street: '天神橋筋', station: '南森町', park: '扇町公園', river: '大川', shrine: '天滿宮',
    news: '每日新聞', tabs: ['焦點', '生活', '國際', '財經', '運動'], lead: '商店街老舖傳承三代　炭火的味道不變', leadMeta: '生活・2 小時前',
    h2: '研究：每天散步三十分鐘有助睡眠', meta2: '健康・4 小時前', h3: '週末去哪？博物館新展開幕', meta3: '生活・5 小時前', h4: '今年秋刀魚肥美　漁港清晨就排隊', meta4: '漁港・6 小時前',
    names: ['媽媽', '小美', '魚市場'], recent: '通話紀錄', calls: ['來電', '撥號中…', '通話中', '通話結束'], last: [['媽媽', '昨天 21:10'], ['小美', '星期三'], ['魚市場', '今天 05:40']] as const,
    note: ['小美', '你下班了沒？跟你說一件事'],
    clips: ['@neko.room　又在推我的杯子', '@dance.tenma　副歌換新動作', '@late.ramen　這碗加了三次麵', '@mochi_inu　滑板特訓第七天', '@harbor_dad　今天終於上鉤', '@sweet.lab　切開的瞬間'],
  },
  ja: {
    posts: [['yuki_eats', '大阪・天満', 'いいね！1,284件', '炭火の焼き魚、皮パリパリ〜'], ['tenma_walk', '扇町公園', 'いいね！932件', '今年は咲くのが早い'], ['neko.daily', 'おうち', 'いいね！3,017件', '食べてないって顔']] as const,
    chatWho: 'ゆき', online: 'オンライン', read: '既読',
    talk: [['ごはん食べた？', 'まだ〜おなかすいた'], ['今度、焼き魚いこ', 'いいね！焼きおにぎりも'], ['今日つかれた〜', 'おつかれ、早く寝なよ'], ['週末あいてる？', 'あいてる！どこ行く？'], ['これ見て、笑った', 'ははははは'], ['着いたら連絡してね', 'うん、そっちもね']] as const,
    typing: 'いいね、週末行こうよ', cands: ['く', 'くね', 'きます', '行く', 'いく'],
    space: '空白', enter: '改行', level: 'ステージ 23', moves: '残り', goal: '目標', score: 'スコア',
    find: 'ここで検索', street: '天神橋筋', station: '南森町', park: '扇町公園', river: '大川', shrine: '天満宮',
    news: '毎日ニュース', tabs: ['トップ', '生活', '国際', '経済', 'スポーツ'], lead: '商店街の老舗、三代続く炭火の味', leadMeta: '生活・2時間前',
    h2: '毎日30分の散歩で　ぐっすり眠れる', meta2: '健康・4時間前', h3: '週末どこ行く？博物館で新しい展示', meta3: '生活・5時間前', h4: '今年のサンマは脂のり良し　港に朝から列', meta4: '漁港・6時間前',
    names: ['お母さん', 'ゆき', '魚市場'], recent: '履歴', calls: ['着信中', '発信中…', '通話中', '通話終了'], last: [['お母さん', '昨日 21:10'], ['ゆき', '水曜日'], ['魚市場', '今日 05:40']] as const,
    note: ['ゆき', 'もう仕事終わった？聞いてほしい'],
    clips: ['@neko.room　またコップ落とす気', '@dance.tenma　サビの新しい振り', '@late.ramen　替え玉三回目', '@mochi_inu　スケボー特訓七日目', '@harbor_dad　今日やっと釣れた', '@sweet.lab　切った瞬間'],
  },
  en: {
    posts: [['yuki_eats', 'Tenma, Osaka', '1,284 likes', 'Over charcoal, the skin so crisp~'], ['tenma_walk', 'Ogimachi Park', '932 likes', 'They bloomed early this year'], ['neko.daily', 'Home', '3,017 likes', 'He says he did not eat it']] as const,
    chatWho: 'Mia', online: 'Online', read: 'Read',
    talk: [['Eaten yet?', "Not yet, I'm starving"], ['Grilled fish next time?', 'Yes! And rice balls'], ["I'm beat today", 'Get some sleep, ok?'], ['Free this weekend?', 'Yes! Where to?'], ['This made me laugh', 'Hahahaha'], ["Text me when you're home", 'Will do, you too']] as const,
    typing: "Yes, let's go Saturday", cands: ['way', 'with', 'walk', 'what'],
    space: 'space', enter: 'return', level: 'Level 23', moves: 'Moves', goal: 'Goal', score: 'Score',
    find: 'Search here', street: 'Tenjinbashi-suji', station: 'Minami-morimachi', park: 'Ogimachi Park', river: 'Okawa River', shrine: 'Tenmangu',
    news: 'Daily News', tabs: ['Top', 'Life', 'World', 'Business', 'Sports'], lead: "The arcade's oldest shop: three generations over charcoal", leadMeta: 'Life · 2 hours ago',
    h2: 'Study: a 30-minute daily walk helps you sleep', meta2: 'Health · 4 hours ago', h3: 'New museum show opens for the weekend', meta3: 'Life · 5 hours ago', h4: 'Fat saury this year: queues at the port by dawn', meta4: 'Harbour · 6 hours ago',
    names: ['Mum', 'Mia', 'Fish market'], recent: 'Recents', calls: ['Incoming call', 'Calling…', 'On the call', 'Call ended'], last: [['Mum', 'Yesterday 21:10'], ['Mia', 'Wednesday'], ['Fish market', 'Today 05:40']] as const,
    note: ['Mia', 'Off work yet? I have to tell you'],
    clips: ['@neko.room  He is after my cup again', '@dance.tenma  New chorus steps', '@late.ramen  Third helping of noodles', '@mochi_inu  Skateboard, day seven', '@harbor_dad  Got one at last', '@sweet.lab  The moment it is cut'],
  },
} satisfies Record<Lang, unknown>
type Words = (typeof T)['zh'] | (typeof T)['ja'] | (typeof T)['en']

// ---------------------------------------------------------------------------------------------------- the parts and where each is in the picture
/** the picture's size; how far its columns are apart */
export const ATLAS = 1024
const COLUMN = 256, GAP = 4, MARGIN = 7
/** a part: the column it's in and how far across it, its own size on the screen (px), how much smaller it's kept (1: as it is), and how it's drawn (its top left the origin) */
type Part = { col: number; x?: number; w: number; h: number; k?: number; draw: (c: C, t: Words, lang: Lang) => void }
/** the feed's posts, the chat's lines, the arcade's old calls: how high each is; the game's gems (and how many across and down); the short videos' actors (two pictures side by side) */
export const POST_H = 192, ROW_H = 40, LAST_H = 40, GEM = 32, GEMS = 7, ACTOR = 96

// ---- the feed: its bar, the posts one under another, the bar along the foot
function feedHead(c: C) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, 58)
  statusBar(c, W, false, TIME)
  c.font = 'italic 700 19px Georgia, "Times New Roman", serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#111111'
  c.fillText('Moments', 12, 40)
  heart(c, 194, 40, 7.4, '#111111', false, 1.6)
  plane(c, 222, 40, 15, '#111111', 1.5)
  dot(c, 230, 33, 3.6, '#ff3040')
  rule(c, 0, 57, W, '#ececec')
}
function feedBody(c: C, t: Words) {
  const pics = [fishPhoto, blossomPhoto, catPhoto]
  t.posts.forEach(([who, where, likes, said], i) => {
    const y = i * POST_H
    c.fillStyle = '#ffffff'; c.fillRect(0, y, W, POST_H)
    person(c, 22, y + 15, 11, i * 2)
    ring(c, 22, y + 15, 12.6, hgrad(c, 9, 35, ['#f9a23b', '#e7336d']), 1.4)
    text(c, who, 40, y + 10, 10, '#111111', { weight: 700 })
    text(c, where, 40, y + 21.5, 8.5, '#555555')
    dots(c, 224, y + 15, 14, '#222222')
    within(c, 0, y + 30, W, 116, 0, () => pics[i](c, 0, y + 30 - (i ? 0 : 24), W, i ? 116 : 164))
    heart(c, 18, y + 157, 6.6, i === 1 ? '#111111' : '#ff3040', i !== 1)
    bubble(c, 45, y + 157, 15, '#111111', 1.5)
    plane(c, 70, y + 157, 14, '#111111', 1.4)
    bookmark(c, 226, y + 157, 15, '#111111', 1.5)
    text(c, likes, 12, y + 172, 9.5, '#111111', { weight: 700 })
    c.font = fontOf(9.5, 700)
    const nameW = c.measureText(`${who} `).width
    text(c, who, 12, y + 184, 9.5, '#111111', { weight: 700 })
    clipText(c, said, 12 + nameW, y + 184, 9.5, '#111111', W - 20 - nameW)
  })
}
function feedFoot(c: C) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, 36)
  rule(c, 0, 0, W, '#e6e6e6')
  house(c, 24, 13, 15, '#111111')
  search(c, 72, 13, 15, '#111111', 1.7)
  plusBox(c, 121, 13, 16, '#111111', 1.6)
  c.strokeStyle = '#111111'; c.lineWidth = 1.6; c.beginPath(); c.roundRect(161, 6, 15, 14, 3.5); c.stroke(); playTri(c, 169, 13, 7, '#111111')
  person(c, 218, 13, 7.6, 1)
  homeBar(c, W, 36, false)
}

// ---- a chat with a friend: who it is; theirs and one's own by turns; what's being written; the keyboard
/** the chat's own ground, and its bars' (phoneScreen lays them where no part is) */
export const CHAT_BG = '#9fb9d4', CHAT_BAR = '#f7f8fa', FIELD = '#eceef2'
/** where the words being written are in their field (px across, and how far they go), and their field's middle down the bar */
export const TYPED_AT = { x: 62, w: 112, y: 15 } as const
function chatHead(c: C, t: Words) {
  c.fillStyle = CHAT_BAR; c.fillRect(0, 0, W, 60)
  statusBar(c, W, false, TIME)
  chevronLeft(c, 12, 41, 14, '#1f1f1f', 2)
  person(c, 38, 41, 13, 0)
  dot(c, 47.5, 50.5, 3.6, CHAT_BAR); dot(c, 47.5, 50.5, 2.6, '#22c55e')
  text(c, t.chatWho, 58, 36, 11.5, '#111111', { weight: 700 })
  text(c, t.online, 58, 49, 8.5, '#22a356')
  phoneIcon(c, 186, 41, 15, '#1f1f1f')
  videoIcon(c, 214, 41, 17, '#1f1f1f', 1.6)
  rule(c, 0, 59, W, '#d9dde3')
}
function chatBody(c: C, t: Words) {
  c.fillStyle = CHAT_BG; c.fillRect(0, 0, W, t.talk.length * 2 * ROW_H)
  t.talk.forEach(([mine, theirs], i) => {
    const at = `20:${31 + i * 2}`, y = i * 2 * ROW_H + 7, z = y + ROW_H
    c.font = fontOf(11.5)
    const m = Math.min(168, c.measureText(mine).width + 22), x = W - 8 - m, o = Math.min(168, c.measureText(theirs).width + 22)
    box(c, x, y, m, 27, 13, '#8de07a')
    fillPoly(c, [x + m, y + 7, x + m + 5, y + 2, x + m - 5, y + 3], '#8de07a')
    text(c, mine, x + 11, y + 14, 11.5, '#111111', { max: 148 })
    text(c, t.read, x - 4, y + 12, 7.5, '#4d6076', { align: 'right' })
    text(c, at, x - 4, y + 21, 7.5, '#4d6076', { align: 'right' })
    person(c, 18, z + 11, 10.5, 0)
    box(c, 34, z, o, 27, 13, '#ffffff')
    fillPoly(c, [34, z + 7, 29, z + 2, 39, z + 3], '#ffffff')
    text(c, theirs, 45, z + 14, 11.5, '#111111', { max: 148 })
    text(c, at, 38 + o, z + 21, 7.5, '#4d6076')
  })
}
function chatInput(c: C, t: Words) {
  c.fillStyle = CHAT_BAR; c.fillRect(0, 0, W, 30)
  plusBox(c, 14, 15, 15, '#5b6b7c', 1.6)
  camera(c, 37, 15, 15, '#5b6b7c', 1.5)
  pill(c, 52, 4, 152, 22, FIELD)
  // (as wide as TYPED_AT has it, whatever they say: they come out of nothing across it)
  c.font = fontOf(10.5)
  const w = c.measureText(t.typing).width
  c.save(); c.translate(TYPED_AT.x, 0); c.scale(Math.min(1.12, TYPED_AT.w / w), 1); text(c, t.typing, 0, TYPED_AT.y + 0.5, 10.5, '#111111'); c.restore()
  smiley(c, 192, 15, 14, '#7b8794', 1.3)
  dot(c, 224, 15, 11, '#06c755'); stroke(c, [224, 20, 224, 10], '#ffffff', 1.8); stroke(c, [219.5, 14.5, 224, 10, 228.5, 14.5], '#ffffff', 1.8)
}
/** the keyboard: its suggestions, then the keys in the language's own layout (drawn as it was on the screen's lower part: 300 down it) */
export const KEYS_H = 204
function chatKeys(c: C, t: Words, lang: Lang) {
  c.translate(0, -300)
  // (the keyboard: its suggestions, then the keys in the language's own layout)
  c.fillStyle = '#d2d5db'; c.fillRect(0, 300, W, H - 300)
  t.cands.forEach((s, i, a) => {
    const cw = W / a.length
    text(c, s, cw * (i + 0.5), 314, 11, i === 0 ? '#111111' : '#2c2c2e', { align: 'center', weight: i === 0 ? 600 : 400 })
    if (i) { c.fillStyle = '#b3b7bf'; c.fillRect(cw * i, 307, 0.8, 14) }
  })
  const key = (x: number, y: number, w: number, h: number, label: string, dark = false, px = 11.5) => {
    box(c, x, y + 1, w, h, 5, '#8d939c')
    box(c, x, y, w, h, 5, dark ? '#abb0ba' : '#fdfdfe')
    if (label) text(c, label, x + w / 2, y + h / 2 + 0.5, px, '#111111', { align: 'center', max: w - 4 })
  }
  const backspace = (x: number, y: number, w: number, h: number) => {
    key(x, y, w, h, '', true)
    const cx = x + w / 2, cy = y + h / 2
    stroke(c, [cx - 7, cy, cx - 3, cy - 5, cx + 7, cy - 5, cx + 7, cy + 5, cx - 3, cy + 5], '#111111', 1.3, true)
    stroke(c, [cx - 0.5, cy - 2.5, cx + 4.5, cy + 2.5], '#111111', 1.2); stroke(c, [cx + 4.5, cy - 2.5, cx - 0.5, cy + 2.5], '#111111', 1.2)
  }
  if (lang === 'zh') {
    // (zhuyin, as Taiwan types: four rows of its symbols, the tones among them)
    const rows = ['ㄅㄉˇˋㄓˊ˙ㄚㄞㄢㄦ', 'ㄆㄊㄍㄐㄔㄗㄧㄛㄟㄣ', 'ㄇㄋㄎㄑㄕㄘㄨㄜㄠㄤ', 'ㄈㄌㄏㄒㄖㄙㄩㄝㄡㄥ']
    rows.forEach((r, ri) => {
      const ks = [...r], n = 11, kw = (W - 4 - (n - 1) * 2) / n, y = 328 + ri * 33
      const x0 = ri === 0 ? 2 : 2 + (kw + 2) * 0.5 * (ri === 3 ? 0 : 1)
      ks.forEach((k, i) => key(x0 + i * (kw + 2), y, kw, 29, k, false, 12))
      if (ri === 3) backspace(2 + 10 * (kw + 2), y, kw, 29)
    })
    key(2, 461, 30, 29, '123', true, 10); key(34, 461, 26, 29, '', true); key(62, 461, 26, 29, '', true)
    ring(c, 47, 475.5, 6, '#111111', 1.1); stroke(c, [41, 475.5, 53, 475.5], '#111111', 1); c.beginPath(); c.ellipse(47, 475.5, 2.6, 6, 0, 0, Math.PI * 2); c.stroke()
    smiley(c, 75, 475.5, 13, '#111111', 1.2)
    key(90, 461, 96, 29, t.space, false, 10.5); key(188, 461, 52, 29, t.enter, true, 10.5)
  } else if (lang === 'ja') {
    // (the kana pad, as Japan flicks: three across of its rows of kana, the keys round them)
    const kana = ['あ', 'か', 'さ', 'た', 'な', 'は', 'ま', 'や', 'ら', '^^', 'わ', '、。?!']
    const kw = 44, kh = 36, gx = 3, x0 = 2
    const side = ['→', '↶', 'ABC', '']
    side.forEach((s, i) => key(x0, 328 + i * (kh + 3), kw, kh, s, true, 11))
    smiley(c, x0 + kw / 2, 328 + 3 * (kh + 3) + kh / 2, 14, '#111111', 1.2)
    kana.forEach((k, i) => key(x0 + (kw + gx) * (1 + (i % 3)), 328 + Math.floor(i / 3) * (kh + 3), kw, kh, k, false, k.length > 2 ? 10 : 15))
    backspace(x0 + (kw + gx) * 4, 328, W - 4 - (kw + gx) * 4, kh)
    key(x0 + (kw + gx) * 4, 328 + (kh + 3), W - 4 - (kw + gx) * 4, kh, t.space, true, 10.5)
    key(x0 + (kw + gx) * 4, 328 + 2 * (kh + 3), W - 4 - (kw + gx) * 4, kh * 2 + 3, t.enter, true, 10.5)
  } else {
    const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']
    const kw = (W - 4 - 9 * 3) / 10
    rows.forEach((r, ri) => {
      const y = 328 + ri * 38, x0 = 2 + ri * (kw + 3) * 0.5 + (ri === 2 ? (kw + 3) : 0)
      ;[...r].forEach((k, i) => key(x0 + i * (kw + 3), y, kw, 33, k, false, 13))
    })
    const sx = 2 + kw * 0.7
    key(2, 404, kw * 1.4, 33, '', true); fillPoly(c, [sx, 413, sx - 6, 420, sx - 3, 420, sx - 3, 426, sx + 3, 426, sx + 3, 420, sx + 6, 420], '#111111')
    backspace(W - 2 - kw * 1.4, 404, kw * 1.4, 33)
    key(2, 447, 44, 33, '123', true, 11); key(49, 447, 32, 33, '', true); smiley(c, 65, 463.5, 14, '#111111', 1.2)
    key(84, 447, 100, 33, t.space, false, 11); key(187, 447, W - 189, 33, t.enter, true, 11)
  }
  homeBar(c, W, H, false)
}

// ---- the news: its bar and sections; the lead story with its picture, and more under it
function newsHead(c: C, t: Words) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, 88)
  c.fillStyle = '#c8102e'; c.fillRect(0, 0, W, 60)
  statusBar(c, W, true, TIME)
  text(c, t.news, 14, 42, 15, '#ffffff', { weight: 800, max: 150 })
  search(c, 196, 42, 15, '#ffffff', 1.8)
  menuLines(c, 224, 42, 15, '#ffffff', 1.8)
  let tx = 12
  t.tabs.forEach((s, i) => {
    c.font = fontOf(10, i ? 400 : 700)
    const w = c.measureText(s).width
    text(c, s, tx, 75, 10, i ? '#5f5f5f' : '#c8102e', { weight: i ? 400 : 700 })
    if (!i) box(c, tx, 84, w, 2.4, 1, '#c8102e')
    tx += w + 18
  })
  rule(c, 0, 87, W, '#e4e4e4')
}
export const NEWS_H = 424
function newsBody(c: C, t: Words) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, NEWS_H)
  c.save(); c.translate(0, -88)
  within(c, 0, 88, W, 134, 0, () => {
    c.fillStyle = vgrad(c, 88, 222, ['#3a2a22', '#24160f']); c.fillRect(0, 88, W, 134)
    lanternPhoto(c, 0, 88, 110, 134)
    c.fillStyle = '#4a3226'; c.fillRect(110, 88, W - 110, 134)
    for (let i = 0; i < 3; i++) { c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 6; c.beginPath(); c.moveTo(140 + i * 34, 150); c.bezierCurveTo(130 + i * 34, 128, 156 + i * 34, 118, 146 + i * 34, 96); c.stroke() }
    box(c, 120, 150, 112, 58, 4, '#1e130d')
    const q = seq(3)
    for (let i = 0; i < 30; i++) { const x = 124 + q() * 96, y = 156 + q() * 46; box(c, x, y, 9 + q() * 8, 5, 2, q() > 0.45 ? '#ff7a2a' : '#5a2a14') }
    dot(c, 176, 178, 40, 'rgba(255,120,40,0.18)')
    for (let i = 0; i < 3; i++) {
      const y = 160 + i * 16
      stroke(c, [116, y, 236, y], '#e8cf9e', 1.6)
      for (let k = 0; k < 4; k++) box(c, 146 + k * 17, y - 5, 13, 10, 3.5, k % 2 ? '#b8692c' : '#9a5222')
    }
  })
  pill(c, 10, 96, 34, 15, '#c8102e'); text(c, t.tabs[1], 27, 103.8, 8, '#ffffff', { align: 'center', weight: 700, max: 30 })
  wrapText(c, t.lead, 12, 238, 13, '#111111', W - 24, 18, 2, 700)
  text(c, t.leadMeta, 12, 276, 8.5, '#8a8a8a')
  c.restore()
  rule(c, 12, 199, W - 24, '#e9e9e9')
  const more: [string, string, (x: number, y: number) => void][] = [
    [t.h2, t.meta2, (x, y) => { c.fillStyle = vgrad(c, y, y + 60, ['#bfe3f5', '#e9f5ec']); c.fillRect(x, y, 80, 60); c.fillStyle = '#7cbf6a'; c.fillRect(x, y + 36, 80, 24); stroke(c, [x + 40, y + 60, x + 46, y + 44, x + 40, y + 36], '#e8dcc0', 5); for (const [a, b] of [[14, 30], [66, 28], [24, 22]]) { dot(c, x + a, y + b, 9, '#3f8a4a'); box(c, x + a - 1.5, y + b + 5, 3, 10, 1, '#6b4a2a') } person(c, x + 52, y + 44, 6, 1)}],
    [t.h3, t.meta3, (x, y) => { c.fillStyle = vgrad(c, y, y + 60, ['#9fd0f5', '#e6f2fb']); c.fillRect(x, y, 80, 60); box(c, x + 10, y + 24, 60, 30, 1, '#efe6d6'); fillPoly(c, [x + 6, y + 26, x + 40, y + 10, x + 74, y + 26], '#8a8f99'); for (let i = 0; i < 5; i++) box(c, x + 15 + i * 11, y + 30, 5, 22, 1, '#d6cab4'); c.fillStyle = '#b9b2a4'; c.fillRect(x, y + 54, 80, 6) }],
    [t.h4, t.meta4, (x, y) => { c.save(); c.translate(x, y); c.scale(80 / 242, 60 / 150); fishPhoto(c, 0, 0, 242, 150); c.restore() }],
  ]
  more.forEach(([h, meta, pic], i) => {
    const y = 208 + i * 72
    wrapText(c, h, 12, y + 8, 10.5, '#111111', 132, 14, 3, 600)
    text(c, meta, 12, y + 53, 8.5, '#8a8a8a')
    within(c, 152, y, 80, 60, 6, () => pic(152, y))
    rule(c, 12, y + 66, W - 24, '#e9e9e9')
  })
}

// ---- a puzzle game: its level, its moves, its score; the board of gems (its columns fall as they're matched: phoneScreen); its goal
/** its ground from its top to its foot, and its board's */
export const GAME_BG = ['#3c2478', '#190e38'] as const, BOARD_BG = '#160a30'
function gameHead(c: C, t: Words) {
  c.fillStyle = GAME_BG[0]; c.fillRect(0, 0, W, 98)
  const q = seq(9)
  for (let i = 0; i < 14; i++) dot(c, q() * W, q() * 98, 0.6 + q() * 1.1, `rgba(255,255,255,${0.15 + q() * 0.35})`)
  statusBar(c, W, true, TIME)
  box(c, 10, 30, 28, 28, 8, 'rgba(255,255,255,0.16)'); box(c, 19, 37, 3.4, 14, 1.4, '#ffffff'); box(c, 26, 37, 3.4, 14, 1.4, '#ffffff')
  pill(c, 46, 30, 104, 28, 'rgba(0,0,0,0.35)')
  text(c, t.level, 98, 44.5, 12, '#ffffff', { align: 'center', weight: 700, max: 96 })
  dot(c, 206, 46, 22, '#ff5f8a'); dot(c, 206, 46, 18.5, '#ff7aa0')
  text(c, '12', 206, 43, 16, '#ffffff', { align: 'center', weight: 800 })
  text(c, t.moves, 206, 58, 7.5, '#ffe3ec', { align: 'center', weight: 600, max: 30 })
  // (the score's bar and its three stars)
  text(c, t.score, 12, 78, 8.5, '#d9ccff', { weight: 600 })
  text(c, '18,450', 12, 91, 12, '#ffffff', { weight: 800 })
  pill(c, 70, 82, 108, 9, 'rgba(255,255,255,0.15)'); pill(c, 70, 82, 76, 9, hgrad(c, 70, 146, ['#7cf27c', '#c8ff5c']))
  star(c, 112, 86.5, 7, '#ffd23f', 1); star(c, 146, 86.5, 7, '#ffd23f', 1); star(c, 176, 86.5, 7, '#ffd23f', 0, 'rgba(255,255,255,0.3)')
}
function gameBoard(c: C) {
  const S = GEM * GEMS
  c.fillStyle = BOARD_BG; c.fillRect(0, 0, S, S)
  const cols = ['#ff4d5e', '#ffd23f', '#3ddc84', '#3fa9ff', '#b06cff', '#ff9a3c'], hi = ['#ffc1c7', '#fff3b0', '#c1f7da', '#c2e4ff', '#e6cfff', '#ffd6ad']
  const g = seq(23)
  const kinds: number[] = []
  for (let i = 0; i < GEMS * GEMS; i++) kinds.push(Math.floor(g() * 6))
  for (let rI = 0; rI < GEMS; rI++) for (let cI = 0; cI < GEMS; cI++) {
    const k = kinds[rI * 7 + cI], x = cI * GEM + GEM / 2, y = rI * GEM + GEM / 2
    if ((rI + cI) % 2) box(c, x - 16, y - 16, 32, 32, 4, 'rgba(255,255,255,0.04)')
    c.fillStyle = cols[k]; c.beginPath()
    if (k === 0) c.arc(x, y, 11.5, 0, Math.PI * 2)
    else if (k === 1) { c.moveTo(x, y - 13); c.lineTo(x + 12, y); c.lineTo(x, y + 13); c.lineTo(x - 12, y) }
    else if (k === 2) c.roundRect(x - 10.5, y - 10.5, 21, 21, 5)
    else if (k === 3) for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; c.lineTo(x + 12 * Math.cos(a), y + 12 * Math.sin(a)) }
    else if (k === 4) { c.moveTo(x, y - 12.5); c.lineTo(x + 12.5, y + 10); c.lineTo(x - 12.5, y + 10) }
    else for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 6 : 12.5; c.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)) }
    c.fill()
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(x + 2, y + 5, 7, 3, 0, 0, Math.PI * 2); c.fill()
    c.fillStyle = hi[k]; c.globalAlpha = 0.9; c.beginPath(); c.ellipse(x - 3.5, y - 4.5, 4, 2.4, -0.6, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1
  }
}
function gameFoot(c: C, t: Words) {
  c.fillStyle = BOARD_BG; c.fillRect(0, 0, W, 44)
  c.save(); c.translate(0, -372)
  const cols = ['#ff4d5e', '', '', '#3fa9ff']
  text(c, t.goal, 22, 394, 10, '#d9ccff', { weight: 700, max: 40 })
  dot(c, 86, 394, 10, cols[0]); text(c, '8', 102, 394, 12, '#ffffff', { weight: 800 })
  c.fillStyle = cols[3]; c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; c.lineTo(146 + 10 * Math.cos(a), 394 + 10 * Math.sin(a)) } c.fill()
  text(c, '15', 162, 394, 12, '#ffffff', { weight: 800 })
  stroke(c, [204, 394, 209, 399, 218, 388], '#7cf27c', 2.4)
  c.restore()
}

// ---- a map of where they are: its search box; the streets, the station, the park, the river, going round as they're gone up and down
function mapHead(c: C, t: Words) {
  c.fillStyle = '#ebe6dc'; c.fillRect(0, 0, W, 60)
  statusBar(c, W, false, TIME)
  box(c, 8, 28, W - 16, 30, 15, '#cfcabf'); box(c, 8, 26, W - 16, 30, 15, '#ffffff')
  pin(c, 26, 48, 15, '#ea4335')
  text(c, t.find, 40, 41, 10.5, '#5f6368')
  mic(c, 196, 41, 14, '#1a73e8', 1.5)
  person(c, 220, 41, 10, 3)
}
/** the map's long middle, and where they are on it (px): the dot that beats */
export const MAP_H = 448, MAP_YOU = { x: 60, y: 300 } as const
function mapBody(c: C, t: Words) {
  c.fillStyle = '#e4ddd0'; c.fillRect(0, 0, W, MAP_H)
  const rows = [6, 92, 178, 306, 392]
  rows.forEach((y, r) => {
    const h = (r + 1 < rows.length ? rows[r + 1] : MAP_H + 6) - y - 12
    if (r === 2) return
    for (const [x, w] of [[-4, 92], [106, 60], [178, 70]] as const) {
      box(c, x, y + 6, w, h, 3, '#f6f3ed')
      for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) box(c, x + 5 + k * (w - 6) / 2, y + 11 + j * (h - 6) / 2, (w - 6) / 2 - 5, (h - 6) / 2 - 5, 2, '#e9e2d4')
    }
  })
  box(c, 106, 14, 60, 66, 5, '#c5e3b0')
  for (const [x, y] of [[118, 26], [146, 34], [128, 56], [152, 66], [138, 44]]) dot(c, x, y, 5, '#a5d08b')
  text(c, t.park, 136, 73, 7.5, '#3f7a3a', { align: 'center', weight: 600, max: 56 })
  // (the river, from side to side)
  c.fillStyle = '#a9d3f3'; c.beginPath(); c.moveTo(0, 204); c.bezierCurveTo(70, 188, 150, 232, W, 208); c.lineTo(W, 268); c.bezierCurveTo(150, 292, 70, 250, 0, 264); c.fill()
  text(c, t.river, 30, 232, 9.5, '#4b86b8', { weight: 600 })
  const road = (pts: number[], w: number, col: string, edge: string) => { stroke(c, pts, edge, w + 2); stroke(c, pts, col, w) }
  for (const y of rows) if (y !== 178) road([-4, y, W + 4, y], 8, '#ffffff', '#d8d1c4')
  road([-4, 182, W + 4, 182], 8, '#ffffff', '#d8d1c4')
  road([172, -4, 172, MAP_H + 4], 7, '#ffffff', '#d8d1c4')
  road([97, -4, 97, MAP_H + 4], 12, '#ffe9a6', '#e3c36b')
  c.save(); c.translate(97.5, 138); c.rotate(-Math.PI / 2); text(c, t.street, 0, 0.5, 8, '#7a5a10', { align: 'center', weight: 700, max: 80 }); c.restore()
  dot(c, 24, 178, 8.5, '#ffffff'); dot(c, 24, 178, 7, '#2e6fd0'); text(c, 'M', 24, 178.5, 9, '#ffffff', { align: 'center', weight: 800 })
  text(c, t.station, 16, 164, 9, '#2e6fd0', { weight: 700, max: 74 })
  const way = [MAP_YOU.x, MAP_YOU.y, 97, 306, 97, 92, 172, 92, 172, 46]
  stroke(c, way, '#1a56c2', 7); stroke(c, way, '#4a8af4', 5)
  dot(c, MAP_YOU.x, MAP_YOU.y, 8, '#ffffff'); dot(c, MAP_YOU.x, MAP_YOU.y, 6, '#4285f4')
  pin(c, 172, 46, 28, '#ea4335')
  box(c, 186, 20, 52, 17, 8, '#ffffff'); text(c, t.shrine, 212, 28.8, 8.5, '#202124', { align: 'center', weight: 700, max: 46 })
}

// ---- a call: who it is, what it's at, its buttons; the calls before it
/** a call's ground */
export const CALL_BG = '#17343b'
/** its buttons' row: how high, and where its middle is down the screen (px) */
export const CALL_BTN = { h: 60, y: 408 } as const
export const NAME_H = 26, CALLS_H = 22
function callFace(c: C) {
  c.fillStyle = CALL_BG; c.fillRect(0, 0, 88, 88)
  dot(c, 44, 44, 42, '#ffffff')
  avatar(c, 44, 44, 40, '#ffd9c2', '#e06a4e', '#3a2418', true)
}
function callNames(c: C, t: Words) {
  c.fillStyle = CALL_BG; c.fillRect(0, 0, W, NAME_H * 3)
  t.names.forEach((s, i) => text(c, s, W / 2, NAME_H * (i + 0.5), 19, '#ffffff', { align: 'center', weight: 700, max: 200 }))
}
function callWords(c: C, t: Words) {
  c.fillStyle = CALL_BG; c.fillRect(0, 0, W, CALLS_H * 4)
  t.calls.forEach((s, i) => text(c, s, W / 2, CALLS_H * (i + 0.5), 12, '#a9d6cf', { align: 'center', weight: 500, max: 200 }))
}
/** the calls before it: its bar's ground, its name on it */
export const LIST_BG = '#145a50', LIST_NAME = { w: 150, h: 26 } as const
function listName(c: C, t: Words) {
  c.fillStyle = LIST_BG; c.fillRect(0, 0, LIST_NAME.w, LIST_NAME.h)
  text(c, t.recent, 0, LIST_NAME.h / 2, 15, '#ffffff', { weight: 700, max: LIST_NAME.w })
}
const receiver = (c: C, x: number, y: number, down: boolean) => { c.save(); c.translate(x, y); if (down) c.rotate((Math.PI * 3) / 4); phoneIcon(c, 0, 0, 24, '#ffffff'); c.restore() }
function callRung(c: C) {
  c.fillStyle = CALL_BG; c.fillRect(0, 0, W, 60)
  dot(c, 54, 30, 27, '#ef4444'); receiver(c, 54, 30, true)
  dot(c, 188, 30, 27, '#22c55e'); receiver(c, 188, 30, false)
}
function callTalk(c: C) {
  c.fillStyle = CALL_BG; c.fillRect(0, 0, W, 60)
  for (const x of [44, 198]) dot(c, x, 30, 21, '#2c515a')
  mic(c, 44, 30, 20, '#ffffff', 1.8)
  for (let i = 0; i < 3; i++) { c.strokeStyle = '#ffffff'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.arc(194, 30, 4 + i * 4, -0.8, 0.8); c.stroke() }
  box(c, 186, 26, 5, 8, 1, '#ffffff')
  dot(c, W / 2, 30, 27, '#ef4444'); receiver(c, W / 2, 30, true)
}
function lastCalls(c: C, t: Words) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, LAST_H * 3)
  t.last.forEach(([who, when], i) => {
    const y = i * LAST_H
    if (i < 2) person(c, 24, y + 20, 14, i * 3); else { dot(c, 24, y + 20, 14, '#cfe8ee'); c.save(); c.translate(24, y + 20); c.scale(0.09, 0.09); fishPhoto(c, -121, -80, 242, 160); c.restore() }
    text(c, who, 46, y + 14, 12, '#111111', { weight: 700, max: 130 })
    text(c, when, 46, y + 28, 8.5, '#8a8a8a', { max: 130 })
    phoneIcon(c, 214, y + 20, 15, '#22a356')
    rule(c, 46, y + 39, W - 46, '#ececec')
  })
}
/** a message come in, down over whatever's on */
export const NOTE = { w: 226, h: 50 } as const
function note(c: C, t: Words) {
  c.fillStyle = '#fbfbfd'; c.fillRect(0, 0, NOTE.w, NOTE.h)
  box(c, 9, 9, 32, 32, 8, '#06c755'); bubble(c, 25, 25, 20, '#ffffff', 2)
  text(c, t.note[0], 50, 16, 11, '#111111', { weight: 700, max: 130 })
  text(c, TIME, 216, 16, 8, '#8a8a8a', { align: 'right' })
  clipText(c, t.note[1], 50, 33, 10.5, '#333333', 168)
}

// ---- the short videos: what's in each, in two pictures it goes to and fro between; each on its own plain ground, that phoneScreen spreads to the screen's edges
type Actor = (c: C, f: 0 | 1) => void
const LINE = '#2b1d17'
const face = (c: C, x: number, y: number, s: number, shut: boolean) => {
  for (const d of [-1, 1]) if (shut) { c.strokeStyle = LINE; c.lineWidth = s * 0.5; c.lineCap = 'round'; c.beginPath(); c.arc(x + d * s * 2.2, y, s, Math.PI * 1.1, Math.PI * 1.9); c.stroke() } else { dot(c, x + d * s * 2.2, y, s, LINE); dot(c, x + d * s * 2.2 + s * 0.3, y - s * 0.35, s * 0.35, '#ffffff') }
}
/** an orange cat at a cup on the table's edge, its paw at it, then further */
const catActor: Actor = (c, f) => {
  c.fillStyle = '#8a5a3c'; c.fillRect(0, 74, 96, 22); c.fillStyle = '#a86f4b'; c.fillRect(0, 74, 96, 4)
  c.fillStyle = '#f2a24a'; c.beginPath(); c.ellipse(34, 62, 24, 19, 0, 0, Math.PI * 2); c.fill()
  dot(c, 34, 36, 20, '#f2a24a')
  fillPoly(c, [16, 28, 18, 8, 32, 19], '#f2a24a'); fillPoly(c, [52, 28, 50, 8, 36, 19], '#f2a24a')
  fillPoly(c, [20, 22, 21, 13, 27, 18], '#f8cfc0'); fillPoly(c, [48, 22, 47, 13, 41, 18], '#f8cfc0')
  for (const y of [22, 27]) stroke(c, [30, y, 38, y], '#c9762a', 2)
  c.fillStyle = '#fff3e2'; c.beginPath(); c.ellipse(36, 44, 9, 6.5, 0, 0, Math.PI * 2); c.fill()
  face(c, 36, 35, 2.5, f === 1); fillPoly(c, [33.5, 41, 38.5, 41, 36, 44], '#d65a5a')
  stroke(c, [46, 60, 62 + f * 8, 60 - f * 2], '#f2a24a', 11); dot(c, 63 + f * 8, 60 - f * 2, 6, '#fff3e2')
  c.save(); c.translate(76 + f * 6, 74); c.rotate(f * 0.34); box(c, -8, -20, 16, 20, 3, '#5aa9c9'); box(c, -8, -20, 16, 4, 2, '#d8f0f8'); c.restore()
}
/** a girl dancing, her arms one way and the other */
const danceActor: Actor = (c, f) => {
  const s = f ? 1 : -1
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(48, 90, 26, 4, 0, 0, Math.PI * 2); c.fill()
  stroke(c, [44, 66, 38 - s * 3, 88], '#f3cba8', 8); stroke(c, [53, 66, 58 - s * 3, 88], '#f3cba8', 8)
  c.save(); c.translate(48, 50); c.rotate(s * 0.12)
  stroke(c, [-9, -10, -22 - s * 4, -20 + s * 12], '#f3cba8', 7); stroke(c, [9, -10, 22 - s * 4, -20 - s * 12], '#f3cba8', 7)
  box(c, -12, -15, 24, 21, 6, '#ff5f9e'); fillPoly(c, [-13, 4, 13, 4, 19, 20, -19, 20], '#6d4bd8')
  c.restore()
  const x = 48 + s * 4
  box(c, x - 16, 12, 32, 34, 14, '#3a2418')
  dot(c, x, 26, 13, '#f8d5b5'); c.fillStyle = '#3a2418'; c.beginPath(); c.ellipse(x, 17, 14, 8, 0, 0, Math.PI * 2); c.fill()
  face(c, x, 27, 1.8, f === 1); c.strokeStyle = '#c0483c'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, 31, 3.4, 0.2, Math.PI - 0.2); c.stroke()
}
/** noodles lifted out of their bowl, and let down */
const noodleActor: Actor = (c, f) => {
  const up = f ? 12 : 0
  for (let i = 0; i < 3; i++) { c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(20 + i * 24, 44); c.bezierCurveTo(12 + i * 24, 32, 30 + i * 24, 26, 20 + i * 24 + f * 4, 12); c.stroke() }
  for (let i = 0; i < 7; i++) stroke(c, [38 + i * 3.6, 58, 38 + i * 3.6 + (i % 2 ? 1.5 : -1.5), 44 - up, 39 + i * 3.4, 32 - up], '#f7d98a', 2.8)
  stroke(c, [88, 16 - up, 34, 34 - up], '#7a3b22', 3.4); stroke(c, [92, 26 - up, 34, 38 - up], '#7a3b22', 3.4)
  c.fillStyle = '#c0482c'; c.beginPath(); c.ellipse(48, 59, 38, 9, 0, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#e8a34a'; c.beginPath(); c.ellipse(48, 59, 33, 6.4, 0, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#d9402c'; c.beginPath(); c.moveTo(10, 60); c.bezierCurveTo(14, 84, 30, 92, 48, 92); c.bezierCurveTo(66, 92, 82, 84, 86, 60); c.closePath(); c.fill()
  stroke(c, [14, 70, 22, 72, 30, 70, 38, 72, 46, 70, 54, 72, 62, 70, 70, 72, 80, 70], '#ffd9a0', 2.4)
  dot(c, 26, 59, 7, '#fff7ea'); dot(c, 26, 59, 3.6, '#f5a623'); box(c, 60, 53, 13, 9, 3, '#8f4a2c')
}
/** a dog on a skateboard, its ears back */
const dogActor: Actor = (c, f) => {
  c.save(); c.translate(48, 80); c.rotate(f ? -0.1 : 0.04); c.translate(-48, -80)
  box(c, 10, 78, 76, 6, 3, '#e8542f'); for (const x of [24, 72]) { dot(c, x, 87, 5, '#2b2b33'); dot(c, x, 87, 2, '#c9c9d2') }
  for (const x of [30, 40, 58, 68]) stroke(c, [x, 62, x + (f ? 2 : -1), 77], '#d9a25c', 7)
  box(c, 22, 44, 54, 24, 12, '#d9a25c'); c.fillStyle = '#fff3e0'; c.beginPath(); c.ellipse(50, 64, 20, 6, 0, 0, Math.PI * 2); c.fill()
  stroke(c, [24, 50, 12, 38 - f * 7], '#d9a25c', 7)
  dot(c, 72, 34, 16, '#d9a25c'); c.fillStyle = '#fff3e0'; c.beginPath(); c.ellipse(79, 40, 9, 7, 0, 0, Math.PI * 2); c.fill()
  c.save(); c.translate(61, 26); c.rotate(f ? -1.2 : -0.6); box(c, -6, -3, 16, 9, 4.5, '#a8713a'); c.restore()
  dot(c, 85, 36, 3, LINE); face(c, 74, 31, 1.9, false)
  if (f) { c.fillStyle = '#e2607a'; c.beginPath(); c.ellipse(80, 48, 3.4, 5, 0.3, 0, Math.PI * 2); c.fill() } else stroke(c, [77, 45, 84, 45], LINE, 1.4)
  c.restore()
}
/** a fish out of the water on a line, one way and the other */
const fishingActor: Actor = (c, f) => {
  stroke(c, [92, 2, 60, 12 + f * 4], '#6b4a2a', 3); stroke(c, [60, 12 + f * 4, 48 + f * 3, 32], '#ffffff', 1.2)
  c.save(); c.translate(48 + f * 2, 52); c.rotate(f ? -0.95 : -0.5)
  c.fillStyle = '#5f8fb8'; c.beginPath(); c.ellipse(0, 0, 25, 11, 0, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#e8f1f6'; c.beginPath(); c.ellipse(2, 4, 21, 6, 0, 0, Math.PI * 2); c.fill()
  fillPoly(c, [-21, 0, -37, -11 + f * 5, -33, 0, -37, 11 + f * 5], '#4b7aa3'); fillPoly(c, [-4, -9, 8, -9, -2, -18], '#4b7aa3')
  dot(c, 16, -2, 3.2, '#ffffff'); dot(c, 16.6, -2, 1.7, LINE)
  c.restore()
  c.fillStyle = '#2f86b8'; c.beginPath(); c.moveTo(0, 84); for (let x = 0; x <= 96; x += 12) c.quadraticCurveTo(x + 3, 80 - (((x / 12 + f) % 2) ? 5 : 0), x + 12, 84); c.lineTo(96, 96); c.lineTo(0, 96); c.fill()
  for (const [x, y, r] of [[24, 74, 3], [34, 66, 2], [66, 70, 3.2], [76, 60, 2.2], [18, 60, 2]]) dot(c, x + f * 3, y - f * 5, r, '#d8f0ff')
}
/** a cake cut, its slice drawn out */
const cakeActor: Actor = (c, f) => {
  c.fillStyle = '#e9e4ea'; c.beginPath(); c.ellipse(46, 80, 44, 9, 0, 0, Math.PI * 2); c.fill()
  const layers = (x: number, w: number) => { box(c, x, 44, w, 34, 3, '#fbe3b8'); box(c, x, 52, w, 5, 0, '#f0587a'); box(c, x, 64, w, 5, 0, '#fff7f0'); box(c, x - 1, 38, w + 2, 9, 4, '#fff7f0') }
  layers(8, 50); layers(60 + f * 9, 20)
  for (const x of [18, 34, 50]) { dot(c, x, 34, 6.4, '#e2364f'); dot(c, x - 2, 32, 1.4, '#ffd6dc') }
  dot(c, 70 + f * 9, 34, 6.4, '#e2364f')
  c.save(); c.translate(59 + f * 5, 40 - f * 18); box(c, -1.6, -34, 3.2, 40, 1.4, '#cfd6de'); box(c, -3, -46, 6, 14, 2.4, '#5a3a2a'); c.restore()
  if (f) for (const [x, y] of [[14, 14], [86, 18], [40, 10]]) star(c, x, y, 4.4, '#ffe9a0')
}
/** each one's ground, in VIDEOS' order (game/people/phoneActs) */
const ACTORS: readonly (readonly [string, Actor])[] = [['#f6d9b8', catActor], ['#7a55d6', danceActor], ['#6b2f22', noodleActor], ['#8fd0e8', dogActor], ['#9bd3ea', fishingActor], ['#f7b9c9', cakeActor]]
const actor = (i: number) => (c: C) => {
  const [bg, draw] = ACTORS[i]
  c.fillStyle = bg; c.fillRect(0, 0, ACTOR * 2, ACTOR)
  for (const f of [0, 1] as const) { c.save(); c.translate(ACTOR * f, 0); c.beginPath(); c.rect(1, 1, ACTOR - 2, ACTOR - 2); c.clip(); draw(c, f); c.restore() }
}
/** over them, white on black (how much of it's laid over): whose it is and what they say; the heart and how many, their words, the way on */
export const CLIP = { w: 190, h: 22 } as const, SIDE = { w: 40, h: 176 } as const
const clip = (i: number) => (c: C, t: Words) => { c.fillStyle = '#000000'; c.fillRect(0, 0, CLIP.w, CLIP.h); clipText(c, t.clips[i], 2, 11, 10.5, '#ffffff', CLIP.w - 4, 600) }
function sideIcons(c: C) {
  c.fillStyle = '#000000'; c.fillRect(0, 0, SIDE.w, SIDE.h)
  ring(c, 20, 20, 15, '#ffffff', 2); person(c, 20, 20, 13.6, 4)
  heart(c, 20, 60, 12, '#ffffff', true); text(c, '3.2K', 20, 79, 8.5, '#ffffff', { align: 'center', weight: 700 })
  bubble(c, 20, 104, 24, '#ffffff', 2.4); text(c, '418', 20, 123, 8.5, '#ffffff', { align: 'center', weight: 700 })
  shareArrow(c, 20, 148, 20, '#ffffff', 2.2); text(c, '96', 20, 166, 8.5, '#ffffff', { align: 'center', weight: 700 })
}

/** every part of the picture, down its columns in the order they're put */
export const PARTS = {
  feedHead: { col: 0, w: W, h: 58, draw: feedHead }, feedBody: { col: 0, w: W, h: POST_H * 3, draw: feedBody }, feedFoot: { col: 0, w: W, h: 36, draw: feedFoot },
  gameHead: { col: 0, w: W, h: 98, draw: gameHead }, gameFoot: { col: 0, w: W, h: 44, draw: gameFoot }, chatInput: { col: 0, w: W, h: 30, draw: chatInput }, callRung: { col: 0, w: W, h: 60, draw: callRung },
  callTalk: { col: 0, w: W, h: 60, draw: callTalk }, clip0: { col: 0, w: CLIP.w, h: CLIP.h, draw: clip(0) },
  chatHead: { col: 1, w: W, h: 60, draw: chatHead }, chatBody: { col: 1, w: W, h: ROW_H * 12, draw: chatBody }, chatKeys: { col: 1, w: W, h: KEYS_H, draw: chatKeys },
  gameBoard: { col: 1, w: GEM * GEMS, h: GEM * GEMS, draw: gameBoard }, clip1: { col: 1, w: CLIP.w, h: CLIP.h, draw: clip(1) },
  newsHead: { col: 2, w: W, h: 88, draw: newsHead }, newsBody: { col: 2, w: W, h: NEWS_H, draw: newsBody }, mapHead: { col: 2, w: W, h: 60, draw: mapHead },
  callNames: { col: 2, w: W, h: NAME_H * 3, draw: callNames }, callWords: { col: 2, w: W, h: CALLS_H * 4, draw: callWords }, lastCalls: { col: 2, w: W, h: LAST_H * 3, draw: lastCalls },
  note: { col: 2, w: NOTE.w, h: NOTE.h, draw: note }, clip2: { col: 2, w: CLIP.w, h: CLIP.h, draw: clip(2) }, clip3: { col: 2, w: CLIP.w, h: CLIP.h, draw: clip(3) }, listName: { col: 2, w: LIST_NAME.w, h: LIST_NAME.h, draw: listName },
  actor0: { col: 3, w: ACTOR * 2, h: ACTOR, draw: actor(0) }, actor1: { col: 3, w: ACTOR * 2, h: ACTOR, draw: actor(1) }, actor2: { col: 3, w: ACTOR * 2, h: ACTOR, draw: actor(2) },
  actor3: { col: 3, w: ACTOR * 2, h: ACTOR, draw: actor(3) }, actor4: { col: 3, w: ACTOR * 2, h: ACTOR, draw: actor(4) }, actor5: { col: 3, w: ACTOR * 2, h: ACTOR, draw: actor(5) },
  mapBody: { col: 3, w: W, h: MAP_H, k: 0.75, draw: mapBody }, clip4: { col: 3, w: CLIP.w, h: CLIP.h, draw: clip(4) }, clip5: { col: 3, w: CLIP.w, h: CLIP.h, draw: clip(5) },
  sideIcons: { col: 3, x: ACTOR * 2 + 4, w: SIDE.w, h: SIDE.h, draw: sideIcons }, callFace: { col: 3, x: ACTOR * 2 + 2, w: 88, h: 88, k: 0.6, draw: callFace },
} satisfies Record<string, Part>
export type PartId = keyof typeof PARTS
/** where each is in the picture (px): its left, its top, how wide and how high it's kept */
export type Spot = { x: number; y: number; w: number; h: number }
export const SPOTS: Readonly<Record<PartId, Spot>> = (() => {
  const down = [GAP, GAP, GAP, GAP], side = [GAP, GAP, GAP, GAP], out = {} as Record<PartId, Spot>
  for (const [id, p] of Object.entries(PARTS) as [PartId, Part][]) {
    const k = p.k ?? 1, to = p.x === undefined ? down : side, w = Math.round(p.w * k), h = Math.round(p.h * k)
    out[id] = { x: p.col * COLUMN + MARGIN + (p.x ?? 0), y: to[p.col], w, h }
    to[p.col] += h + GAP
  }
  return out
})()
/** the whole picture painted in `lang` */
export function paintApps(c: C, lang: Lang) {
  inLang(lang)
  c.fillStyle = '#000000'; c.fillRect(0, 0, ATLAS, ATLAS)
  for (const [id, p] of Object.entries(PARTS) as [PartId, Part][]) {
    const s = SPOTS[id]
    c.save()
    c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip()
    c.translate(s.x, s.y); c.scale(s.w / p.w, s.h / p.h)
    p.draw(c, T[lang], lang)
    c.restore()
    // (each long middle's two ends given its other end's last row, so it goes round with no line across it)
    if (id === 'feedBody' || id === 'chatBody' || id === 'newsBody' || id === 'mapBody') {
      c.drawImage(c.canvas, s.x, s.y + s.h - 1, s.w, 1, s.x, s.y - 1, s.w, 1)
      c.drawImage(c.canvas, s.x, s.y, s.w, 1, s.x, s.y + s.h, s.w, 1)
    }
  }
}
