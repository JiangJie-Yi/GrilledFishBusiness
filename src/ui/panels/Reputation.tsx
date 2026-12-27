// The shop's rating (the owner's: every customer's satisfaction made into the shop's stars, as a review site shows them; the shop's sign
// clicked opens it), laid out as a map app's reviews are (the owner's, 2026-11-10: like Google's): its stars, how many reviews, the bars of
// how many gave five stars down to one, the food, the service and the place; reviews to be bought beside it; the reviews themselves in the
// order picked (most relevant, newest, highest, lowest), each with its reviewer's picture and name, a Local Guide or not and how many
// reviews they've written, its stars and how long ago, what they said, its food, service and atmosphere out of five, and how many found it
// useful (game/reputation, data/reviewers). A new game's shop has none: nought stars. A drawer out from the left edge under the sign, back again at its ×, at a click on
// nothing in the room or at Esc (the owner's), in the office's finish: its wood title bar, its glass, a section under a rule, a card each.
// Its second tab, 關於 (the owner's): the game, who makes it, its source on GitHub, and the work used in it under licence with its authors;
// its third (item 1610, the owner's 「另起爐灶遷移進去」), starting the game over.
import { memo, useEffect, useRef, useState } from 'react'
import { CC_BY_URL, CREDITS, DEV_MODEL, DEVELOPER, DEVELOPER_URL, REPO_URL, VERSION, versionText, type CreditKind } from '@/data/credits'
import { guestLabel } from '@/data/guests'
import { reviewerNames, reviewerProfile } from '@/data/reviewers'
import { tl, type Lang } from '@/data/i18n'
import { STORY } from '@/data/story'
import { CAPITAL, SHOP_COST } from '@/game/money/economy'
import { agoOf, pageButtons, pageOf, pagesOf, remarkOf, REVIEW_PACKS, sortReviews, starCounts, visitSides, visitStars, type Rating, type Remark, type ReviewOrder, type Visit } from '@/game/guests/reputation'
import { FitLine } from '@/ui/kit/FitLine'
import { tabSound } from '@/ui/kit/uiSound'
import { useEsc } from '@/ui/kit/useEsc'
import { askStartOver, ClearedList } from './StartOver'

/** (item 1282, the owner's 「這邊做成頁籤，如果有使用到貼圖也算」) the work used, a tab for each kind there's any of: the 3D models and the
 * textures; and (item 1242) a tab's licence and where its work is from, when it's the same for every one in it: said once, under them all */
const CREDIT_TABS = (['model', 'texture'] as const).map((kind) => {
  const list = CREDITS.filter((c) => c.kind === kind)
  return { kind, list, same: list.every((c) => c.licence === list[0].licence && c.from === list[0].from) }
}).filter((t) => t.list.length > 0)
import { ReviewerAvatar } from '@/ui/art/ReviewerAvatar'
import { Glyph, StarIcon } from '@/ui/art/GameIcons'
import type { GlyphId } from '@/ui/art/glyphs'
import { money } from '@/data/currency'

