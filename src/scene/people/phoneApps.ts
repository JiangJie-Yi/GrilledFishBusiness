import type { Lang } from '@/data/i18n'
import {
  beerPhoto, blossomPhoto, bookmark, box, bubble, type C, camera, catPhoto, chevronDown, chevronLeft, cityNight, clipText, dot, dots,
  downArrow, fillPoly, fishPhoto, fontOf, heart, hgrad, homeBar, house, inLang, lanternPhoto, menuLines, mic, mountainPhoto, person,
  phoneIcon, pill, pin, plane, playTri, plusBox, ramenPhoto, ring, rule, search, seq, shareArrow, smiley, star, stars, statusBar, stroke,
  sunsetPhoto, takoyakiPhoto, text, thumbUp, toriiPhoto, vgrad, videoIcon, within, wrapText,
} from './phoneDraw'

/*
 * (item 1541) The eight apps on the customers' phones (phoneLook's picture: the feed, a chat with its keyboard up, a game, a map, a video, music,
 * the news, their photos), each drawn in its screen's own pixels (APP_W x APP_H, a cell of 256 x 512 less its margin), in the page's language:
 * what a real one shows, its words short enough to be read off it up close (the owner's photo of it in front of a face), its pictures drawn
 * (no emoji). Where it is: Tenma in Osaka (data/story), the shrine and the arcade round the corner. Every app's name is made up.
 */
export const APP_W = 242, APP_H = 504
const W = APP_W, H = APP_H
/** the time on every customer's phone (one picture for them all, drawn once: an evening's, when they're in) */
const TIME = '20:46'

const T = {
  zh: {
    stories: ['你的限動', '小美', '阿凱', '佩珊', '冠宇'], place: '大阪・天滿', likes: '1,284 個讚', caption: '炭火烤的魚，皮好脆～', more: '查看全部 36 則留言', ago: '2 小時前',
    chatWho: '小美', online: '上線中', today: '今天', read: '已讀',
    msgs: ['到了嗎？', '到了！在吧台這邊', '幫我先點烤魚', '好～我點了'], typing: '馬上就', cands: ['到', '去', '好', '來', '要', '回'],
    space: '空白', enter: '換行', level: '關卡 23', moves: '步數', goal: '目標', score: '分數',
    find: '搜尋這裡', chips: ['美食', '咖啡廳', '便利商店'], place2: '大阪天滿宮', kind: '神社・步行 6 分鐘', open: '營業中', route: '路線', start: '開始', save: '儲存',
    street: '天神橋筋', station: '南森町', park: '扇町公園', river: '大川',
    vTitle: '【大阪美食】天神橋筋商店街吃一整天！', vMeta: '32萬次觀看・3 天前', subs: '18.6萬位訂閱者', sub: '訂閱', likes2: '1.2萬', share: '分享', dl: '下載',
    next: ['深夜的大阪城散步', '十分鐘學會做章魚燒'], nextMeta: ['8.4萬次觀看', '120萬次觀看'], comments: '留言 856', comment: '明天就去吃！',
    playing: '正在播放', list: '深夜放鬆歌單', lyrics: '歌詞',
    news: '每日新聞', tabs: ['焦點', '生活', '國際', '財經', '運動'], lead: '商店街老舖傳承三代　炭火的味道不變', leadMeta: '生活・2 小時前',
    h2: '研究：每天散步三十分鐘有助睡眠', meta2: '健康・4 小時前', h3: '週末去哪？博物館新展開幕', meta3: '生活・5 小時前',
    photos: '相簿', select: '選取', when: ['今天', '昨天'], ptabs: ['圖庫', '為你推薦', '相簿', '搜尋'],
  },
  ja: {
    stories: ['ストーリー', 'ゆき', 'けんた', 'あおい', 'りょう'], place: '大阪・天満', likes: 'いいね！1,284件', caption: '炭火の焼き魚、皮パリパリ〜', more: 'コメント36件をすべて見る', ago: '2時間前',
    chatWho: 'ゆき', online: 'オンライン', today: '今日', read: '既読',
    msgs: ['もう着いた？', '着いた！カウンターにいる', '焼き魚頼んどいて', 'りょ、頼んだ'], typing: 'すぐ行', cands: ['く', 'くね', 'きます', '行く', 'いく'],
    space: '空白', enter: '改行', level: 'ステージ 23', moves: '残り', goal: '目標', score: 'スコア',
    find: 'ここで検索', chips: ['レストラン', 'カフェ', 'コンビニ'], place2: '大阪天満宮', kind: '神社・徒歩 6 分', open: '営業中', route: '経路', start: '開始', save: '保存',
    street: '天神橋筋', station: '南森町', park: '扇町公園', river: '大川',
    vTitle: '【大阪グルメ】天神橋筋商店街で一日食べ歩き！', vMeta: '32万回視聴・3日前', subs: 'チャンネル登録者数 18.6万人', sub: '登録', likes2: '1.2万', share: '共有', dl: 'オフライン',
    next: ['夜の大阪城をおさんぽ', '10分でできる、たこ焼き'], nextMeta: ['8.4万回視聴', '120万回視聴'], comments: 'コメント 856', comment: '明日行ってみます！',
    playing: '再生中', list: '夜のリラックス', lyrics: '歌詞',
    news: '毎日ニュース', tabs: ['トップ', '生活', '国際', '経済', 'スポーツ'], lead: '商店街の老舗、三代続く炭火の味', leadMeta: '生活・2時間前',
    h2: '1日30分の散歩で睡眠の質が向上　新研究', meta2: '健康・4時間前', h3: '週末どこ行く？博物館で新しい展示', meta3: '生活・5時間前',
    photos: '写真', select: '選択', when: ['今日', '昨日'], ptabs: ['ライブラリ', 'For You', 'アルバム', '検索'],
  },
  en: {
    stories: ['Your story', 'Mia', 'Ken', 'Aoi', 'Ryo'], place: 'Tenma, Osaka', likes: '1,284 likes', caption: 'Charcoal-grilled, the skin so crisp~', more: 'View all 36 comments', ago: '2 hours ago',
    chatWho: 'Mia', online: 'Online', today: 'Today', read: 'Read',
    msgs: ['Are you there yet?', "Yep! I'm at the counter", 'Order me the grilled fish', 'OK~ done'], typing: 'On my w', cands: ['way', 'with', 'walk', 'what'],
    space: 'space', enter: 'return', level: 'Level 23', moves: 'Moves', goal: 'Goal', score: 'Score',
    find: 'Search here', chips: ['Food', 'Cafés', 'Shops'], place2: 'Osaka Tenmangu', kind: 'Shrine · 6 min walk', open: 'Open', route: 'Directions', start: 'Start', save: 'Save',
    street: 'Tenjinbashi-suji', station: 'Minami-morimachi', park: 'Ogimachi Park', river: 'Okawa River',
    vTitle: 'Osaka food tour: a whole day on Tenjinbashi-suji!', vMeta: '320K views · 3 days ago', subs: '186K subscribers', sub: 'Subscribe', likes2: '12K', share: 'Share', dl: 'Download',
    next: ['A night walk round Osaka Castle', 'Takoyaki at home in 10 minutes'], nextMeta: ['84K views', '1.2M views'], comments: 'Comments 856', comment: 'Going there tomorrow!',
    playing: 'Now playing', list: 'Late Night Chill', lyrics: 'Lyrics',
    news: 'Daily News', tabs: ['Top', 'Life', 'World', 'Business', 'Sports'], lead: "The arcade's oldest shop: three generations over charcoal", leadMeta: 'Life · 2 hours ago',
    h2: 'Study: a 30-minute daily walk helps you sleep', meta2: 'Health · 4 hours ago', h3: 'New museum show opens for the weekend', meta3: 'Life · 5 hours ago',
    photos: 'Photos', select: 'Select', when: ['Today', 'Yesterday'], ptabs: ['Library', 'For You', 'Albums', 'Search'],
  },
} satisfies Record<Lang, unknown>
type Words = (typeof T)['zh']

