import { useGLTF } from '@react-three/drei'
import { OUTFIT_KEY, readOutfit, setOutfit } from '@/game/staff/bossOutfit'
import { QUALITY } from '@/scene/render/quality'
import { PhoneClosed } from '@/ui/screens/PhoneClosed'
import { DISHES } from '@/data/menu'
import { RARE_FISH } from '@/app/dishes'
import { getClock, setClock } from '@/ui/kit/clockStore'
import { useChatCore } from '@/app/core/chat'
import { useViewCore } from '@/app/core/view'
import { useMoneyCore } from '@/app/core/money'
import { useShopCore } from '@/app/core/shop'
import { useKitchenCore } from '@/app/core/kitchen'
import { useTasting } from '@/app/domains/tasting'
import { usePanels } from '@/app/domains/panels'
import { useGuide } from '@/app/domains/guide'
import { useDayLog } from '@/app/domains/dayLog'
import { useShopDay } from '@/app/domains/shopDay'
import { useStaff } from '@/app/domains/staff'
import { useGuests } from '@/app/domains/guests'
import { useStock } from '@/app/domains/stock'
import { useSupply } from '@/app/domains/supply'
import { useMarket } from '@/app/domains/market'
import { useOwnerTill } from '@/app/domains/ownerTill'
import { useMenuEntries } from '@/app/domains/menu'
import { useChef } from '@/app/domains/chef'
import { useChatLog } from '@/app/domains/chatLog'
import { useTreasures } from '@/app/domains/treasures'
import { useWallFame } from '@/app/domains/wallFame'
import { useSkyTheme } from '@/app/domains/sky'
import { useNavigation } from '@/app/domains/navigation'
import { useDevice } from '@/app/domains/device'
import { useStage } from '@/app/domains/stage'
import { usePrep } from '@/app/domains/prep'
import { useShopSim } from '@/app/domains/shopSim'
import { useAutoPilot } from '@/app/domains/autoPilot'
import { useOrders } from '@/app/domains/orders'
import { useBoard } from '@/app/domains/board'
import { AppCanvas } from '@/app/screen/AppCanvas'
import { AppStage } from '@/app/screen/AppStage'
import { AppDialogs } from '@/app/screen/AppDialogs'
import { AppHud } from '@/app/screen/AppHud'
import { AppOverlays } from '@/app/screen/AppOverlays'
import { useCurrency } from '@/ui/kit/currency'
// (the owner's clothes as last chosen (item 376), on him before he's first drawn: kept across visits and a new game alike, his look, not the game's)
try { setOutfit(readOutfit(JSON.parse(localStorage.getItem(OUTFIT_KEY) ?? 'null'))) } catch { /* (storage blocked, or nothing kept: as he's made) */ }
// (dev: the game's clock in hand, to see a dusk or a dawn without waiting: __clock.set(17 * 60 + 59))
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __clock: { get: getClock, set: (minute: number, day?: number) => setClock({ day: day ?? getClock().day, minute }) } })