/** what a customer says as they go, a few ways each (the owner's: every one said the same line), picked by who they were and how it went */
const REMARK: Record<Remark, [string, string, string][]> = {
  great: [
    ['烤得剛剛好，太好吃了！', '焼き加減が最高、うまい！', 'Grilled just right. Delicious!'],
    ['外皮酥脆、肉汁滿滿，會再來！', '皮はパリッと身はジューシー、また来ます！', 'Crisp outside, juicy inside. I’ll be back!'],
    ['炭火香太讚了', '炭火の香りがたまらない', 'That charcoal aroma, wow'],
    ['吃得好滿足，下次帶朋友來', '大満足、今度は友達を連れてくる', 'So satisfying. Bringing friends next time'],
    ['鹹淡剛好，配酒一流', '塩加減が絶妙で酒がすすむ', 'Seasoned just right, perfect with a drink'],
    ['這才是真正的炭烤', 'これぞ本物の炭火焼', 'Now that’s real charcoal grilling'],
    ['烤魚皮脆多汁！出餐俐落', '焼き魚は皮パリでジューシー！出てくるのも早い', 'Crisp skin, juicy fish! Out quick, too'],
    ['氣氛超棒，大廚手藝一流！', '雰囲気最高、大将の腕も一流！', 'Lovely atmosphere, and the chef’s first rate!'],
  ],
  kind: [
    ['忙成那樣還笑咪咪的，吃得好舒服', 'あんなに忙しいのに笑顔で、気持ちよく食べられた', 'Rushed off their feet and still smiling. Lovely'],
    ['店員好貼心，心情都變好了', '店員さんの気づかいで元気が出た', 'Such thoughtful staff, it made my day'],
    ['等了一下，但店員一句話就暖了', '少し待ったけど、ひと言で温まった', 'A bit of a wait, but a kind word made up for it'],
  ],
  // (item 2027: in while Ebisu's blessing was on the shop: how good it was to be there)
  lively: [
    ['氣氛很好，坐著就開心', 'いい雰囲気で、いるだけで楽しい', 'Such a good mood in there, a joy just to sit'],
    ['店裡的人都笑咪咪的，吃得好開心', 'お店の人もみんな笑顔で、楽しく食べられた', 'Smiles all round from the staff. A lovely time'],
    ['整間店暖洋洋的，捨不得走', '店じゅうが温かくて、帰りたくなかった', 'The whole place felt warm. Didn’t want to leave'],
    ['心情一好，東西也特別好吃', '気分がいいと、料理もいつもよりうまい', 'In a mood like that, even the food tastes better'],
    ['氣氛和味道都沒話說', '雰囲気も味も言うことなし', 'Atmosphere and food, nothing to fault'],
  ],
  curt: [
    ['好吃，但店員有點不耐煩', 'おいしいけど、店員さんがちょっとイライラ', 'Good food, but the staff were a bit short with me'],
    ['店員臉好臭…', '店員さんの顔がこわい…', 'The staff looked fed up...'],
  ],
  good: [
    ['好吃，會再來', 'おいしかった、また来たい', 'Good. I’ll be back'],
    ['不錯吃，價格也實在', 'なかなか、値段も手頃', 'Pretty good, fair price too'],
    ['火候掌握得不錯', '焼き具合がいい', 'Nicely cooked'],
    ['很有居酒屋的氣氛', '居酒屋らしくていい', 'Feels like a proper izakaya'],
    ['吃得很開心', '楽しく食べられた', 'Enjoyed that'],
  ],
  fine: [
    ['還可以', 'まあまあ', 'It was all right'],
    ['普普通通', '普通かな', 'Nothing special'],
    ['味道有點淡', '少し味が薄い', 'A bit bland'],
    ['再烤一下會更好', 'もう少し焼いてほしかった', 'Could’ve done with a bit longer on the fire'],
  ],
  poor: [
    ['不太好吃…', 'いまいち…', 'Not great…'],
    ['有點烤過頭了', 'ちょっと焦げてた', 'A little burnt'],
    ['跟想像的不一樣', '思ってたのと違う', 'Not what I hoped for'],
  ],
  walkedOut: [
    ['等不到餐點，走了', '料理が来なくて帰った', 'Gave up waiting and left'],
    ['等太久了，下次再說', '待ちきれない、また今度', 'Took too long. Another time'],
    ['等了半小時連杯水都沒上，絕不再來', '30分待って水一杯も出ない、二度と来ない', 'Half an hour and not even a glass of water. Never again'],
    ['出餐太慢，餓到胃痛先走了', '出てくるのが遅すぎて、空腹で胃が痛くて帰った', 'So slow I left with my stomach aching'],
  ],
  wait: [
    ['等太久了', '待たされた', 'Waited too long'],
    ['上菜好慢', '料理が出るのが遅い', 'The food was slow to come'],
    ['餓到不行才上菜', '腹ペコで待たされた', 'Starving by the time it came'],
  ],
  receipt: [
    ['結帳沒拿到收據', 'レシートをもらえなかった', 'No receipt when I paid'],
    ['收據紙用完了也不補', 'レシートの紙が切れたまま', 'Out of receipt paper, and nobody refilled it'],
    ['付了錢，連張收據都沒有', '払ったのにレシートもない', 'Paid, and not even a receipt'],
  ],
  tissue: [
    ['桌上衛生紙盒空了沒人補', '席のティッシュが空なのに誰も補充しない', 'The tissue box was empty and nobody refilled it'],
    ['抽屜裡沒有衛生紙', 'ティッシュがなかった', 'No tissues at my place'],
    ['想擦嘴卻沒有衛生紙', '口を拭くティッシュがない', 'Nothing to wipe my mouth with'],
  ],
  toilet: [
    ['廁所不乾淨', 'トイレが汚かった', 'The toilet wasn’t clean'],
    ['廁所該打掃了', 'トイレの掃除をしてほしい', 'The toilet needs a clean'],
  ],
  dark: [
    ['店裡暗得像鬧鬼，差點找不到位子', 'お化け屋敷みたいに暗くて、席も見つからなかった', 'Dark as a haunted house, could barely find a seat'],
    ['店裡太暗了', '店が暗すぎた', 'It was too dark to eat'],
    ['暗到看不清楚菜', '暗くて料理が見えない', 'Too dark to see the food'],
  ],
  sick: [
    ['吃完肚子痛', '食べたらお腹が痛くなった', 'Got a stomach ache after'],
    ['食材好像不太新鮮', '食材が新しくなかったかも', 'Something didn’t seem fresh'],
  ],
  nothing: [
    ['沒有想吃的', '食べたいものがなかった', 'Nothing I wanted'],
    ['菜單上沒有我要的', 'メニューに欲しいのがない', 'Nothing on the menu for me'],
  ],
  // (the prices put them off (item 210))
  dear: [
    ['價格太貴了', '値段が高すぎる', 'Too expensive'],
    ['這個價錢吃不起', 'この値段は手が出ない', "Couldn't run to these prices"],
    ['CP 值太低', 'コスパが悪い', 'Poor value'],
  ],
  // (item 615: a drink out of a fridge left open too long)
  warm: [
    ['飲料一點都不冰', '飲み物がぬるかった', 'The drink was warm'],
    ['冰箱好像沒在冷，啤酒是溫的', '冷蔵庫が冷えていない、ビールがぬるい', "The fridge can't be working: warm beer"],
    ['想喝冰的，結果拿到溫的', '冷たいのを期待したのにぬるい', 'Wanted something cold, got it lukewarm'],
  ],
  // (item 1181: a cockroach or a rat seen running in the shop, it left too messy)
  pest: [
    ['看到蟑螂在地上跑，好噁心', 'ゴキブリが床を走ってた、気持ち悪い', 'A cockroach ran across the floor. Gross'],
    ['竟然有老鼠…不敢再來了', 'ネズミがいた…もう来られない', 'There was a rat… never again'],
    ['店裡衛生太差了', 'お店の衛生がひどい', 'The place is filthy'],
  ],
  // (item 1655: sat in the grill's smoke, the hood off and the door and window shut (game/world/air))
  smoke: [
    ['店裡有點嗆，抽油煙機好像沒開', '店内が煙たい、換気扇が回っていないみたい', 'Smoky inside. The extractor didn’t seem to be on'],
    ['吃完整身都是煙味', '食べ終わったら全身煙の匂い', 'Came out smelling of smoke'],
    ['煙太大，眼睛有點刺痛', '煙がひどくて目が痛い', 'Too much smoke, my eyes stung'],
  ],
}
/** which of a remark's ways a visit says it: by who they were and how long they waited and how it tasted, so the same kind of visit isn't
 * always the same words */