// ---- the feed: stories along the top, a friend's post of their grilled fish, its hearts and words, the bar along the foot
function drawFeed(c: C, t: Words) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H)
  statusBar(c, W, false, TIME)
  c.font = 'italic 700 19px Georgia, "Times New Roman", serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#111111'
  c.fillText('Moments', 12, 40)
  heart(c, 194, 40, 7.4, '#111111', false, 1.6)
  plane(c, 222, 40, 15, '#111111', 1.5)
  dot(c, 230, 33, 3.6, '#ff3040')
  // (the stories: rings round faces, the first one's own with its plus)
  const ringG = c.createLinearGradient(0, 62, 0, 108)
  ringG.addColorStop(0, '#f9a23b'); ringG.addColorStop(0.5, '#e7336d'); ringG.addColorStop(1, '#a43bc0')
  t.stories.forEach((name, i) => {
    const x = 30 + i * 47, y = 84
    if (i) ring(c, x, y, 21.5, ringG, 2.2)
    person(c, x, y, 18, i + 2)
    if (!i) { dot(c, x + 13, y + 13, 6.5, '#ffffff'); dot(c, x + 13, y + 13, 5.2, '#2f7cf6'); stroke(c, [x + 13, y + 10.4, x + 13, y + 15.6], '#ffffff', 1.4); stroke(c, [x + 10.4, y + 13, x + 15.6, y + 13], '#ffffff', 1.4) }
    text(c, name, x, 117, 8.5, '#262626', { align: 'center', max: 44 })
  })
  rule(c, 0, 128, W, '#ececec')
  // (the post: who, where, its photo, its hearts and words)
  person(c, 22, 146, 12, 0)
  ring(c, 22, 146, 13.6, ringG, 1.4)
  text(c, 'yuki_eats', 40, 141, 10, '#111111', { weight: 700 })
  text(c, t.place, 40, 153, 8.5, '#555555')
  dots(c, 224, 146, 14, '#222222')
  within(c, 0, 164, W, 236, 0, () => fishPhoto(c, 0, 164, W, 236))
  pill(c, 196, 172, 38, 15, 'rgba(0,0,0,0.55)'); text(c, '1/4', 215, 179.8, 8.5, '#ffffff', { align: 'center', weight: 600 })
  heart(c, 18, 416, 7.6, '#ff3040', true)
  bubble(c, 47, 416, 17, '#111111', 1.6)
  plane(c, 74, 416, 16, '#111111', 1.5)
  for (let i = 0; i < 4; i++) dot(c, 112 + i * 6, 416, 2, i === 0 ? '#2f7cf6' : '#c4c4c4')
  bookmark(c, 226, 416, 17, '#111111', 1.6)
  text(c, t.likes, 12, 434, 10, '#111111', { weight: 700 })
  c.font = fontOf(10, 700)
  const nameW = c.measureText('yuki_eats ').width
  text(c, 'yuki_eats', 12, 447, 10, '#111111', { weight: 700 })
  clipText(c, t.caption, 12 + nameW, 447, 10, '#111111', W - 24 - nameW)
  text(c, t.more, 12, 460, 9, '#8e8e8e')
  // (along the foot: home, search, post, clips, me)
  rule(c, 0, 469, W, '#e6e6e6')
  house(c, 24, 481, 15, '#111111')
  search(c, 72, 481, 15, '#111111', 1.7)
  plusBox(c, 121, 481, 16, '#111111', 1.6)
  c.strokeStyle = '#111111'; c.lineWidth = 1.6; c.beginPath(); c.roundRect(161, 474, 15, 14, 3.5); c.stroke(); playTri(c, 169, 481, 7, '#111111')
  person(c, 218, 481, 7.6, 1)
  homeBar(c, W, H, false)
}

