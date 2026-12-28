import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DISHES } from '@/data/menu'
import { beginHold, dabsInTurn, madeMeanwhile, routeOf, STATION_S, stationAt, stationStep, stationWaits, TRIAL_OFF_AT, tryScore } from '@/game/kitchen/trialRun'

const grill = DISHES[0]

feature('二廚真的下廚試做（第 2028 項）', () => {
  scenario('請他做一道，什麼時候開始', ({ then, and }) => {
    then('沒營業、他在店裡：馬上去拿料', () => { expect(beginHold({ open: false, here: true })).toBeNull() })
    and('他還沒上班、下班了、在二樓：上班就做', () => { expect(beginHold({ open: false, here: false })).toBe('in') })
    and('營業中不試做，收店後做', () => { expect(beginHold({ open: true, here: true })).toBe('shut'); expect(beginHold({ open: true, here: false })).toBe('shut') })
  })
  scenario('烤的上火，炸的、煎蛋、飯、湯、炭灰裡的地瓜在自己的檯子做', ({ then, and }) => {
    then('銀鱈、大蔥、麻糬、龍蝦上火', () => { for (const id of ['Gindara', 'NetMochi', 'IseEbi', 'Iwashi']) expect(routeOf(grill, id), id).toBe('fire') })
    and('炸雞、玉子燒、味噌湯、烤飯糰、地瓜不上火', () => { for (const id of ['Karaage', 'Tamagoyaki', 'MisoSoup', 'Onigiri', 'SweetPotato']) expect(routeOf(grill, id), id).toBe('station') })
    and('不上火的也一步一步來：拿料、切、煮、裝盤、端、嚐，做完才說分數', () => {
      const seen: string[] = []
      for (let t = 0; t < 60; t += 0.25) { const s = stationStep(t); if (s && seen.at(-1) !== s) seen.push(s) }
      expect(seen).toEqual(['fetch', 'cut', 'cook', 'plate', 'serve', 'taste'])
      expect(stationStep(60)).toBeNull()
      const all = STATION_S.reduce((n, [, s]) => n + s, 0)
      expect(all).toBeGreaterThanOrEqual(25); expect(all).toBeLessThanOrEqual(45)
    })
  })
  scenario('不上火的由三廚在爐台、炸鍋、作業台真的做', ({ then, and, but }) => {
    then('對話裡那一行跟著他：切、煮、起鍋裝盤、端過去、請老闆嚐', () => {
      const at: [string, number, string][] = [['toPrep', 1, 'cut'], ['prepCut', 3, 'cut'], ['toStation', 1, 'cook'], ['cookStation', 5, 'cook'], ['cookStation', 15, 'plate'], ['toTaste', 1, 'serve'], ['tasted', 2, 'taste']]
      for (const [phase, t, step] of at) expect(stationAt(phase, t, 16), phase).toBe(step)
    })
    and('他手上還有別的事：等他，最多一分鐘', () => { expect(stationWaits(40, true)).toBe(true); expect(stationWaits(61, true)).toBe(false) })
    but('沒有人能做：十幾秒後照鐘算完，不會一直卡著', () => { expect(stationWaits(10, false)).toBe(true); expect(stationWaits(15, false)).toBe(false) })
  })
  scenario('調味照它最好的時機上', ({ then, and }) => {
    then('鹽在上火前、味噌快好時、檸檬離火前，照先後', () => {
      expect(dabsInTurn(['lemon', 'miso', 'salt']).map((x) => x.k)).toEqual(['salt', 'miso', 'lemon'])
      expect(dabsInTurn(['salt'])[0].at).toBe(0)
      expect(dabsInTurn(['lemon'])[0].off).toBe(true)
    })
    and('全部上了才離火', () => { for (const k of ['salt', 'soy', 'miso', 'lemon', 'yuzu', 'shichimi', 'wasabi', 'milk', 'peanut'] as const) expect(dabsInTurn([k])[0].at, k).toBeLessThan(TRIAL_OFF_AT) })
  })
  scenario('分數看菜搭不搭、他的手藝，加一點運氣', ({ then, and }) => {
    then('手藝好的不會做壞太多', () => { expect(tryScore(90, 1, 0)).toBeGreaterThanOrEqual(90); expect(tryScore(90, 0.5, 0)).toBeLessThan(90) })
    and('都在 5 到 98 之間', () => { expect(tryScore(0, 0.3, 0)).toBe(5); expect(tryScore(100, 1, 1)).toBe(98) })
  })
  scenario('跳到下一個上班日', ({ then, and, but }) => {
    then('請他做的三道都做好了，卡片等著看', () => { expect(madeMeanwhile(600, 3, true)).toBe(3) })
    and('只跳一小時，做好一道，後面的接著做', () => { expect(madeMeanwhile(60, 3, true)).toBe(1) })
    and('平常一分一秒過的，一道都不跳過', () => { expect(madeMeanwhile(2, 3, true)).toBe(0) })
    but('跳到的時候他還沒上班，等他上班', () => { expect(madeMeanwhile(600, 3, false)).toBe(0) })
  })
})