/** what a bought review says: the bare praise such reviews are made of */
const BOUGHT: [string, string, string][] = [
  ['超讚！五星推薦！', '最高！星5つ！', 'Amazing! Five stars!'],
  ['好吃，服務好，會再來。', '美味しい、接客もいい、また来ます。', 'Tasty, great service, will come back.'],
  ['CP 值超高，大推！', 'コスパ最高、おすすめ！', 'Great value, highly recommend!'],
  ['大阪必吃的烤魚店！', '大阪で一番の焼き魚！', 'Best grilled fish in Osaka!'],
  ['完美的一餐。', '完璧な食事でした。', 'A perfect meal.'],
]
const remarkLine = (v: Visit) => {
  if (v.bought) return BOUGHT[Math.abs(v.id) % BOUGHT.length]
  const lines = REMARK[remarkOf(v)]
  return lines[Math.abs(v.id * 31 + Math.round(v.waited) * 7 + Math.round(v.taste ?? 0)) % lines.length]
}

/** five stars, filled as far as `v` (1..5) goes (drawn again only when `v` changes: each row's had its ten stars drawn again with every
 * redraw of the list, 186 a second while the shop was open, item 24) */
const Stars = memo(function Stars({ v, big = false }: { v: number; big?: boolean }) {
  return (
    <span className={`rep-stars${big ? ' is-big' : ''}`} aria-hidden="true">
      {/* (drawn stars, ui/GameIcons: no characters (the owner's)) */}
      <span className="rep-stars-base">{[0, 1, 2, 3, 4].map((i) => <StarIcon key={i} size="1em" />)}</span>
      <span className="rep-stars-fill" style={{ width: `${Math.max(0, Math.min(1, v / 5)) * 100}%` }}>{[0, 1, 2, 3, 4].map((i) => <StarIcon key={i} size="1em" />)}</span>
    </span>
  )
})