// ---- a chat with a friend: their words and theirs, a sticker, what's being written, the keyboard up
function drawChat(c: C, t: Words, lang: Lang) {
  c.fillStyle = '#9bb6d1'; c.fillRect(0, 0, W, H)
  c.fillStyle = vgrad(c, 0, 300, ['#a8c3dd', '#93aeca']); c.fillRect(0, 0, W, 300)
  c.fillStyle = '#f7f8fa'; c.fillRect(0, 0, W, 60)
  statusBar(c, W, false, TIME)
  chevronLeft(c, 12, 41, 14, '#1f1f1f', 2)
  person(c, 38, 41, 13, 0)
  dot(c, 47.5, 50.5, 3.6, '#f7f8fa'); dot(c, 47.5, 50.5, 2.6, '#22c55e')
  text(c, t.chatWho, 58, 36, 11.5, '#111111', { weight: 700 })
  text(c, t.online, 58, 49, 8.5, '#22a356')
  phoneIcon(c, 186, 41, 15, '#1f1f1f')
  videoIcon(c, 214, 41, 17, '#1f1f1f', 1.6)
  rule(c, 0, 60, W, '#d9dde3')
  pill(c, W / 2 - 22, 68, 44, 15, 'rgba(0,0,0,0.18)'); text(c, t.today, W / 2, 75.8, 8.5, '#ffffff', { align: 'center', weight: 600 })
  // (theirs to the left, white, their face by the first; this one's to the right, green, read)
  const theirs = (y: number, s: string, time: string, face: boolean) => {
    c.font = fontOf(10.5)
    const w = Math.min(150, c.measureText(s).width + 20)
    if (face) person(c, 18, y + 9, 10, 0)
    box(c, 34, y, w, 22, 11, '#ffffff')
    fillPoly(c, [34, y + 6, 29, y + 2, 38, y + 3], '#ffffff')
    text(c, s, 44, y + 11.5, 10.5, '#111111')
    text(c, time, 38 + w, y + 17, 7.5, '#56687c')
  }
  const mine = (y: number, s: string, time: string) => {
    c.font = fontOf(10.5)
    const w = Math.min(160, c.measureText(s).width + 20), x = W - 8 - w
    box(c, x, y, w, 22, 11, '#8de07a')
    fillPoly(c, [x + w, y + 6, x + w + 5, y + 2, x + w - 4, y + 3], '#8de07a')
    text(c, s, x + 10, y + 11.5, 10.5, '#111111')
    text(c, t.read, x - 4, y + 9, 7.5, '#56687c', { align: 'right' })
    text(c, time, x - 4, y + 18, 7.5, '#56687c', { align: 'right' })
  }
  theirs(90, t.msgs[0], '20:31', true)
  mine(120, t.msgs[1], '20:33')
  // (a sticker: a round cat, waving)
  const sx = 70, sy = 178
  dot(c, sx, sy, 24, '#f7b24c')
  fillPoly(c, [sx - 21, sy - 8, sx - 17, sy - 31, sx - 5, sy - 21], '#f7b24c'); fillPoly(c, [sx + 21, sy - 8, sx + 17, sy - 31, sx + 5, sy - 21], '#f7b24c')
  fillPoly(c, [sx - 18, sy - 11, sx - 16, sy - 25, sx - 8, sy - 19], '#f8d3c0'); fillPoly(c, [sx + 18, sy - 11, sx + 16, sy - 25, sx + 8, sy - 19], '#f8d3c0')
  c.strokeStyle = '#3a2410'; c.lineWidth = 1.8; c.lineCap = 'round'
  c.beginPath(); c.arc(sx - 9, sy - 1, 3.6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.beginPath(); c.arc(sx + 9, sy - 1, 3.6, Math.PI * 1.1, Math.PI * 1.9); c.stroke()
  c.beginPath(); c.arc(sx - 2.5, sy + 6, 2.6, 0.2, Math.PI - 0.2); c.stroke(); c.beginPath(); c.arc(sx + 2.5, sy + 6, 2.6, 0.2, Math.PI - 0.2); c.stroke()
  dot(c, sx - 15, sy + 6, 3.4, 'rgba(240,110,110,0.55)'); dot(c, sx + 15, sy + 6, 3.4, 'rgba(240,110,110,0.55)')
  dot(c, sx + 27, sy - 12, 7, '#f7b24c'); stroke(c, [sx + 22, sy - 26, sx + 25, sy - 31], '#ffffff', 1.4); stroke(c, [sx + 30, sy - 26, sx + 33, sy - 30], '#ffffff', 1.4)
  text(c, '20:34', 98, 198, 7.5, '#56687c')
  theirs(212, t.msgs[2], '20:34', true)
  mine(242, t.msgs[3], '20:35')
  // (what's being written: the plus, the box with its words and caret, the send)
  c.fillStyle = '#f7f8fa'; c.fillRect(0, 270, W, 30)
  plusBox(c, 14, 285, 15, '#5b6b7c', 1.6)
  camera(c, 37, 285, 15, '#5b6b7c', 1.5)
  pill(c, 52, 274, 152, 22, '#eceef2')
  text(c, t.typing, 62, 285.5, 10.5, '#111111')
  c.font = fontOf(10.5)
  box(c, 63 + c.measureText(t.typing).width, 278.5, 1.3, 13, 0.6, '#06c755')
  smiley(c, 192, 285, 14, '#7b8794', 1.3)
  dot(c, 224, 285, 11, '#06c755'); stroke(c, [224, 290, 224, 280], '#ffffff', 1.8); stroke(c, [219.5, 284.5, 224, 280, 228.5, 284.5], '#ffffff', 1.8)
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

// ---- a puzzle game: the level, the moves left, the board of gems with a match going off, the boosters, the goal
function drawGame(c: C, t: Words) {
  c.fillStyle = vgrad(c, 0, H, ['#4a2a8a', '#2d1960', '#170c33']); c.fillRect(0, 0, W, H)
  const q = seq(9)
  for (let i = 0; i < 40; i++) dot(c, q() * W, q() * H, 0.6 + q() * 1.1, `rgba(255,255,255,${0.15 + q() * 0.35})`)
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
  // (the board: 7 x 8 gems of six kinds, one picked; three in a row bursting)
  box(c, 6, 104, 230, 262, 14, 'rgba(10,4,30,0.5)')
  c.strokeStyle = 'rgba(180,150,255,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(6, 104, 230, 262, 14); c.stroke()
  const cols = ['#ff4d5e', '#ffd23f', '#3ddc84', '#3fa9ff', '#b06cff', '#ff9a3c'], hi = ['#ffc1c7', '#fff3b0', '#c1f7da', '#c2e4ff', '#e6cfff', '#ffd6ad']
  const g = seq(23)
  const kinds: number[] = []
  for (let i = 0; i < 56; i++) kinds.push(Math.floor(g() * 6))
  kinds[3 * 7 + 2] = kinds[3 * 7 + 3] = kinds[3 * 7 + 4] = 1
  for (let rI = 0; rI < 8; rI++) for (let cI = 0; cI < 7; cI++) {
    const k = kinds[rI * 7 + cI], x = 11 + cI * 32 + 16, y = 109 + rI * 32 + 16
    if ((rI + cI) % 2) box(c, x - 16, y - 16, 32, 32, 4, 'rgba(255,255,255,0.04)')
    if (rI === 3 && cI >= 2 && cI <= 4) { dot(c, x, y, 14, 'rgba(255,240,150,0.35)'); dot(c, x, y, 9, 'rgba(255,255,220,0.6)') }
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
    if (rI === 5 && cI === 1) { c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.roundRect(x - 15, y - 15, 30, 30, 7); c.stroke() }
  }
  for (const [x, y, r] of [[118, 210, 6], [150, 196, 4], [92, 198, 3.5], [132, 232, 3]]) {
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x, y - r * 2); c.lineTo(x + r * 0.45, y - r * 0.45); c.lineTo(x + r * 2, y); c.lineTo(x + r * 0.45, y + r * 0.45)
    c.lineTo(x, y + r * 2); c.lineTo(x - r * 0.45, y + r * 0.45); c.lineTo(x - r * 2, y); c.lineTo(x - r * 0.45, y - r * 0.45); c.fill()
  }
  c.save(); c.translate(121, 186); c.rotate(-0.12)
  c.font = '900 italic 20px "Arial Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.lineWidth = 4; c.strokeStyle = '#7a2bb5'; c.strokeText('COMBO x3', 0, 0); c.fillStyle = '#ffe14a'; c.fillText('COMBO x3', 0, 0)
  c.restore()
  // (the goal: so many of two kinds still to clear)
  box(c, 10, 374, 222, 40, 12, 'rgba(255,255,255,0.1)')
  text(c, t.goal, 22, 394, 10, '#d9ccff', { weight: 700, max: 40 })
  dot(c, 86, 394, 10, cols[0]); text(c, '8', 102, 394, 12, '#ffffff', { weight: 800 })
  c.fillStyle = cols[3]; c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; c.lineTo(146 + 10 * Math.cos(a), 394 + 10 * Math.sin(a)) } c.fill()
  text(c, '15', 162, 394, 12, '#ffffff', { weight: 800 })
  stroke(c, [204, 394, 209, 399, 218, 388], '#7cf27c', 2.4)
  // (the boosters under it, each with how many)
  for (const [i, col] of [[0, '#c98b4a'], [1, '#ff7ad9'], [2, '#7fd1ff'], [3, '#ffd23f']] as const) {
    const x = 40 + i * 54, y = 448
    dot(c, x, y, 21, 'rgba(255,255,255,0.14)'); dot(c, x, y, 16, vgrad(c, y - 16, y + 16, ['#ffffff', col]))
    if (i === 0) { box(c, x - 3, y - 11, 6, 15, 2, '#6b4a2a'); box(c, x - 9, y - 12, 18, 8, 2.5, '#8a8f99') }
    else if (i === 1) { dot(c, x, y, 7, '#e2358f'); dot(c, x - 2, y - 2, 2.4, '#ffffff') }
    else if (i === 2) stroke(c, [x - 7, y + 7, x + 7, y - 7], '#2a6fd6', 3)
    else star(c, x, y, 9, '#ff9a3c', 1)
    dot(c, x + 14, y + 13, 7.5, '#ff3b5c'); text(c, String(3 - (i % 3)), x + 14, y + 13.5, 9, '#ffffff', { align: 'center', weight: 800 })
  }
  homeBar(c, W, H, true)
}

