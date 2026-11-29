import { lazy, memo } from 'react'

/**
 * The panels the game page doesn't need to draw its first picture (item 800, the owner's 「我要怎讓自己的遊戲適合各大平台遊玩，自身硬體無需
 * 過多負擔」): the menu board with its food pictures, the shop's rating with its reviewers' faces, the office, the stock and the day's summary,
 * and the editor's own (the character viewer, the shop editor's frame), each in a chunk of its own, out of the main one the page has to
 * fetch, read and run before it can show anything. The game's are fetched as soon as the page is up (`fetchPanels`), long before the shop
 * opens or one of them is opened, so none of them comes late; the editor's only when the editor does.
 */
const menu = () => import('@/ui/panels/Menu')
const rating = () => import('@/ui/panels/Reputation')
const office = () => import('@/ui/panels/Office')
const stock = () => import('@/shops/grill/stock/StockPanel')
const summary = () => import('@/ui/screens/DaySummary')

// (the menu board drawn again only when what it's handed has, as before (item 804))
export const MenuM = lazy(() => menu().then((m) => ({ default: memo(m.Menu) })))
export const Reputation = lazy(() => rating().then((m) => ({ default: m.Reputation })))
export const Office = lazy(() => office().then((m) => ({ default: m.Office })))
export const StockPanel = lazy(() => stock().then((m) => ({ default: m.StockPanel })))
export const DaySummary = lazy(() => summary().then((m) => ({ default: m.DaySummary })))
export const CharacterViewer = lazy(() => import('@/shops/grill/editor/CharacterViewer').then((m) => ({ default: m.CharacterViewer })))
export const EditorShell = lazy(() => import('@/shops/grill/editor/EditorShell').then((m) => ({ default: m.EditorShell })))

/** the game's panels fetched ahead, once the page is up (a fetch already made is the same one) */
export function fetchPanels() {
  for (const f of [menu, rating, office, stock, summary]) void f()
}