// (drawn again only when it opens or shuts, or a new visit is rated: the shop's own re-renders, several a second while it's open, pass it by)
/** each visit's own key for the list, given the first time it's shown and kept: keyed by its place, every row was made again as a new
 * review came in at the top (ninety list items a minute while the shop's busy, the drawer shut or not) */
const VISIT_KEYS = new WeakMap<object, number>()
let visitSerial = 0
const visitKey = (v: object) => { let k = VISIT_KEYS.get(v); if (k === undefined) { k = ++visitSerial; VISIT_KEYS.set(v, k) } return k }

/** the orders the reviews can be read in, as a map app names them */
const ORDERS: [ReviewOrder, string, string, string, GlyphId][] = [
  ['relevant', '最相關', '関連度順', 'Most relevant', 'spark'], ['newest', '最新', '新しい順', 'Newest', 'clock'],
  ['highest', '評分最高', '評価の高い順', 'Highest', 'arrowU'], ['lowest', '評分最低', '評価の低い順', 'Lowest', 'arrowD'],
]
/** how long ago, in the page's language */
function agoText(a: ReturnType<typeof agoOf>, lang: Lang) {
  if (a.unit === 'today') return tl(lang, '今天', '今日', 'today')
  const en = (w: string) => `${a.n} ${w}${a.n === 1 ? '' : 's'} ago`
  if (a.unit === 'day') return tl(lang, `${a.n} 天前`, `${a.n}日前`, en('day'))
  if (a.unit === 'week') return tl(lang, `${a.n} 週前`, `${a.n}週間前`, en('week'))
  return tl(lang, `${a.n} 個月前`, `${a.n}か月前`, en('month'))
}
/** a review's food, service and atmosphere out of five, as a restaurant's review shows them */
function sidesText(s: ReturnType<typeof visitSides>, lang: Lang) {
  const parts: [string, string, string, number | null][] = [['料理', '料理', 'Food', s.food], ['服務', 'サービス', 'Service', s.service], ['環境', '雰囲気', 'Atmosphere', s.place]]
  return parts.filter(([, , , v]) => v !== null).map(([zh, ja, en, v]) => `${tl(lang, zh, ja, en)}：${v}/5`).join('｜')
}

/** (item 1610, the owner's 「另起爐灶遷移進去」: item 1588's button beside the sign moved in here, a tab of its own after 關於, and item 1480's
 * link at this drawer's foot with it) the game started over from day 1: the day and the cash now against the first day's, what's cleared,
 * and its red button, which asks first in the game's own card as it always did (ui/panels/StartOver): nothing's cleared till its 確定 */