// ---- a map of where they are: the arcade's street, the station, the park, the river; the way to the shrine; its card at the foot
function drawMap(c: C, t: Words) {
  c.fillStyle = '#ebe6dc'; c.fillRect(0, 0, W, H)
  // (the blocks between the streets; the park; the river along the foot of the map)
  for (const [x, y, w, h] of [[0, 92, 96, 64], [122, 92, 120, 64], [0, 176, 96, 70], [122, 176, 50, 70], [190, 176, 52, 70], [0, 266, 96, 70], [122, 266, 120, 70]]) {
    box(c, x + 3, y + 3, w - 6, h - 6, 3, '#f6f3ed')
    for (let k = 0; k < 3; k++) box(c, x + 8 + k * (w - 16) / 3, y + 9, (w - 16) / 3 - 4, h - 18, 2, 'rgba(225,219,206,0.55)')
  }
  box(c, 125, 179, 44, 64, 5, '#c5e3b0')
  for (const [x, y] of [[135, 190], [154, 200], [141, 222], [160, 230], [148, 211]]) dot(c, x, y, 4.5, '#a5d08b')
  c.fillStyle = '#a9d3f3'; c.beginPath(); c.moveTo(0, 342); c.bezierCurveTo(70, 330, 150, 362, W, 344); c.lineTo(W, 368); c.bezierCurveTo(150, 386, 70, 356, 0, 366); c.fill()
  text(c, t.river, 30, 352, 8.5, '#4b86b8', { weight: 600 })
  const road = (pts: number[], w: number, col: string, edge: string) => { stroke(c, pts, edge, w + 2); stroke(c, pts, col, w) }
  for (const y of [86, 170, 260]) road([-4, y, W + 4, y], 8, '#ffffff', '#d8d1c4')
  road([180, 86, 180, 340], 7, '#ffffff', '#d8d1c4')
  road([109, 60, 109, 345], 12, '#ffe9a6', '#e3c36b')
  c.save(); c.translate(109.5, 215); c.rotate(-Math.PI / 2); text(c, t.street, 0, 0.5, 8, '#7a5a10', { align: 'center', weight: 700, max: 80 }); c.restore()
  text(c, t.park, 147, 250, 7.5, '#3f7a3a', { align: 'center', weight: 600 })
  // (the station: the subway's mark and its name)
  dot(c, 72, 165, 7.5, '#ffffff'); dot(c, 72, 165, 6.2, '#2e6fd0'); text(c, 'M', 72, 165.5, 8, '#ffffff', { align: 'center', weight: 800 })
  text(c, t.station, 84, 165, 8.5, '#2e6fd0', { weight: 700 })
  // (the way: from where they are, up the arcade, across to the shrine)
  const way = [40, 260, 109, 260, 109, 170, 180, 170, 180, 120]
  stroke(c, way, '#1a56c2', 7); stroke(c, way, '#4a8af4', 5)
  dot(c, 40, 260, 14, 'rgba(66,133,244,0.2)'); dot(c, 40, 260, 7, '#ffffff'); dot(c, 40, 260, 5, '#4285f4')
  pin(c, 180, 120, 26, '#ea4335')
  // (the shrine's own mark by its pin)
  box(c, 193, 95, 45, 16, 8, '#ffffff')
  box(c, 196.5, 98.6, 9, 1.6, 0.5, '#c0392b'); box(c, 197.5, 101, 7, 1.1, 0, '#c0392b'); box(c, 198.4, 99.5, 1.3, 8, 0, '#c0392b'); box(c, 202.3, 99.5, 1.3, 8, 0, '#c0392b')
  text(c, t.place2, 208, 103.2, 7, '#202124', { weight: 600, max: 28 })
  // (along the top: the search box, the chips)
  statusBar(c, W, false, TIME)
  box(c, 8, 28, W - 16, 30, 15, 'rgba(0,0,0,0.14)'); box(c, 8, 26, W - 16, 30, 15, '#ffffff')
  pin(c, 26, 48, 15, '#ea4335')
  text(c, t.find, 40, 41, 10.5, '#5f6368')
  mic(c, 196, 41, 14, '#1a73e8', 1.5)
  person(c, 220, 41, 10, 3)
  let cx = 8
  for (const s of t.chips) {
    c.font = fontOf(9, 500)
    const w = c.measureText(s).width + 28
    box(c, cx, 63, w, 20, 10, 'rgba(0,0,0,0.12)'); box(c, cx, 62, w, 20, 10, '#ffffff')
    dot(c, cx + 11, 72, 4, '#9aa0a6'); text(c, s, cx + 19, 72.5, 9, '#3c4043', { weight: 500 })
    cx += w + 6
  }
  // (the place's card)
  box(c, 0, 368, W, 140, 16, 'rgba(0,0,0,0.12)'); box(c, 0, 371, W, 140, 16, '#ffffff')
  pill(c, W / 2 - 16, 377, 32, 4, '#dadce0')
  text(c, t.place2, 14, 396, 14, '#202124', { weight: 700 })
  text(c, '4.4', 14, 414, 9.5, '#3c4043'); stars(c, 32, 414, 4.6, 4.4, '#fbbc04', 1.2); text(c, '(8,213)', 86, 414, 9, '#70757a')
  text(c, t.kind, 14, 429, 9, '#70757a')
  text(c, t.open, 14, 443, 9, '#188038', { weight: 600 })
  within(c, 172, 386, 58, 58, 8, () => toriiPhoto(c, 172, 386, 58, 58))
  pill(c, 12, 454, 82, 26, '#1a73e8')
  fillPoly(c, [27, 467, 34, 460, 34, 464.5, 40, 464.5, 40, 469.5, 34, 469.5, 34, 474], '#ffffff')
  text(c, t.route, 46, 467.5, 9.5, '#ffffff', { weight: 600, max: 44 })
  for (const [i, s] of [[0, t.start], [1, t.save]] as const) {
    const x = 100 + i * 70
    c.strokeStyle = '#dadce0'; c.lineWidth = 1; c.beginPath(); c.roundRect(x + 0.5, 454.5, 62, 25, 12.5); c.stroke()
    if (i) bookmark(c, x + 15, 467, 11, '#1a73e8', 1.4); else fillPoly(c, [x + 11, 462, x + 21, 467, x + 11, 472, x + 13, 467], '#1a73e8')
    text(c, s, x + 24, 467.5, 9, '#1a73e8', { weight: 600, max: 34 })
  }
  homeBar(c, W, H, false)
}

