// 後院的紙箱回收區與遮雨棚、側邊的種菜區（第 2011 項，店主 2026-12-27：「增加紙箱回收區域然後把側邊的紙箱與種菜區對調，並且資源回收區有遮雨棚。」）
import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import type { Rect } from '@/game/world/groundLayout'
import { eavesOf, layFace, rainMap, squareAt } from '@/game/world/rainHit'
import { PAPER, SIDE_PLOT, SLAB_Y, YARD_ROOF, paperRects, roofOver } from '@/game/world/yard'
import { feature, scenario } from './bdd'
import { backyard } from './backyard.plan'

const plan = backyard()
const apart = (a: Rect, b: Rect) => Math.max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3])
const within = (a: Rect, b: Rect) => a[0] >= b[0] && a[1] >= b[1] && a[2] <= b[2] && a[3] <= b[3]
/** where they stand to tip a bin out, out from its front (staff/Boss.tsx's STAND_OFF, FOOD_OFF), and how high the stock keeper's umbrella goes */
const STAND = { bins: 0.375, food: 0.24 }, UMBRELLA = 1.36
/** the cats' line along the building's side, how far out from the plinth's foot, and how far either side of it they go (the front street's sideX, yardCats' STRIP) */
const CATS_LINE = 2.422 - 1.757, CATS_WIDE = 0.13

