// (item 1140: out of App.tsx) the stage: the brand, the reputation and its pop-up, the fire, the fullness, the dishes, the cash, the
// notebook, the office, the talk log, the guide
import { menuChanged } from '@/game/kitchen/menuEdit'
import { Brand } from '@/ui/art/Brand'
import { Suspense, useCallback } from 'react'
import { specialNames } from '@/game/kitchen/daySpecial'
import { useSpecial } from '@/shops/grill/stock/specialNow'
import { useOwed } from '@/shops/grill/stock/onOrder'
import { deliverySays } from '@/data/deliveryText'
import { askOpen, askTab, focusOffice, type AskLink } from '@/ui/kit/officeFocus'
import { Reputation, Office } from '@/app/lazyPanels'
import { ReviewPop } from '@/ui/panels/ReviewPop'
import { FireControl } from '@/shops/grill/kitchen/FireControl'
import { COAL_BRIDGE, TILL_CASH } from '@/shops/grill/bar'
import { riceNow } from '@/shops/grill/kitchen/riceStore'
import { Fullness } from '@/ui/hud/Fullness'
import { FULL_KCAL } from '@/app/dishes'
import { tl, UI, nameIn } from '@/data/i18n'
import { CashChip } from '@/ui/hud/CashChip'
import { drawerTotal, floatOf } from '@/game/money/till'
import { cashFigure, cashText } from '@/data/cash'
import { Glyph, StarIcon } from '@/ui/art/GameIcons'
import { askStartOver } from '@/ui/panels/StartOver'
import { Notebook } from '@/ui/panels/Notebook'
import { menuPrice, partCost, SHOP_COST } from '@/game/money/economy'
import { MENU_MAX, type Entry } from '@/data/recipes'
import { stampSound, tabSound } from '@/ui/kit/uiSound'
import { entriesBySection } from '@/data/kitchenDishes'
import { dutyDay, SHOP } from '@/game/world/shopState'
import { rotaDay } from '@/app/core/rotaDay'
import { MEAL_COST, MEAL_EVERY, TRIP_COST, TRIP_EVERY, canPraise, outingWait, pairKey } from '@/game/staff/affinity'
import { CANDIDATES, handsOf, wageOf } from '@/game/staff/hiring'
import { nightCopied, weekPlanned } from '@/game/staff/rotaPlan'
import { ownDuty } from '@/game/staff/shifts'
import { weatherOf } from '@/game/world/weather'
import { ChatLog } from '@/app/chatLog'
import { DishSwitcher } from '@/ui/hud/DishSwitcher'
import { DISHES } from '@/data/menu'
import { OWNER } from '@/game/staff/courtship'
import { mayTalk } from '@/game/staff/friction'
import { GameGuide } from '@/ui/screens/GameGuide'
import { scooterSays } from '@/data/scooterText'
import { ViewToast } from '@/ui/hud/ViewToast'
import { VIEW_SPOTS, viewKey, viewName } from '@/data/views'
import { PullRefresh } from '@/ui/screens/PullRefresh'
import { StampCards } from '@/ui/hud/StampCard'
import type { ChatCore } from '@/app/core/chat'
import type { ViewCore } from '@/app/core/view'
import type { MoneyCore } from '@/app/core/money'
import type { ShopCore } from '@/app/core/shop'
import type { KitchenCore } from '@/app/core/kitchen'
import type { TastingPart } from '@/app/domains/tasting'
import type { PanelsPart } from '@/app/domains/panels'
import type { GuidePart } from '@/app/domains/guide'
import type { DayLogPart } from '@/app/domains/dayLog'
import type { ShopDayPart } from '@/app/domains/shopDay'
import type { StaffPart } from '@/app/domains/staff'
import type { GuestsPart } from '@/app/domains/guests'
import type { OwnerTillPart } from '@/app/domains/ownerTill'
import type { MenuPart } from '@/app/domains/menu'
import type { ChefPart } from '@/app/domains/chef'
import type { ChatLogPart } from '@/app/domains/chatLog'
import type { SkyPart } from '@/app/domains/sky'
import type { StagePart } from '@/app/domains/stage'
import { fineFigure, money, moneyFigure } from '@/data/currency'

/** (item 1614) the till's float all told, as its chip's title says it (it stays in the drawer for change); item 1978, in the money shown */
const floatText = () => cashText(drawerTotal(floatOf()))

