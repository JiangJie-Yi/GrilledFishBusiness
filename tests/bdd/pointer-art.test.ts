// The two pointers of the game's own that were kept (items 1805, 1806): what they look like, and where they're put up.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { expect } from 'vitest'
import { LENS_CURSOR, LENS_SVG, TALK_CURSOR, TALK_SVG } from '@/scene/interact/pointerArt'
import { HOVER } from '@/scene/interact/hoverGlow'
import { handOver, hintCursor, lensOver, POINTER_HINT } from '@/shops/grill/bar'
import { feature, scenario } from './bdd'

const SRC = join(__dirname, '../../src')
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []))
const usedIn = (word: RegExp) => files(SRC).filter((f) => word.test(readFileSync(f, 'utf8'))).map((f) => relative(SRC, f).replace(/\\/g, '/')).sort()

feature('留下來的兩支游標：放大鏡與對話', () => {
  scenario('放大鏡只出現在點得開、可以細看或尋寶的東西上', ({ given, then, and }) => {
    given('整個專案的程式', (w) => { w.at = usedIn(/\b(LENS_CURSOR|lensOver)\b/) })
    then('只有招財貓台的拉門與裡面的寶箱、收銀機底下的兩本書、頭盔木櫃、小貓的紙箱用它', (w) => {
      expect(w.at).toEqual([
        'scene/interact/pointerArt.ts', 'shops/grill/bar.ts',
        'shops/grill/dining/staffDoor.tsx',
        'shops/grill/guestbar/catBox.tsx', 'shops/grill/guestbar/catHoard.tsx',
        'shops/grill/till/RedBook3D.tsx', 'shops/grill/till/TillBoxes.tsx',
      ])
    })
    and('招財貓台的拉門跟裡面的寶箱用同一支（拉門數著 POINTER_HINT.lens）', () => {
      expect(usedIn(/POINTER_HINT\.lens/)).toEqual(['shops/grill/bar.ts', 'shops/grill/guestbar/genkan.tsx'])
    })
  })
  scenario('放大鏡離開書本就收起來，不會留在別的東西上（第 1887 項：垃圾桶上看到放大鏡）', ({ given, when, then, and }) => {
    const e = () => ({ stopPropagation: () => {}, nativeEvent: { target: null } as unknown as Event })
    given('滑鼠指著一本書，是放大鏡', () => {
      POINTER_HINT.hand = 0; POINTER_HINT.lens = 0
      lensOver.onPointerOver(e())
      expect(hintCursor()).toBe(LENS_CURSOR)
    })
    when('這時按 G 進編輯模式，滑鼠離開那本書，再回到遊戲', () => { HOVER.paused = true; lensOver.onPointerOut(e()); HOVER.paused = false })
    then('空的地方是一般箭頭', () => { expect(hintCursor()).toBe('') })
    and('指到垃圾桶這類點得到的東西是手指', () => { handOver.onPointerOver(e()); expect(hintCursor()).toBe('pointer'); handOver.onPointerOut(e()); expect(hintCursor()).toBe('') })
    and('就算上一個沒收乾淨，指到下一個能點的也是手指', () => { POINTER_HINT.lens = 1; handOver.onPointerOver(e()); expect(hintCursor()).toBe('pointer'); handOver.onPointerOut(e()) })
  })
  scenario('對話的游標只出現在點了會跟你說話的員工身上', ({ given, then, and }) => {
    given('整個專案的程式', (w) => { w.at = usedIn(/\bTALK_CURSOR\b/) })
    then('只有員工用它，客人、老闆、貓都沒有', (w) => { expect(w.at).toEqual(['scene/interact/pointerArt.ts', 'scene/people/StaffFigure.tsx']) })
    and('睡在宿舍的員工不出游標（只看得到名字）', () => {
      expect(readFileSync(join(SRC, 'scene/people/StaffFigure.tsx'), 'utf8')).toContain('asleep ? null : TALK_CURSOR')
    })
  })
  scenario('兩支都是乾淨的墨線圖，沒有白邊，瀏覽器不收圖時是手指', ({ given, then, and }) => {
    given('兩支游標的圖', (w) => { w.art = [LENS_SVG, TALK_SVG]; w.css = [LENS_CURSOR, TALK_CURSOR] })
    then('最外圈是 2 個單位的墨線，32 像素大', (w) => {
      for (const a of w.art as string[]) {
        expect(a).toContain('width="32" height="32"')
        expect(a).toMatch(/fill="#[0-9a-f]{6}" stroke="#24160c" stroke-width="2"/)
      }
    })
    and('每一筆淺色的線都比 2 個單位細或一樣，畫在圖裡面，不繞外圈', (w) => {
      for (const a of w.art as string[]) for (const m of a.matchAll(/stroke="(#[0-9a-f]{6})" stroke-width="([\d.]+)"/g)) if (m[1] !== '#24160c' && m[1] !== '#b27b45') expect(+m[2]).toBeLessThanOrEqual(2)
    })
    and('放大鏡的熱點在鏡片正中間，對話的在尾巴的尖端，都接著 pointer', (w) => {
      const [lens, talk] = w.css as string[]
      expect(lens.endsWith(' 13 13, pointer')).toBe(true)
      expect(talk.endsWith(' 3 3, pointer')).toBe(true)
    })
  })
})