feature('後院的紙箱回收區與遮雨棚（第 2011 項）', () => {
  scenario('擺法與模型是同一份尺寸', ({ given, then, and }) => {
    let py = ''
    given('做模型的腳本', () => { py = readFileSync('blender/cardboardarea.py', 'utf8') })
    const nums = (line: RegExp) => (py.match(line)?.[0].match(/-?\d+\.\d+/g) ?? []).map(Number)
    then('紙板堆、大紙箱的位置與高度都對得上', () => {
      const [x0, x1, , front, top] = nums(/^PILE = .*$/m), den = nums(/^DEN = .*$/m)
      expect([x0, x1, front, top]).toEqual([PAPER.pile.x[0], PAPER.pile.x[1], PAPER.pile.z[0], PAPER.pile.top])
      expect(den).toEqual([PAPER.den.x[0], PAPER.den.x[1], PAPER.den.z[1], PAPER.den.z[0], PAPER.den.h, PAPER.den.t])
    })
    and('棚子的柱子、屋簷與斜度也是', () => {
      expect(nums(/^POSTS_X.*$/m)).toEqual([...YARD_ROOF.posts, ...YARD_ROOF.rows, YARD_ROOF.post])
      expect(nums(/^DRIP_Z.*$/m)).toEqual([YARD_ROOF.drip, YARD_ROOF.back, YARD_ROOF.y, YARD_ROOF.fall])
      expect(nums(/^ROOF_X.*$/m)).toEqual([...YARD_ROOF.x])
    })
  })

  scenario('棚子遮住整個回收區，誰都不擋', ({ given, then, and }) => {
    const roof = roofOver(plan), { pile, box, den, posts } = paperRects(plan), { dumpster, cart, drum } = plan.boxes
    given('照店面排好的後院', () => { expect(posts).toHaveLength(6) })
    then('資源回收桶、廚餘桶、紙板堆、紙箱都在棚子底下', () => { for (const r of [cart, drum, pile, box, den]) expect(within(r, roof), String(r)).toBe(true) })
    and('倒回收與廚餘的人站在棚子的屋簷底下，撐著傘也碰不到', () => {
      for (const z of [cart[1] - STAND.bins, drum[1] - STAND.food]) {
        // (at the bins he's out past its drip line; at the drum under it: the low edge is higher than his umbrella either way)
        expect(YARD_ROOF.y).toBeGreaterThan(UMBRELLA)
        expect(z).toBeLessThan(cart[1])
      }
    })
    and('子母車的蓋子往上掀，不在棚子底下；後門的台階也不在', () => {
      expect(apart(roof, dumpster)).toBeGreaterThan(-0.03)
      expect(apart(roof, [plan.steps.x[0], plan.steps.edges[plan.steps.edges.length - 1], plan.steps.x[1], plan.door.outside])).toBeGreaterThan(0.3)
    })
    and('柱子站在桶子之間的空隙，離每樣東西都有縫，也不佔走道', () => {
      for (const p of posts) {
        for (const r of [dumpster, cart, drum, pile, box, den]) expect(apart(p, r), String([p, r])).toBeGreaterThan(0)
        expect(p[1] - plan.lane).toBeGreaterThan(0.5)
        for (const r of plan.steps.x) expect(Math.abs(p[0] - r)).toBeGreaterThan(0.5)
      }
    })
    and('紙板堆、玩的紙箱、大紙箱各擺各的，前面留得出走道', () => {
      expect(apart(pile, box)).toBeGreaterThan(0); expect(apart(box, den)).toBeGreaterThan(0); expect(apart(drum, pile)).toBeGreaterThan(0.1)
      for (const r of [pile, box, den]) expect(r[1] - plan.lane).toBeGreaterThan(0.4)
    })
    and('紙板堆的高度貓跳得上去，窩得下一隻', () => {
      expect(PAPER.pile.top).toBeLessThan(0.27)
      expect(PAPER.pile.x[1] - PAPER.pile.x[0]).toBeGreaterThan(0.36)
      expect(SLAB_Y).toBeLessThan(0)
    })
  })

  scenario('下雨的時候棚子底下淋不到雨，雨水從屋簷滴下來', ({ given, when, then, and }) => {
    const { cart, drum, dumpster } = plan.boxes, roof = roofOver(plan), ROOF = 1, BIN = 2, DRUM = 3, SKIP = 4
    const m = rainMap([-6, 6], [-7, 0], 0.04), lay = (i: number, [x0, z0, x1, z1]: Rect, y: number) => {
      layFace(m, i, x0, y, z0, x1, y, z0, x1, y, z1); layFace(m, i, x0, y, z0, x1, y, z1, x0, y, z1)
    }
    given('從天上往下看：先鋪棚子，再鋪底下的桶子（店裡量的順序）', () => {
      const things = readFileSync('src/shops/grill/guestbar/doorRain.tsx', 'utf8').match(/const THINGS[^]*?\n\]/)![0]
      const at = (id: string) => things.indexOf(`'${id}'`)
      for (const id of ['recyclecart', 'fooddrum', 'catbox', 'dumpster']) expect(at('yardroof'), id).toBeLessThan(at(id))
      lay(ROOF, roof, SLAB_Y + YARD_ROOF.y)
    })
    when('桶子一個一個鋪上去', () => { lay(BIN, cart, 0.35); lay(DRUM, drum, 0.1); lay(SKIP, dumpster, 0.6) })
    then('回收桶與廚餘桶一滴雨都沒有，子母車照樣淋', () => {
      expect(eavesOf(m, BIN, SLAB_Y).area).toBe(0); expect(eavesOf(m, DRUM, SLAB_Y).area).toBe(0); expect(eavesOf(m, SKIP, SLAB_Y).area).toBeGreaterThan(0.5)
      expect(m.on[squareAt(m, (cart[0] + cart[2]) / 2, (cart[1] + cart[3]) / 2)]).toBe(ROOF)
    })
    and('雨水沿著棚子的邊滴', () => { expect(eavesOf(m, ROOF, SLAB_Y).eaves.length).toBeGreaterThan(50) })
  })

  scenario('種菜區換到側邊原本放紙箱的地方', ({ given, then, and }) => {
    given('側邊牆腳外的泥土地', () => { expect(CATS_LINE).toBeGreaterThan(0.6) })
    then('盆栽、水桶、水管一個接一個排開，都貼著牆腳', () => {
      const at = [SIDE_PLOT.onions, SIDE_PLOT.aloe, SIDE_PLOT.shiso, SIDE_PLOT.bucket, SIDE_PLOT.hose].map((q) => q[0])
      expect([...at].sort((a, b) => a - b)).toEqual(at)
      expect(at[at.length - 1]).toBeLessThan(SIDE_PLOT.back)
    })
    and('貓沿著側邊走過去不會踩到', () => { expect(SIDE_PLOT.out).toBeLessThan(CATS_LINE - CATS_WIDE) })
    and('以前在編輯器拖過的紙箱、盆栽與水管，只重擺一次', () => {
      expect(readFileSync('src/shops/grill/edit.ts', 'utf8')).toContain("['jgs-edit-relaid-2011', ['catbox', 'yardpots', 'yardhose']]")
    })
  })
})