function RestartTab({ lang, today, cash }: { lang: Lang; today: number; cash: number }) {
  const pick = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const day = (d: number) => tl(lang, `第 ${d} 天`, `${d} 日目`, `Day ${d}`)
  const name = pick('另起爐灶', '一からやり直す', 'Start over')
  return (
    <div className="rep-restart">
      <header>
        <Glyph id="restart" size={30} />
        <div><h3>{name}</h3><FitLine>{pick('收掉這家店，從第 1 天重新開張', 'この店をたたんで、1 日目から開け直す', 'Close up, and open again from day 1')}</FitLine></div>
      </header>
      <dl className="rep-restart-now">
        <dt>{pick('現在', 'いま', 'Now')}</dt><dd>{day(today)}</dd><dd>{money(cash)}</dd>
        <dt>{pick('重新開張', 'やり直したら', 'Starting over')}</dt><dd>{day(1)}</dd><dd>{money(CAPITAL - SHOP_COST)}</dd>
      </dl>
      <FitLine className="rep-restart-lead">{pick('這些都會清空：', '次のものが消えます：', 'All this is cleared:')}</FitLine>
      <ClearedList lang={lang} className="rep-restart-list" />
      <FitLine className="rep-restart-note">{pick('清空之後不能復原；按下去會再問一次。', '消したら元に戻せません。押すと、もう一度たずねます。', 'This can’t be undone; you’ll be asked once more.')}</FitLine>
      <button type="button" className="rep-restart-go" onClick={askStartOver}><Glyph id="restart" size={18} />{name}</button>
    </div>
  )
}