// ---- a video: the city's lights by night playing, its title and channel, what's next
function drawVideo(c: C, t: Words) {
  c.fillStyle = '#0f0f0f'; c.fillRect(0, 0, W, H)
  statusBar(c, W, true, TIME)
  within(c, 0, 24, W, 136, 0, () => {
    cityNight(c, 0, 24, W, 136, 13)
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, 24, W, 136)
  })
  dot(c, W / 2, 92, 17, 'rgba(0,0,0,0.45)'); box(c, W / 2 - 6, 84, 4, 16, 1.2, '#ffffff'); box(c, W / 2 + 2, 84, 4, 16, 1.2, '#ffffff')
  text(c, '3:42 / 12:08', 8, 148, 8.5, '#ffffff', { weight: 600 })
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, 158.5, W, 2.4); c.fillStyle = '#ff0033'; c.fillRect(0, 158.5, 74, 2.4); dot(c, 74, 159.7, 4.8, '#ff0033')
  wrapText(c, t.vTitle, 10, 176, 12, '#f1f1f1', W - 24, 16, 2, 600)
  text(c, t.vMeta, 10, 208, 8.5, '#aaaaaa')
  person(c, 22, 232, 12, 4)
  text(c, 'Kansai Eats', 40, 227, 10, '#f1f1f1', { weight: 600 })
  text(c, t.subs, 40, 239, 8, '#aaaaaa', { max: 100 })
  pill(c, 172, 220, 62, 24, '#f1f1f1'); text(c, t.sub, 203, 232.5, 9.5, '#0f0f0f', { align: 'center', weight: 700, max: 54 })
  // (like and dislike, share, download)
  pill(c, 10, 254, 92, 26, '#272727')
  thumbUp(c, 26, 267, 13, '#f1f1f1', 1.4); text(c, t.likes2, 38, 267.5, 9, '#f1f1f1', { weight: 600 })
  c.fillStyle = '#4d4d4d'; c.fillRect(74, 258, 1, 18); thumbUp(c, 88, 268, 13, '#f1f1f1', 1.4, true)
  pill(c, 108, 254, 60, 26, '#272727'); shareArrow(c, 122, 267, 12, '#f1f1f1', 1.4); text(c, t.share, 132, 267.5, 9, '#f1f1f1', { weight: 600, max: 32 })
  pill(c, 174, 254, 60, 26, '#272727'); downArrow(c, 187, 267, 12, '#f1f1f1', 1.4); text(c, t.dl, 197, 267.5, 9, '#f1f1f1', { weight: 600, max: 34 })
  // (the comments' peek)
  box(c, 10, 290, W - 20, 46, 10, '#272727')
  text(c, t.comments, 20, 303, 9.5, '#f1f1f1', { weight: 700 })
  person(c, 28, 322, 8, 5); text(c, t.comment, 42, 322.5, 9.5, '#dddddd')
  // (what's next: two rows, each a picture, its title, its channel and views)
  const thumbs = [(x: number, y: number) => cityNight(c, x, y, 100, 56, 31), (x: number, y: number) => takoyakiPhoto(c, x, y, 100, 56)]
  thumbs.forEach((f, i) => {
    const y = 348 + i * 66
    within(c, 10, y, 100, 56, 6, () => f(10, y))
    pill(c, 80, y + 42, 26, 11, 'rgba(0,0,0,0.75)'); text(c, i ? '10:15' : '24:03', 93, y + 47.8, 7, '#ffffff', { align: 'center', weight: 600 })
    wrapText(c, t.next[i], 118, y + 9, 9.5, '#f1f1f1', W - 128, 13, 2, 600)
    text(c, 'Kansai Eats', 118, y + 38, 8, '#aaaaaa')
    text(c, t.nextMeta[i], 118, y + 49, 8, '#aaaaaa')
  })
  rule(c, 0, 480, W, '#272727')
  homeBar(c, W, H, true)
}