export default function App() {
  const chatCore = useChatCore()
  const viewCore = useViewCore()
  const moneyCore = useMoneyCore()
  const shopCore = useShopCore()
  const kitchenCore = useKitchenCore(chatCore, moneyCore, shopCore)
  const tastingPart = useTasting(chatCore)
  const panelsPart = usePanels(viewCore, shopCore, kitchenCore)
  const guidePart = useGuide(viewCore, panelsPart)
  const dayLogPart = useDayLog(viewCore, shopCore, panelsPart)
  const shopDayPart = useShopDay(chatCore, moneyCore, shopCore, kitchenCore, dayLogPart)
  const staffPart = useStaff(chatCore, moneyCore, shopCore, shopDayPart)
  const guestsPart = useGuests(chatCore, viewCore, moneyCore, shopCore)
  const stockPart = useStock(moneyCore, kitchenCore)
  useSupply(chatCore, moneyCore, kitchenCore)
  useMarket(chatCore, moneyCore, shopCore, kitchenCore, shopDayPart, staffPart, stockPart)
  const ownerTillPart = useOwnerTill(viewCore, moneyCore, shopCore, kitchenCore, tastingPart, panelsPart, shopDayPart, staffPart)
  const menuPart = useMenuEntries(moneyCore, shopCore, kitchenCore, stockPart)
  const chefPart = useChef(chatCore, moneyCore, shopCore, kitchenCore, tastingPart, guestsPart, stockPart)
  const chatLogPart = useChatLog(chatCore, moneyCore, shopCore, kitchenCore, guestsPart)
  // (before the device's: a day's treasure in the chest as its save's written)
  const treasuresPart = useTreasures(chatCore, moneyCore, shopCore, dayLogPart, staffPart, guestsPart)
  // (item 2034: and what's come to hang by the way in)
  const wallFamePart = useWallFame(chatCore, shopCore, dayLogPart, shopDayPart, staffPart, treasuresPart)
  const skyPart = useSkyTheme(chatCore, viewCore, shopCore, panelsPart, dayLogPart)
  const navigationPart = useNavigation(viewCore, guidePart)
  const devicePart = useDevice(chatCore, moneyCore, shopCore, kitchenCore, panelsPart, dayLogPart, staffPart, guestsPart, ownerTillPart, guidePart)
  const stagePart = useStage(chatCore, moneyCore, shopCore, kitchenCore, guestsPart, devicePart)
  const prepPart = usePrep(chatCore, moneyCore, shopCore, kitchenCore, staffPart)
  useShopSim(chatCore, moneyCore, shopCore, kitchenCore, shopDayPart, staffPart, guestsPart, ownerTillPart, chefPart, stagePart, prepPart)
  const autoPilotPart = useAutoPilot(chatCore, moneyCore, shopCore, kitchenCore, dayLogPart, shopDayPart, staffPart, guestsPart, stockPart, ownerTillPart, chefPart, stagePart)
  const ordersPart = useOrders(chatCore, moneyCore, kitchenCore, guestsPart, stockPart, ownerTillPart, menuPart)
  const boardPart = useBoard(moneyCore, shopCore, kitchenCore, panelsPart, guidePart, staffPart, chefPart, stagePart)
  const { lang } = chatCore
  const { office, toolsOpen } = viewCore
  const { ai } = shopCore
  const { dish } = kitchenCore
  const { editOn, fridgeOpen, hudRows } = panelsPart
  const { opened, owner, spotOn } = ownerTillPart
  const { menuFolded } = skyPart
  const { appRef, flatGrill } = stagePart
  // (item 1738: the currency the sums are shown in (ui/kit/currency): the panels, buttons and overlays drawn afresh in it as it's picked, the
  // 3D shop left as it is (what it says in sums is drawn as it's said, or redrawn by data/currency's onCurrency))
  const cur = useCurrency()
  // (what the five screen parts are handed: each takes out of it the hooks' results it shows, as App did)
  const parts = { chatCore, viewCore, moneyCore, shopCore, kitchenCore, tastingPart, panelsPart, guidePart, dayLogPart, shopDayPart, staffPart, guestsPart, stockPart, ownerTillPart, menuPart, chefPart, chatLogPart, treasuresPart, wallFamePart, skyPart, navigationPart, devicePart, stagePart, prepPart, autoPilotPart, ordersPart, boardPart }
  // (a phone: its card alone (PhoneClosed), the game going on unseen as it did; the shop's panels, buttons and boards laid out under the card
  // asked for every subset of the shop's lettering in both its weights, 2.3 MB of fonts, item 516)
  if (flatGrill) return <PhoneClosed lang={lang} />
  // (item 1833: the window made as small as a phone's with the shop in it: the same card, over the shop (game/device's shopView))
  const { covered } = devicePart
  return (
    <div inert={covered} className={`app${menuFolded || (owner !== null && !opened[dish.id]) ? ' menu-folded' : ''}${toolsOpen ? ' tools-open' : ''}${ai ? ' is-open-shop' : ''}${owner !== null && !opened[dish.id] ? ' is-unopened' : ''}${!opened[dish.id] ? ' is-hushed' : ''}${spotOn && !opened[dish.id] ? ' is-spotlit' : ''}${flatGrill ? ' is-flatgrill' : ''}${editOn ? ' is-editing' : ''}${!!dish.roast && !editOn ? ' has-fridge' : ''}${office || fridgeOpen ? ' is-docked' : ''} hud-rows-${hudRows}`} ref={appRef}>
      <AppCanvas {...parts} />
      <AppStage key={`stage-${cur}`} {...parts} />
      <AppDialogs key={`dialogs-${cur}`} {...parts} />
      <AppHud key={`hud-${cur}`} {...parts} />
      <AppOverlays key={`overlays-${cur}`} {...parts} />
      {covered && <PhoneClosed lang={lang} />}
    </div>
  )
}

// (a phone loads each dish when it's switched to, to keep memory down)
for (const d of QUALITY.allDishes ? DISHES : []) {
  useGLTF.preload(d.model)
}
useGLTF.preload(RARE_FISH.url)