export const Reputation = memo(function Reputation({ open, lang, rating, visits, today, cash, onBuy, onClose }:
  { open: boolean; lang: Lang; rating: Rating; visits: Visit[]; today: number; cash: number; onBuy: (pack: number) => void; onClose: () => void }) {
  useEsc(open, onClose)
  const title = tl(lang, '店家評價', 'お店の評価', 'The shop’s rating')
  // (the tabs: the rating, 關於, and (item 1610) 另起爐灶; another chosen heard as the work used's tabs are, a light tick)
  const [tab, setTab] = useState<'rating' | 'about' | 'restart'>('rating')
  const pickTab = (k: typeof tab) => { if (k !== tab) { setTab(k); tabSound() } }
  // (shut on 另起爐灶 and opened again, the sign clicked to see the rating: on the rating, not on the big red button; 關於 kept, as it was)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) { setWasOpen(open); if (open && tab === 'restart') setTab('rating') }
  // (item 1282) which of the work used the About tab shows, the 3D models or the textures; another chosen heard as a light tick
  const [credit, setCredit] = useState<CreditKind>('model')
  const work = CREDIT_TABS.find((t) => t.kind === credit) ?? CREDIT_TABS[0]
  const pickCredit = (k: CreditKind) => { if (k !== credit) { setCredit(k); tabSound() } }
  const [order, setOrder] = useState<ReviewOrder>('relevant')
  const [buying, setBuying] = useState(false)
  // (the reviews this player found useful, a thumb up each: theirs alone, not kept)
  const [liked, setLiked] = useState<ReadonlySet<number>>(() => new Set())
  const pick = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const parts: [string, number | null][] = [
    [tl(lang, '料理', '料理', 'Food'), rating.food],
    [tl(lang, '服務', 'サービス', 'Service'), rating.service],
    [tl(lang, '環境', '店内', 'The place'), rating.place],
  ]
  const counts = starCounts(visits), most = Math.max(1, ...counts)
  // (a page of them at a time, the pages under them as a map app has them (the owner's, 2026-11-12: no limit, a page at a time))
  const [page, setPage] = useState(0)
  const sorted = sortReviews(visits, order)
  const pages = pagesOf(sorted.length)
  const at = Math.min(page, pages - 1)
  const shown = pageOf(sorted, at)
  // (to the top of the list as the page turns)
  const listTop = useRef<HTMLElement>(null)
  const turned = useRef(at)
  useEffect(() => { if (turned.current !== at) { turned.current = at; listTop.current?.scrollIntoView({ block: 'start' }) } }, [at])
  const names = reviewerNames(shown.map((v) => v.id))
  const stars = rating.stars ?? 0
  return (
    <section className={`rep-drawer${open ? ' is-open' : ''}`} role="dialog" aria-label={title} aria-hidden={!open} inert={!open}>
      <header>
        {/* (item 1610, the owner's 「Button 都要加入 icon」: each tab its picture before its word, the shop's star, an i, the ring turned back on
            its fire; three on the drawer's width in each language, so in Japanese and English the shorter names (the drawer's own name is
            still the long one)) */}
        <nav className="rep-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'rating'} onClick={() => pickTab('rating')}><Glyph id="star" size={14} />{pick('店家評價', '評価', 'Rating')}</button>
          <button type="button" role="tab" aria-selected={tab === 'about'} onClick={() => pickTab('about')}><Glyph id="info" size={14} />{pick('關於', 'ゲーム情報', 'About')}</button>
          <button type="button" role="tab" aria-selected={tab === 'restart'} onClick={() => pickTab('restart')}><Glyph id="restart" size={14} />{pick('另起爐灶', 'やり直す', 'Start over')}</button>
        </nav>
        <button type="button" className="panel-x" onClick={onClose} aria-label={tl(lang, '關閉', '閉じる', 'Close')}>×</button>
      </header>
      <div className="rep-body">
        {tab === 'restart' ? <RestartTab lang={lang} today={today} cash={cash} /> : tab === 'about' ? (
          <>
            {/* (the story first (the owner's): him come alone to Osaka, the money he came with set out as a page of his ledger (the game's
                own amounts), what every day costs; a sheet of washi with the shop's seal, its last line in the shop's red) */}
            <article className="rep-story" lang={lang === 'zh' ? 'zh-Hant' : lang}>
              <header>
                <div><h3>{STORY[lang].title}</h3><small>{STORY[lang].sub}</small></div>
                <span className="rep-seal" aria-hidden="true">火鉢</span>
              </header>
              <p>{STORY[lang].open}</p>
              <dl className="rep-ledger">
                <dt>{STORY[lang].ledger[0]}</dt><dd>{money(CAPITAL.toLocaleString('en-US'))}</dd>
                <dt>{STORY[lang].ledger[1]}</dt><dd>−{money(SHOP_COST.toLocaleString('en-US'))}</dd>
                <dt>{STORY[lang].ledger[2]}</dt><dd>{money((CAPITAL - SHOP_COST).toLocaleString('en-US'))}</dd>
              </dl>
              {STORY[lang].body.map((t) => <p key={t}>{t}</p>)}
              <p className="rep-story-end">{STORY[lang].end}</p>
            </article>
            {/* (who makes it, where its source is, which build, what with: the rows alone (the owner's, 2026-11-10: the game's name and a line
                on what it is taken off the top), spaced out a little) */}
            <div className="rep-about">
              <dl>
                <dt>{pick('開發者', '開発', 'Developer')}</dt><dd><a href={DEVELOPER_URL} target="_blank" rel="noopener noreferrer">{DEVELOPER}</a></dd>
                {/* (each on one line, set smaller if it must be (the owner's: nothing on two lines): the addresses without their https://
                    and the end slash, the model and the tools each a line of its own) */}
                <dt>GitHub</dt><dd><FitLine><a href={REPO_URL} target="_blank" rel="noopener noreferrer">{REPO_URL.replace(/^https:\/\/|\/$/g, '')}</a></FitLine></dd>
                {/* (the site's: v and its number; run here, on the developer's own machine, not a version at all: the build and its commit) */}
                <dt>{pick('版本', 'バージョン', 'Version')}</dt><dd>{versionText(VERSION, pick('開發版', '開発版', 'Dev build'))}</dd>
                <dt>{pick('開發模型', '開発モデル', 'Model')}</dt><dd><FitLine>{DEV_MODEL}</FitLine></dd>
                {/* (what it's made with, as its development tools (the owner's: one line, where 製作 was; Claude Code's line taken off)) */}
                <dt>{pick('開發工具', '開発ツール', 'Tools')}</dt><dd><FitLine>React・three.js・Vite・Blender</FitLine></dd>
              </dl>
            </div>
            {/* (the work used under a licence that asks for its author to be named (item 1242, the owner's 「這樣太佔區域空間，而且要說使用
                3D模型」: a card each, 96 to 146 px tall, its changes broken onto two to four lines): one card, two lines a piece (item 1355, the
                owner's 「字型大小請一致，如果有超過就斷行」: each kept to one line by FitLine, the long ones (an author's changes, a long title) were
                set smaller than the rest; now each kind of line the one size in every row, onto a next line where it's too long, in this list
                only): what it is in the shop and its title; its author and what was changed in it (CC BY asks that changes be said); the
                licence and where they're from, the same for all of them, said once under them. Two tabs where its heading was
                (item 1282, the owner's 「這邊做成頁籤，如果有使用到貼圖也算」): the 3D models used and the textures used (the sake barrels'
                pictures, baked from a scan, till item 1394 painted them all here: a tab's not shown while there's none), each with its
                count) */}
            <nav className="rep-credit-tabs" role="tablist">
              {CREDIT_TABS.map((t) => (
                <button key={t.kind} type="button" role="tab" aria-selected={t.kind === work.kind} onClick={() => pickCredit(t.kind)}>
                  <Glyph id={t.kind === 'model' ? 'box' : 'image'} size={13} />
                  {t.kind === 'model' ? pick('使用 3D 模型', '使用 3D モデル', '3D models used') : pick('使用貼圖', '使用テクスチャ', 'Textures used')}
                  <small>{t.list.length}</small>
                </button>
              ))}
            </nav>
            <div className="rep-credits" role="tabpanel">
              <ul>
                {work.list.map((c) => (
                  <li key={c.title}>
                    <div><span className="rep-credit-what">{pick(c.what.zh, c.what.ja, c.what.en)}</span><b>「{c.title}」</b></div>
                    <div className="rep-credit-by">
                      by {c.author}{work.same ? '' : <>・<a href={CC_BY_URL} target="_blank" rel="noopener noreferrer">{c.licence}</a>・{c.from}</>}・{pick(c.changed.zh, c.changed.ja, c.changed.en)}
                    </div>
                  </li>
                ))}
              </ul>
              {work.same && (
                <p className="rep-credit-terms">
                  {work.list.length > 1 ? pick('以上皆為 ', 'いずれも ', 'All ') : pick('以上為 ', '', '')}
                  <a href={CC_BY_URL} target="_blank" rel="noopener noreferrer">{work.list[0].licence}</a>
                  {pick(` 授權，取自 ${work.list[0].from}`, `、${work.list[0].from} より`, `, from ${work.list[0].from}`)}
                </p>
              )}
            </div>
            <p className="rep-note">{pick('其餘的模型、貼圖與介面都是為這個遊戲做的（模型用 Blender 的程式產生）。',
              'それ以外のモデル・テクスチャ・画面はこのゲームのために作ったもの（モデルは Blender のスクリプトで生成）。',
              'Every other model, picture and screen was made for this game (the models by scripts in Blender).')}</p>
          </>
        ) : (
          <>
            {/* (the shop's stars, big, its count of reviews under them; beside them how many gave five stars down to one; the food, the
                service and the place under both; a new shop's: nought) */}
            <div className="rep-sum">
              <div className="rep-score">
                <strong>{stars.toFixed(1)}</strong>
                <Stars v={stars} big />
                <small>{tl(lang, `${rating.n} 則評論`, `クチコミ ${rating.n} 件`, `${rating.n} reviews`)}</small>
              </div>
              <ol className="rep-bars" aria-label={tl(lang, '星數分布', '評価の内訳', 'Stars given')}>
                {counts.map((c, i) => (
                  <li key={i}><span>{5 - i}</span><i><b style={{ width: `${(c / most) * 100}%` }} /></i></li>
                ))}
              </ol>
              <ul className="rep-parts">
                {parts.map(([name, v]) => (
                  <li key={name}><span>{name}</span><Stars v={v ?? 0} /><b>{v === null ? '—' : v.toFixed(2)}</b></li>
                ))}
              </ul>
            </div>
            {/* (reviews to be bought (the owner's): three packs, the cash it takes; booked as promotion) */}
            <div className="rep-buy">
              <button type="button" className="rep-buy-open" aria-expanded={buying} onClick={() => setBuying((b) => !b)}>
                <Glyph id="coins" size={14} />{tl(lang, '花錢買評價', 'クチコミを買う', 'Buy reviews')}
              </button>
              {buying && (
                <ul className="rep-packs">
                  {REVIEW_PACKS.map((pk, i) => (
                    <li key={pk.n}>
                      <span>{tl(lang, `${pk.n} 則好評`, `高評価 ${pk.n} 件`, `${pk.n} good reviews`)}</span>
                      <b className="money">{money(pk.cost.toLocaleString('en-US'))}</b>
                      <button type="button" disabled={cash < pk.cost} title={cash < pk.cost ? tl(lang, '現金不足', 'お金が足りない', 'Not enough cash') : undefined}
                        onClick={() => onBuy(i)}><Glyph id="cart" size={13} />{tl(lang, '購買', '買う', 'Buy')}</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <h4>{tl(lang, '評論', 'クチコミ', 'Reviews')}<small>{rating.n}</small></h4>
            <nav ref={listTop} className="rep-sort" aria-label={tl(lang, '排序', '並べ替え', 'Sort')}>
              {ORDERS.map(([k, zh, ja, en, icon]) => (
                <button key={k} type="button" aria-pressed={order === k} onClick={() => { setOrder(k); setPage(0) }}><Glyph id={icon} size={12} />{tl(lang, zh, ja, en)}</button>
              ))}
            </nav>
            {shown.length === 0 ? (
              <p className="rep-empty">{tl(lang, '還沒有評論：開店迎客吧（也可以花錢買幾則）。', 'まだクチコミがない。お店を開けよう（買うこともできる）。', 'No reviews yet: open up and let them in (or buy a few).')}</p>
            ) : (
              <ul className="rep-recent">
                {shown.map((v, i) => {
                  const [zh, ja, en] = remarkLine(v), prof = reviewerProfile(v.id), mine = liked.has(v.id)
                  const useful = prof.useful + (mine ? 1 : 0)
                  return (
                    <li key={visitKey(v)}>
                      {/* (their picture and the name they review under, a Local Guide or not and how many they've written (data/reviewers);
                          what kind of customer they were a small tag by the name) */}
                      <ReviewerAvatar id={v.id} name={names[i]} />
                      <span className="rep-who">{names[i]}{!v.bought && <small className="rep-kind">{guestLabel(v.id, lang)}</small>}</span>
                      <small className="rep-meta">
                        {prof.guide ? tl(lang, '在地嚮導・', 'ローカルガイド・', 'Local Guide · ') : ''}
                        {tl(lang, `${prof.reviews} 則評論`, `クチコミ ${prof.reviews} 件`, `${prof.reviews} reviews`)}
                      </small>
                      <span className="rep-when"><Stars v={visitStars(v)} /><small>{agoText(agoOf(v.day, today), lang)}</small></span>
                      <span className="rep-said">{tl(lang, zh, ja, en)}</span>
                      <small className="rep-sides">{sidesText(visitSides(v), lang)}</small>
                      <button type="button" className="rep-like" aria-pressed={mine}
                        onClick={() => setLiked((s) => { const n = new Set(s); if (n.has(v.id)) n.delete(v.id); else n.add(v.id); return n })}>
                        <Glyph id="thumb" size={13} />{tl(lang, '實用', '役に立った', 'Helpful')}{useful ? ` ${useful}` : ''}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            {pages > 1 && (
              <nav className="rep-pages" aria-label={tl(lang, '評論頁數', 'ページ', 'Pages')}>
                <button type="button" disabled={at === 0} onClick={() => setPage(at - 1)}><Glyph id="chevL" size={11} />{tl(lang, '上一頁', '前へ', 'Previous')}</button>
                {pageButtons(at, pages).map((k, i) => k === null
                  ? <span key={`g${i}`} className="rep-gap">…</span>
                  : <button key={k} type="button" aria-current={k === at ? 'page' : undefined} onClick={() => setPage(k)}>{k + 1}</button>)}
                <button type="button" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>{tl(lang, '下一頁', '次へ', 'Next')}<Glyph id="chevR" size={11} /></button>
              </nav>
            )}
            <p className="rep-note">{tl(lang, '最近 60 位客人（越近的越重）：料理 45%、服務 35%、環境 20%。沒吃就走的給 1 星。評價會影響來客：4.6 以上客人多五成，2.5 以下只剩三成。',
              '最近 60 人（新しいほど重い）：料理 45%・サービス 35%・雰囲気 20%。食べずに帰った客は星 1。評価は客足に響く：4.6 以上で 5 割増、2.5 未満で 3 割に。',
              'The latest 60 customers, newer counting more: food 45%, service 35%, the place 20%. Walked out without eating: one star. The rating brings them in: 4.6 and up, half as many again; under 2.5, a third.')}</p>
          </>
        )}
      </div>
    </section>
  )
})