export function AppStage({ chatCore, viewCore, moneyCore, shopCore, kitchenCore, tastingPart, panelsPart, guidePart, dayLogPart, shopDayPart, staffPart, guestsPart, ownerTillPart, menuPart, chefPart, chatLogPart, skyPart, stagePart }: { chatCore: ChatCore; viewCore: ViewCore; moneyCore: MoneyCore; shopCore: ShopCore; kitchenCore: KitchenCore; tastingPart: TastingPart; panelsPart: PanelsPart; guidePart: GuidePart; dayLogPart: DayLogPart; shopDayPart: ShopDayPart; staffPart: StaffPart; guestsPart: GuestsPart; ownerTillPart: OwnerTillPart; menuPart: MenuPart; chefPart: ChefPart; chatLogPart: ChatLogPart; skyPart: SkyPart; stagePart: StagePart }) {
  const { chat, lang, notice, say } = chatCore
  const { goView, office, ownerOut, setOffice, setViewMenu, showRating, tillOpen, view, viewMenu } = viewCore
  const { cash, entriesOf, ledger, menuBy, setMenuBy } = moneyCore
  const { ai, auto, hired, hiredOf, hoursToday, setAuto, setHired, shopRating, shopReviews, staffOf } = shopCore
  const { active, dish, setActive } = kitchenCore
  const { kcal, lastTry, notes, rating } = tastingPart
  const { editOn, hand, showFire, showFull } = panelsPart
  const { replayGuide } = guidePart
  const { dayLog } = dayLogPart
  const { clockDay, lateNow } = shopDayPart
  const vigor = useSpecial((s) => s.kept.vigor), special = useSpecial((s) => s.kept.up)
  const owed = useOwed()
  const { atmosNow, bossFatigue, changePay, gift, giveMeal, giveTrip, hire, lodge, lodgerCount, mealDay, tripDay, pairs, ties, payOf, praise, rollApplicants, rolls, setStaffPop, stay, three, hearts } = staffPart
  const { closeRating, onBuyReviews, openRating, reviewPop, toggleRating } = guestsPart
  const { ignite, openLedger, opened, owner, setAsking, setSpotOn, tillSum, toggleTill } = ownerTillPart
  const { menuByRef } = menuPart
  const { chefChat, chefName, onChefCard, outFor, talkBy } = chefPart
  const { chatEl, onChatScroll } = chatLogPart
  const { theme } = skyPart
  const { addCharcoal, stageRef } = stagePart
  // (item 1224: a staff member's request in the day's log: its button opens the office on the tab it's answered on (its opening heard, or the
  // tab's turning if it's open), their card brought into view and lit (ui/kit/officeFocus); answered, the button says so)
  const mine = hired[dish.id]
  const askLinked = useCallback((l: AskLink) => { if (office) tabSound(); setOffice(askTab(l.ask)); focusOffice(l) }, [office, setOffice])
  // (item 1960: two at odds, while the owner may still sit them down today; the two after him, while they're waiting for his answer)
  const today = dutyDay(ai)
  const askWaiting = useCallback((l: AskLink) => askOpen(l, mine?.[l.staff], { row: (a, b) => mayTalk(ties[pairKey(a, b)], today), three: three?.x === OWNER && three.k === 3 }), [mine, ties, three, today])
  // (the menu's own changes, from the kitchen's list of its dishes: its sets, a price, 上架, 下架; item 1917, the owner's 「營業期間，上架與下架及改價位是不允的」: with the shop shut only,
  // game/kitchen/menuEdit)
  const menuPut = (shop: string, change: (menu: Entry[]) => Entry[]) => setMenuBy((m) => {
    const cur = m[shop] ?? [], next = menuChanged(cur, SHOP.open, change)
    return next === cur ? m : { ...m, [shop]: next }
  })
  const menuOps = {
    open: ai,
    onPublish: (e: Entry) => {
      const takes = (cur: Entry[]) => cur.length < MENU_MAX && !cur.some((x) => x.key === e.key)
      // (put on the menu: stamped on, heard (item 320))
      if (!ai && takes(menuBy[e.shop] ?? [])) stampSound()
      menuPut(e.shop, (cur) => (takes(cur) ? entriesBySection([...cur, e]) : cur))
    },
    onUnpublish: (key: string) => menuPut(dish.id, (cur) => cur.filter((x) => x.key !== key)),
    // (item 1858: the player's own from then on, the auto-run leaves it be)
    onReprice: (key: string, price: number) => menuPut(dish.id, (cur) => cur.map((x) => (x.key === key ? { ...x, price, own: true, auto: undefined } : x))),
  }
  return (
    <>
<div className="stage" ref={stageRef}>
        <Brand night={theme === 'dark'} late={lateNow} lang={lang} shop={dish.id} dark={!opened[dish.id]} ignite={ignite}
          onClick={editOn ? undefined : toggleRating} />
        {/* (the shop's rating, from its sign (the owner's): every customer's satisfaction made into its stars; a drawer out from the left, kept
            drawn so it slides back in as it slid out; starting the game over its third tab (item 1610, the owner's 「另起爐灶遷移進去」: item
            1588's button beside the sign moved in there)) */}
        {!editOn && <Suspense fallback={null}><Reputation open={showRating} lang={lang} rating={shopRating} visits={shopReviews} today={clockDay} cash={cash} onBuy={onBuyReviews} onClose={closeRating} /></Suspense>}
        {!editOn && !showRating && <ReviewPop pop={reviewPop} lang={lang} onOpen={openRating} />}
        {/* (the fire is the grill's own (research, at the grill's view); how full is the owner's own, on his view: the rest of the time they're
            out of the way, and the buttons under them move up into the room left) */}
        {showFire && <FireControl onAdd={() => addCharcoal(COAL_BRIDGE.place ? COAL_BRIDGE.place() : undefined)} lang={lang} byHand={hand} />}
        {showFull && <Fullness kcal={kcal} full={FULL_KCAL} lang={lang} rating={rating.n ? rating.sum / rating.n : null} lastTry={lastTry} />}
        {/* (item 748: in his view, how to walk him: the keys; item 1950: from behind him by the picture, pushed in to his own eyes by where he
            faces: which of the two, app/bossView says on the page, styles/stage-controls shows, a while each) */}
        {showFull && !editOn && (
          <div className="boss-keys" aria-label={tl(lang, '操作', '操作', 'Keys')}>
            <div className="boss-keys-set is-behind">
              <div className="boss-keys-row">
                <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><span>{tl(lang, '走動', '歩く', 'walk')}</span>
                <kbd className="wide">{tl(lang, '空白', 'スペース', 'Space')}</kbd><span>{tl(lang, '跳', 'ジャンプ', 'jump')}</span>
              </div>
              <div className="boss-keys-row">
                <kbd className="wide">{tl(lang, '拖曳', 'ドラッグ', 'Drag')}</kbd><span>{tl(lang, '繞著看', '見回す', 'look round')}</span>
                <kbd className="wide">{tl(lang, '滾輪', 'ホイール', 'Wheel')}</kbd><span>{tl(lang, '遠近', '遠近', 'nearer, further')}</span>
              </div>
            </div>
            <div className="boss-keys-set is-eyes">
              <div className="boss-keys-row">
                <kbd>W</kbd><kbd>S</kbd><span>{tl(lang, '前進後退', '前後に歩く', 'walk')}</span>
                <kbd>A</kbd><kbd>D</kbd><span>{tl(lang, '轉身', '向きを変える', 'turn')}</span>
              </div>
              <div className="boss-keys-row">
                <kbd className="wide">{tl(lang, '空白', 'スペース', 'Space')}</kbd><span>{tl(lang, '跳', 'ジャンプ', 'jump')}</span>
                <kbd className="wide">{tl(lang, '滾輪', 'ホイール', 'Wheel')}</kbd><span>{tl(lang, '退到背後', '後ろへ下がる', 'back behind him')}</span>
              </div>
            </div>
          </div>
        )}
        {/* (on a wide screen 經營 and 自動營運 are round buttons in the row top right, and the cash stands on its own here, where 經營 was:
            a click on it opens the books) */}
        {/* (and a click again shuts it, whichever of its pages is open (the owner's)) */}
        {/* (the full house's stamp, come down over the room and gone (item 209); item 1775, a buff's as it comes on too: one at a time,
            ui/hud/StampCard) */}
        <StampCards lang={lang} />
        {/* (counting up as money comes in, what came in floating out of it: item 209) */}
        {/* (item 1614, the owner's 「老闆說營業額還不錯，但財務是赤字」: the two side by side read as one sum, the till's 17,557 against the cash's
            -10,948, the float in it, kept in the drawer for change: each says what it holds and what it leaves out) */}
        <CashChip cash={cash} held={owed ? deliverySays(lang).held(money(owed)) : undefined} open={!!office} onClick={openLedger} lang={lang}
          title={tl(lang, '現金（不含收銀機裡的錢；點一下看帳簿，再點一下關上）', '現金（レジの中のお金は含まない。クリックで帳簿、もう一度で閉じる）', "Cash (not counting the till's; click for the ledger, again to close it)")}
          tillRead={tillSum} tillOpen={tillOpen} onTill={toggleTill}
          tillTitle={tl(lang, `收銀機裡的錢，含找零 ${floatText()}（點一下打開收銀機；取出來或老闆收店時收起來，才算進現金）`,
            `レジの中のお金、釣り銭 ${floatText()} を含む（クリックでレジを開く。取り出すか、閉店後に店主が回収すると現金に入る）`,
            `The money in the till, ${floatText()} of it change (click to open it; it's cash once taken out, or taken up by the owner after closing)`)} />
        <button type="button" className="office-toggle" onClick={() => setOffice((o) => (o ? null : 'book'))} aria-expanded={!!office}
          aria-label={tl(lang, '經營', '経営', 'Office')} title={tl(lang, '經營（廚房・人事・帳簿）', '開発ノート・人事・帳簿', 'Office (kitchen · staff · ledger)')}>
          <svg className="office-icon" viewBox="0 0 28 28" aria-hidden="true">
            {/* the shop front: a tiled eave, a noren split in three with the shop's mark, a lantern at the side */}
            <path d="M3 10.5 14 4l11 6.5z" fill="#3b2a20" />
            <path d="M4.5 10.5h19" stroke="#c79a5a" strokeWidth="1.2" />
            <rect x="5.5" y="11" width="17" height="13" rx="1" fill="#efe2c8" stroke="#3b2a20" strokeWidth="1.1" />
            <path d="M6.5 11.6h15v6.4c-1.3.6-2.6.6-3.75 0-1.3.6-2.6.6-3.75 0-1.3.6-2.6.6-3.75 0-1.3.6-2.6.6-3.75 0z" fill="#c4442f" />
            <path d="M10.25 11.6v6.6M14 11.6v6.6M17.75 11.6v6.6" stroke="#8f2a20" strokeWidth=".7" />
            <circle cx="14" cy="14.4" r="1.6" fill="none" stroke="#fbf3e4" strokeWidth=".9" />
            <rect x="11.5" y="19.5" width="5" height="4.5" fill="#5a3a26" />
            <ellipse cx="24.6" cy="15" rx="1.6" ry="2.2" fill="#f2b84b" stroke="#3b2a20" strokeWidth=".7" />
          </svg><em>{tl(lang, '經營', '経営', 'Office')}</em><b className="money">{money(cash)}</b>
        </button>
        <button type="button" className={`auto-toggle${auto ? ' is-on' : ''}`} aria-pressed={auto} title={UI[lang].autoLabel} aria-label={UI[lang].auto}
          onClick={() => {
            setAuto((v) => !v)
            say(auto ? UI[lang].autoOff : UI[lang].autoOn)
          }}>
          {/* (item 1610: a ring going round with a play in it, the lamp at its rim; the 自 that was under it taken off (item 1644, the owner's 「紅框內的字或圖拿掉」): the pointer's tip and the screen reader say what it is) */}
          <span className="auto-lamp" aria-hidden="true" /><Glyph id="autoplay" size={22} />
          <span className="auto-long">{UI[lang].auto}</span>
        </button>
        {/* (the drinks' stock, opened from the back stock by the fridges) */}
        {office && (<Suspense fallback={null}>
          <Office dish={dish} lang={lang} cash={cash} owner={owner ?? ''} onClose={() => setOffice(null)}
            tab={office} onTab={setOffice}
            ledger={(
              <>
                <p className="ledger-cash"><span>{tl(lang, '現金', '現金', 'Cash')}</span><b className="money">{money(cash)}</b></p>
                <p><span>{tl(lang, '開業費用', '開業費', 'Opening cost')}</span><b className="money">−{moneyFigure(ledger.setup ?? 0)}</b></p>
                <p><span>{tl(lang, '採買支出', '仕入れ', 'Purchasing')}</span><b className="money">−{moneyFigure(ledger.bought)}</b></p>
                {/* (item 2032: of it, what the owner paid at the market himself) */}
                {!!ledger.market && <p className="ledger-of"><span>{tl(lang, '其中市集採買', 'うち市場', 'At the market')}</span><b className="money">−{moneyFigure(ledger.market)}</b></p>}
                <p><span>{tl(lang, '收銀機取款', 'レジから取り出し', 'Taken from till')}</span><b className="money">+{moneyFigure(ledger.till ?? 0)}</b></p>
                {/* (and what's in its drawer, the float and the cash customers' bills, not in the cash till it's taken out (item 195)) */}
                <p><span>{tl(lang, '收銀機裡（還沒取出）', 'レジの中（未回収）', 'In the till, not taken')}</span>
                  <b className="money">{cashFigure(drawerTotal(TILL_CASH.drawer))}</b></p>
                {/* (the shrine's offerings while they were paid for in cash; a bottle of the shop's own since item 2027, so only in books from before it) */}
                {(ledger.offering ?? 0) > 0 && <p><span>{tl(lang, '供品費用', 'お供え', 'Offerings')}</span><b className="money">−{moneyFigure(ledger.offering ?? 0)}</b></p>}
                <p><span>{tl(lang, '宣傳費（買評價）', '宣伝費（クチコミ）', 'Promotion (reviews)')}</span><b className="money">−{moneyFigure(ledger.promo ?? 0)}</b></p>
                {/* (item 696: what's gone on gifts for the staff; item 1679, their dinners out and trips with it) */}
                <p><span>{tl(lang, '員工福利', '福利厚生', 'Staff perks')}</span><b className="money">−{moneyFigure(ledger.gift ?? 0)}</b></p>
                {/* (and the rent, the delivery platform's cut and the card company's fee (item 210: a shop in Osaka)) */}
                {([['revenue', ledger.revenue], ['foodCost', -ledger.food], ['fuel', -ledger.fuel], ['bedSalt', -(ledger.salt ?? 0)], ['utility', -(ledger.utility ?? 0)], ['wage', -ledger.wage],
                  ['rent', -(ledger.rent ?? 0)], ['platform', -(ledger.platform ?? 0)], ['cardFee', -(ledger.cardFee ?? 0)]] as const)
                  .map(([k, v]) => (
                    <p key={k}><span>{UI[lang][k]}</span><b className="money">{v < 0 ? '−' : ''}{(k === 'fuel' || k === 'utility' || k === 'cardFee' ? fineFigure : moneyFigure)(Math.abs(v))}</b></p>
                  ))}
                {(() => {
                  // (as the day's sheet reckons it (game/daySummary): the rent and the fees out of it, and the reviews bought and the offerings)
                  const profit = ledger.revenue - ledger.food - ledger.fuel - (ledger.salt ?? 0) - ledger.wage - (ledger.utility ?? 0) - (ledger.rent ?? 0) - (ledger.platform ?? 0)
                    - (ledger.cardFee ?? 0) - (ledger.promo ?? 0) - (ledger.offering ?? 0) - (ledger.gift ?? 0)
                  return (
                    <>
                      <p className={`ledger-profit${profit < 0 ? ' is-loss' : ''}`}><span>{UI[lang].profit}</span>
                        <b className={profit < 0 ? '' : 'money'}>{profit < 0 ? '−' : ''}{money(Math.abs(profit))}</b></p>
                      <p className="ledger-margin"><span>{UI[lang].margin}</span>
                        <b>{ledger.revenue > 0 ? `${((profit / ledger.revenue) * 100).toFixed(1)}%` : '—'}</b></p>
                      {/* (the wages over the takings (人件費率, item 210): what a shop's run on, beside the food's) */}
                      <p className="ledger-margin"><span>{UI[lang].labour}</span>
                        <b>{ledger.revenue > 0 ? `${((ledger.wage / ledger.revenue) * 100).toFixed(1)}%` : '—'}</b></p>
                      {/* each day's closing sheet, gathered into the books (the owner's), the latest first */}
                      {dayLog.length > 0 && (
                        <section className="ledger-days">
                          <h4>{tl(lang, '每日結算', '日ごとの締め', 'Day by day')}</h4>
                          <div className="ledger-days-scroll"><table>
                            <thead><tr><th>{tl(lang, '天', '日', 'Day')}</th><th>{tl(lang, '營業時間', '営業時間', 'Hours')}</th><th>{tl(lang, '營業額', '売上', 'Takings')}</th><th>{UI[lang].profit}</th><th>{UI[lang].labour}</th><th>{tl(lang, '加班費', '残業代', 'Overtime')}</th><th>{tl(lang, '來客', '来客', 'Guests')}</th><th aria-label={tl(lang, '星數', '星', 'Stars')}><StarIcon size={12} /></th></tr></thead>
                            <tbody>
                              {[...dayLog].reverse().map((d) => (
                                <tr key={d.day} title={d.best ? `${tl(lang, '最暢銷', '一番人気', 'Best seller')}${lang === 'en' ? ': ' : '：'}${(() => { const e = Object.values(menuByRef.current).flat().find((x) => x.key === d.best!.key); return e ? nameIn(lang, e) : specialNames(d.best.key)?.[lang] ?? d.best.key })()} ×${d.best.n}` : undefined}>
                                  <td>{tl(lang, `第 ${d.day} 天`, `${d.day} 日目`, `${d.day}`)}</td>
                                  {/* (when it opened and shut, the shutting red when it was past the hours' end, how late on pointing) */}
                                  <td className={d.late ? 'is-loss' : undefined} title={d.late ? tl(lang, `晚 ${Math.floor(d.late / 60)} 小時 ${d.late % 60} 分收店`, `${Math.floor(d.late / 60)}時間${d.late % 60}分遅れて閉店`, `Shut ${Math.floor(d.late / 60)} h ${d.late % 60} min late`) : undefined}>
                                    {d.open && d.close ? `${d.open}–${d.close}` : '—'}</td>
                                  <td>{moneyFigure(d.revenue)}</td>
                                  <td className={d.profit < 0 ? 'is-loss' : 'is-gain'}>{d.profit < 0 ? '−' : ''}{moneyFigure(Math.abs(d.profit))}</td>
                                  <td>{d.wage !== undefined && d.revenue > 0 ? `${Math.round((d.wage / d.revenue) * 100)}%` : '—'}</td>
                                  <td className={d.overtime ? 'is-loss' : undefined}>{d.overtime ? moneyFigure(d.overtime) : '—'}</td>
                                  <td>{d.guests}</td>
                                  <td>{d.stars === null ? '—' : d.stars.toFixed(1)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table></div>
                        </section>
                      )}
                    </>
                  )
                })()}
              </>
            )}
            book={(
              <Notebook dish={dish} lang={lang} notes={notes} entries={entriesOf(dish.id)} special={special}
                partCost={(p) => partCost(dish, p, riceNow())} putAt={(p) => menuPrice(dish, p, riceNow())}
                chef={chefName(dish)}
                talk={talkBy[dish.id] ?? []} onTalk={(text) => chefChat(dish, text)} onCard={(id, act) => onChefCard(dish, id, act)} outFor={(id) => outFor(dish, id)} {...menuOps} />
            )}
            rota={{ night: rotaDay(ai), days: dayLog, auto, onDuty: (id, day, duty) => setHired((h) => ({ ...h, [dish.id]: { ...(h[dish.id] ?? {}), [id]: ownDuty(h[dish.id][id], day, duty, rotaDay(ai)) } })),
              onPlan: () => setHired((h) => ({ ...h, [dish.id]: weekPlanned(h[dish.id] ?? {}, handsOf(CANDIDATES[dish.id] ?? [], h[dish.id] ?? {}), dayLog, rotaDay(ai), (d) => weatherOf(d).sky, { open: !!ai }) })),
              onCopy: () => setHired((h) => ({ ...h, [dish.id]: nightCopied(h[dish.id] ?? {}, rotaDay(ai)) })) }}
            onReset={askStartOver}
            hired={hired[dish.id] ?? {}}
            rollsLeft={rolls.left} onRoll={rollApplicants}
            onHire={(w, lodged) => hire(dish.id, [w], lodged)}
            today={dutyDay(ai)}
            onSwap={(w, out) => setHired((h) => {
              const { [out.id]: was, ...rest } = h[dish.id] ?? {}
              return { ...h, [dish.id]: { ...rest, [w.id]: { fatigue: 0, shift: was?.shift, week: was?.week, own: was?.own } } }
            })}
            shopOpen={ai}
            pairs={pairs} ties={ties} three={three} onTalkTo={hearts.talkTo} onChoose={hearts.chooseThree} atmos={atmosNow} mealWait={outingWait(mealDay, dutyDay(ai), MEAL_EVERY)} mealCost={MEAL_COST * staffOf(dish.id).length}
            tripWait={outingWait(tripDay, dutyDay(ai), TRIP_EVERY)} tripCost={TRIP_COST * hiredOf(dish.id).length} onTrip={() => giveTrip(dish.id)}
            onPraise={(w) => praise(dish.id, w)} onMeal={() => giveMeal(dish.id)}
            praiseOk={(w) => canPraise(hoursToday(w.id), hired[dish.id]?.[w.id]?.praised === dutyDay(ai))} hoursOf={(w) => hoursToday(w.id)}
            bossFatigue={bossFatigue} vigor={vigor}
            onCard={(id, x, y, by) => setStaffPop({ id, x, y, by, sheet: true })}
            payOf={(w) => payOf(dish.id, w)} marketOf={(w) => wageOf(w.role, w)} onPay={(w, dir) => changePay(dish.id, w, dir)}
            lodgers={lodgerCount(dish.id)} onLodge={(w, act) => lodge(dish.id, w, act)}
            onGift={(w, g) => gift(dish.id, w, g)} onStay={(w, act) => stay(dish.id, w, act)}
            onFire={(w) => setHired((h) => {
              const mine = { ...(h[dish.id] ?? {}) }
              delete mine[w.id]
              return { ...h, [dish.id]: mine }
            })} />
        </Suspense>)}
        {chat.length > 0 && (
          // (the day's log, as an online game's chat window (the owner's): the newest at the foot, older ones up it fading, the wheel to read
          // back; held at the newest unless it's been scrolled up to read)
          // (not dragged about, and not in the way (the owner's, 2026-11-10: it took the pointer over the room's corner, so a drag there moved
          // it instead of turning the view or carrying a customer): the pointer goes through it to the room; the wheel over it reads back)
          <ChatLog chat={chat} lang={lang} listRef={chatEl} onScroll={onChatScroll} onLink={askLinked} open={askWaiting} />
        )}
        <DishSwitcher dishes={DISHES} index={active} onChange={setActive} lang={lang} />
        <button type="button" className={`view-reset${viewMenu ? ' is-open' : ''}`} onClick={() => setViewMenu((o) => !o)}
          aria-label={UI[lang].resetView} title={UI[lang].resetView} aria-expanded={viewMenu}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3.2" /><circle cx="12" cy="12" r="1" fill="currentColor" /></svg>
        </button>
        {/* the game's guide (item 388): the fish beside the eye, its booklet; the first day's guide shown again from it */}
        <GameGuide lang={lang} onReplay={replayGuide} />
        {/* the view's name a moment at the foot of the screen as the camera's changed to it */}
        <ViewToast view={view} lang={lang} quiet={editOn} saidK={ownerOut.k} said={scooterSays(lang).out(ownerOut.back)} />
        {/* the views: the grill's own, the whole shop, and each part of it (data/views); the one chosen again glides back to it */}
        {viewMenu && (
          <ul className="view-menu" role="menu">
            {VIEW_SPOTS.map((v, i) => !v.aside && (
              <li key={v.id}>
                <button type="button" role="menuitemradio" aria-checked={view === v.id} className={view === v.id ? 'is-on' : ''}
                  onClick={() => goView(v.id)} title={v.about[lang]}>
                  <i>{viewKey(i)}</i>{viewName(v, lang)}
                </button>
              </li>
            ))}
          </ul>
        )}
        {owner !== null && !opened[dish.id] && (
          // not open yet: the whole shop is greyed out (see .is-unopened) until its sign is clicked and paid for
          <button type="button" className="unopened-hint" onClick={() => setAsking(true)}
            onPointerEnter={() => setSpotOn(true)} onPointerLeave={() => setSpotOn(false)}
            onFocus={() => setSpotOn(true)} onBlur={() => setSpotOn(false)}>
            {/* (item 1610: the shop's lantern over its word, as on the round sign that opens it each night) */}
            <Glyph id="lantern" size={34} />
            <b>{tl(lang, '開業', '開業する', 'Open the shop')}</b>
            <small>{`「${nameIn(lang, dish)}」・${money(SHOP_COST)}`}</small>
          </button>
        )}
        <p className={`notice${notice ? ' is-shown' : ''}`} role="status" aria-live="polite">{notice}</p>
        <PullRefresh lang={lang} />
      </div>
    </>
  )
}