// ---- music: the song playing, its cover, where it's got to, the buttons
function drawMusic(c: C, t: Words) {
  c.fillStyle = vgrad(c, 0, H, ['#2d7a83', '#16444b', '#0b1416']); c.fillRect(0, 0, W, H)
  statusBar(c, W, true, TIME)
  chevronDown(c, 18, 42, 14, '#ffffff', 2)
  text(c, t.playing, W / 2, 37, 8, 'rgba(255,255,255,0.75)', { align: 'center', weight: 600 })
  text(c, t.list, W / 2, 49, 10, '#ffffff', { align: 'center', weight: 700, max: 140 })
  dots(c, 224, 42, 16, '#ffffff')
  // (its cover: the city at night from the river, its title on it)
  const ax = 21, ay = 70, as = 200
  box(c, ax + 2, ay + 6, as, as, 10, 'rgba(0,0,0,0.3)')
  within(c, ax, ay, as, as, 10, () => {
    c.fillStyle = vgrad(c, ay, ay + as, ['#ff9a76', '#d9487a', '#5b2a86', '#1b1446']); c.fillRect(ax, ay, as, as)
    dot(c, ax + as * 0.5, ay + as * 0.55, as * 0.2, 'rgba(255,230,180,0.85)')
    cityNight(c, ax, ay + as * 0.55, as, as * 0.45, 17)
    c.font = '800 22px "Arial Black", "Segoe UI", sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#ffffff'
    c.fillText('UNTIL', ax + 14, ay + 34); c.fillText('DAWN', ax + 14, ay + 58)
    c.font = '600 9px "Segoe UI", sans-serif'; c.fillText('HANA', ax + 15, ay + 72)
  })
  text(c, 'Until Dawn', 21, 296, 15, '#ffffff', { weight: 700 })
  text(c, 'HANA', 21, 314, 10, 'rgba(255,255,255,0.72)')
  heart(c, 214, 302, 8, '#1ed760', true)
  pill(c, 21, 334, 200, 4, 'rgba(255,255,255,0.28)'); pill(c, 21, 334, 74, 4, '#ffffff'); dot(c, 95, 336, 6, '#ffffff')
  text(c, '1:24', 21, 350, 8, 'rgba(255,255,255,0.7)'); text(c, '3:51', 221, 350, 8, 'rgba(255,255,255,0.7)', { align: 'right' })
  // (shuffle, back, pause, on, repeat)
  stroke(c, [18, 381, 25, 381, 35, 391, 42, 391], '#1ed760', 1.6); stroke(c, [18, 391, 25, 391, 35, 381, 42, 381], '#1ed760', 1.6)
  fillPoly(c, [70, 386, 85, 376, 85, 396], '#ffffff'); box(c, 66, 376, 3.4, 20, 1.2, '#ffffff')
  dot(c, W / 2, 386, 26, '#ffffff'); box(c, W / 2 - 8, 375, 5.6, 22, 1.6, '#0b1416'); box(c, W / 2 + 2.4, 375, 5.6, 22, 1.6, '#0b1416')
  fillPoly(c, [172, 386, 157, 376, 157, 396], '#ffffff'); box(c, 172.6, 376, 3.4, 20, 1.2, '#ffffff')
  c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.beginPath(); c.roundRect(201, 379, 22, 14, 5); c.stroke()
  fillPoly(c, [214, 376, 219, 379, 214, 382], '#ffffff')
  // (the speaker it's on, the share, the queue; the lyrics' card peeking up)
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(18, 418, 14, 11, 2); c.stroke(); stroke(c, [21, 433, 29, 433], 'rgba(255,255,255,0.8)', 1.4)
  shareArrow(c, 190, 424, 13, 'rgba(255,255,255,0.8)', 1.4)
  for (let i = 0; i < 3; i++) stroke(c, [210, 419 + i * 5, 224, 419 + i * 5], 'rgba(255,255,255,0.8)', 1.4)
  box(c, 12, 446, W - 24, 70, 12, '#b8476a')
  text(c, t.lyrics, 24, 462, 11, '#ffffff', { weight: 700 })
  text(c, 'Walking down the river light,', 24, 480, 10, 'rgba(255,255,255,0.92)', { weight: 600, max: W - 48 })
  homeBar(c, W, H, true)
}

