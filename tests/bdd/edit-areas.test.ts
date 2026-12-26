import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { VIEW_SPOTS } from '@/data/views'
import { AREA_OF, AREAS, inOrder, moves, ON_OTHERS } from '@/shops/grill/editor/areas'
import { getEdit } from '@/shops/grill/edit'

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.tsx$/.test(f) ? [p] : [] })
/** every piece the shop's source names outright as one that can be moved */
const named = () => [...new Set(files('src/shops/grill').flatMap((f) => [...readFileSync(f, 'utf-8').matchAll(/<(?:Movable|EditProxy|NotchStep)\s+id="([^"]+)"/g)].map((m) => m[1])))]

feature('編輯模式的分區清單（店主 12-24「G的編輯模式，記得圖層會有些變化要修正」，第 1923 項；第 156、218 項）', () => {
  scenario<{ ids: string[]; grouped: Set<string> }>('每一件擺設都有自己的區，新增的忘了分會被擋下來', ({ given, then, and }) => {
    given('店裡所有能搬動的擺設', (w) => {
      w.ids = named()
      w.grouped = new Set(Object.entries(getEdit().groups).filter(([k]) => !k.startsWith('grp-view-')).flatMap(([, g]) => g.members))
      expect(w.ids.length).toBeGreaterThan(100)
    })
    then('每件不是直接在某一區，就是在某個群組裡、或裝在別件上面', (w) => {
      const left = w.ids.filter((id) => id !== 'boss' && !AREA_OF[id] && !w.grouped.has(id) && !ON_OTHERS.includes(id))
      expect(left).toEqual([])
    })
    and('店裡的群組也都有區（吧台座椅橫跨整間店，自己一組）', () => {
      const left = Object.keys(getEdit().groups).filter((g) => !g.startsWith('grp-view-') && !AREA_OF[g] && g !== 'grp-stools')
      expect(left).toEqual([])
    })
    and('沒有一件同時在兩區，每一區都是真的有的視角', () => {
      const all = Object.values(AREAS).flat()
      expect(new Set(all).size).toBe(all.length)
      for (const v of Object.keys(AREAS)) expect(VIEW_SPOTS.some((s) => s.id === v)).toBe(true)
    })
  })
  scenario('照擺設現在站的地方分', ({ given, then, and }) => {
    given('店裡現在的擺法', () => {})
    then('門外的石燈籠、菜單看板、門前的植栽跟門面在同一區', () => { for (const id of ['stonelantern', 'menuboard', 'frontgarden', 'facade']) expect(AREA_OF[id]).toBe('genkan') })
    and('搬到後院的子母車、回收桶、廚餘桶，還有矮牆、路燈、酒箱在後院區（第 1976 項）', () => { for (const id of ['dumpster', 'recyclecart', 'fooddrum', 'yardwall', 'streetlamp', 'yardcrates', 'watermeter']) expect(AREA_OF[id]).toBe('yard') })
    and('倉庫裡的電視、掃具、抹布掛勾在倉庫區', () => { for (const id of ['storetv', 'sweepkit', 'clothhooks']) expect(AREA_OF[id]).toBe('store') })
    and('老闆左手邊的蔬菜、爐邊的炭袋在火烤灶台區', () => { for (const id of ['produce', 'vegcrate', 'vegcrate2', 'vegbasket', 'coalsack']) expect(AREA_OF[id]).toBe('grill') })
    and('神龕旁邊的員工門在小神龕區，圓窗下的招財貓台、頭盔在窗口區', () => { expect(AREA_OF.staffdoor).toBe('altar'); expect(AREA_OF['grp-doorcats']).toBe('window'); expect(AREA_OF['grp-kabuto']).toBe('window') })
  })
  scenario<{ out: ReturnType<typeof moves> }>('以前存過的清單自己跟上來，您親手搬過的不動', ({ given, when, then, and, but }) => {
    given('清單是舊的：員工門在流理台區、壁扇還沒有區；火爐在自己的區', () => {})
    when('打開編輯模式', (w) => { w.out = moves(['staffdoor', 'wallfan', 'hearthlamp'], { staffdoor: 'back', hearthlamp: 'grill' }, {}) })
    then('員工門搬到小神龕區', (w) => { expect(w.out).toContainEqual({ id: 'staffdoor', from: 'back', to: 'altar' }) })
    and('壁扇加進玄關區，本來就對的不動', (w) => { expect(w.out).toContainEqual({ id: 'wallfan', from: null, to: 'genkan' }); expect(w.out).toHaveLength(2) })
    but('之後您自己把員工門拖到別區，它就留在那裡', () => { expect(moves(['staffdoor'], { staffdoor: 'toilet' }, { ...AREA_OF })).toEqual([]) })
    and('總表改了那一件，才再搬一次', () => { expect(moves(['staffdoor'], { staffdoor: 'back' }, { ...AREA_OF, staffdoor: 'back' })).toEqual([{ id: 'staffdoor', from: 'back', to: 'altar' }]) })
  })
  scenario('清單照走過去的順序排', ({ given, then }) => {
    given('一區裡的擺設亂著排', () => {})
    then('照總表的順序，不認得的留在最後', () => { expect(inOrder(['bench', '我的東西', 'noren', 'facade'])).toEqual(['facade', 'noren', 'bench', '我的東西']) })
  })
})