// ---- the news: its bar, its sections, the lead story with its picture, two more
function drawNews(c: C, t: Words) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H)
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
  // (the lead: the arcade's old shop, its charcoal glowing; the headline over two lines)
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
  rule(c, 12, 288, W - 24, '#e9e9e9')
  // (two more: the words to the left, the picture to the right)
  const more: [string, string, (x: number, y: number) => void][] = [
    [t.h2, t.meta2, (x, y) => { c.fillStyle = vgrad(c, y, y + 60, ['#bfe3f5', '#e9f5ec']); c.fillRect(x, y, 80, 60); c.fillStyle = '#7cbf6a'; c.fillRect(x, y + 36, 80, 24); stroke(c, [x + 40, y + 60, x + 46, y + 44, x + 40, y + 36], '#e8dcc0', 5); for (const [a, b] of [[14, 30], [66, 28], [24, 22]]) { dot(c, x + a, y + b, 9, '#3f8a4a'); box(c, x + a - 1.5, y + b + 5, 3, 10, 1, '#6b4a2a') } person(c, x + 52, y + 44, 6, 1)}],
    [t.h3, t.meta3, (x, y) => { c.fillStyle = vgrad(c, y, y + 60, ['#9fd0f5', '#e6f2fb']); c.fillRect(x, y, 80, 60); box(c, x + 10, y + 24, 60, 30, 1, '#efe6d6'); fillPoly(c, [x + 6, y + 26, x + 40, y + 10, x + 74, y + 26], '#8a8f99'); for (let i = 0; i < 5; i++) box(c, x + 15 + i * 11, y + 30, 5, 22, 1, '#d6cab4'); c.fillStyle = '#b9b2a4'; c.fillRect(x, y + 54, 80, 6) }],
  ]
  more.forEach(([h, meta, pic], i) => {
    const y = 298 + i * 82
    wrapText(c, h, 12, y + 10, 11, '#111111', 132, 15, 3, 600)
    text(c, meta, 12, y + 58, 8.5, '#8a8a8a')
    within(c, 152, y, 80, 60, 6, () => pic(152, y))
    rule(c, 12, y + 72, W - 24, '#e9e9e9')
  })
  homeBar(c, W, H, false)
}

// ---- their photos: by the day, three across, the bar along the foot
function drawPhotos(c: C, t: Words) {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H)
  statusBar(c, W, false, TIME)
  text(c, t.photos, 12, 46, 19, '#111111', { weight: 800 })
  pill(c, 176, 34, 54, 22, '#eef0f3'); text(c, t.select, 203, 45.5, 9.5, '#1a73e8', { align: 'center', weight: 600, max: 46 })
  const S = (W - 4) / 3
  const pics: ((x: number, y: number) => void)[] = [
    (x, y) => fishPhoto(c, x, y, S, S), (x, y) => beerPhoto(c, x, y, S, S), (x, y) => lanternPhoto(c, x, y, S, S),
    (x, y) => takoyakiPhoto(c, x, y, S, S), (x, y) => catPhoto(c, x, y, S, S), (x, y) => cityNight(c, x, y, S, S, 5),
    (x, y) => toriiPhoto(c, x, y, S, S), (x, y) => ramenPhoto(c, x, y, S, S), (x, y) => blossomPhoto(c, x, y, S, S),
    (x, y) => sunsetPhoto(c, x, y, S, S), (x, y) => mountainPhoto(c, x, y, S, S), (x, y) => catPhoto(c, x, y, S, S, '#b9d3e6'),
  ]
  const head = (y: number, s: string, sub: string) => { text(c, s, 12, y, 11, '#111111', { weight: 700 }); text(c, sub, 230, y, 8.5, '#8a8a8a', { align: 'right' }) }
  head(70, t.when[0], t.place)
  pics.slice(0, 6).forEach((f, i) => {
    const x = (i % 3) * (S + 2), y = 80 + Math.floor(i / 3) * (S + 2)
    within(c, x, y, S, S, 0, () => f(x, y))
  })
  dot(c, S * 2 + 2 + S - 10, 80 + S + 2 + S - 10, 6, '#ffffff'); heart(c, S * 2 + 2 + S - 10, 80 + S + 2 + S - 10, 3.6, '#ff3040', true)
  head(254, t.when[1], t.place)
  pics.slice(6).forEach((f, i) => {
    const x = (i % 3) * (S + 2), y = 264 + Math.floor(i / 3) * (S + 2)
    within(c, x, y, S, S, 0, () => f(x, y))
  })
  pill(c, 4 + S - 30, 264 + S - 14, 26, 11, 'rgba(0,0,0,0.6)'); text(c, '0:12', 4 + S - 17, 264 + S - 8.3, 7, '#ffffff', { align: 'center', weight: 600 })
  c.fillStyle = 'rgba(250,250,250,0.97)'; c.fillRect(0, 442, W, H - 442); rule(c, 0, 442, W, '#e3e3e3')
  t.ptabs.forEach((s, i) => {
    const x = 30 + i * 61, on = i === 0, col = on ? '#1a73e8' : '#7b7b7b'
    if (i === 0) { box(c, x - 8, 452, 16, 13, 2.5, col); fillPoly(c, [x - 6, 462, x - 1, 457, x + 2, 460, x + 4, 458, x + 7, 462], '#ffffff') }
    else if (i === 1) { heart(c, x, 459, 6, col, false, 1.5) }
    else if (i === 2) { c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - 7, 453, 14, 12, 2.5); c.stroke(); stroke(c, [x - 5, 451, x + 5, 451], col, 1.4) }
    else search(c, x, 459, 14, col, 1.6)
    text(c, s, x, 475, 7.5, col, { align: 'center', weight: on ? 700 : 500, max: 58 })
  })
  homeBar(c, W, H, false)
}

const DRAW = [drawFeed, drawChat, drawGame, drawMap, drawVideo, drawMusic, drawNews, drawPhotos]
/** app `i` (phoneLook's PHONE_APPS) drawn in its screen's frame, in `lang` */
export function drawApp(c: C, i: number, lang: Lang) {
  inLang(lang)
  c.save()
  DRAW[i](c, T[lang], lang)
  c.restore()
}
