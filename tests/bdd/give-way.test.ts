import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GIVE, backOn2, follow, giveWay, type Floor, type GiveWay } from '@/game/staff/giveWay'

// (him on his way at the origin going +z at a jog, not stepped off it: his left is −x; each one x, z, vx, vz)
const at = (people: number[][], floor: Floor | null = null) =>
  giveWay(0, 0, 0, 1, 1.9, 0, 0, people.flat(), floor, { k: 1, dx: 0, dz: 0, near2: 0 } as GiveWay)

feature('老闆走在路上讓路給走動中的人（第 659 項 d）', () => {
  scenario('有人要從他前面橫過，他停下來等對方過去', ({ when, then, and }) => {
    let r: GiveWay
    when('一個人從他右前方往左橫過他的路', () => { r = at([[0.8, 0.6, -1.5, 0]]) })
    then('他停下來', () => { expect(r.k).toBe(0) })
    and('留在原地，不往旁邊讓', () => { expect([r.dx, r.dz]).toEqual([0, 0]) })
  })
  scenario('橫過的人走的線正好是他現在站的地方，他照走，對方從他背後過', ({ when, then }) => {
    let r: GiveWay
    when('一個人從他右邊往左走，正對著他站的地方', () => { r = at([[1.0, 0, -1.5, 0]]) })
    then('他照自己的速度走', () => { expect(r.k).toBe(1) })
  })
  scenario('橫過的人已經走過去了，他照走', ({ when, then }) => {
    let r: GiveWay
    when('那個人已經在他左前方、還在往左走開', () => { r = at([[-0.8, 0.6, -1.5, 0]]) })
    then('他照自己的速度走', () => { expect(r.k).toBe(1) })
  })
  scenario('迎面走來的人，他停下並往對方不在的那一側讓一步', ({ when, then, and }) => {
    let r: GiveWay
    when('一個人從他正前方稍偏右的地方迎面走來', () => { r = at([[0.15, 1.0, 0, -1.5]]) })
    then('他停下來', () => { expect(r.k).toBe(0) })
    and('往左讓（對方在右邊）', () => { expect(r.dx).toBeLessThan(0) })
    and('讓的距離不超過最遠的那一步', () => { expect(Math.hypot(r.dx, r.dz)).toBeLessThanOrEqual(GIVE.steps[1] + 1e-9) })
    and('讓開以後對方經過時離他至少一個身體寬', () => { expect(Math.sqrt(r.near2)).toBeGreaterThanOrEqual(GIVE.clear) })
  })
  scenario('左邊沒有地方讓時，往右邊讓', ({ when, then }) => {
    let r: GiveWay
    when('一個人正面走來，他左邊是牆', () => { r = at([[0, 1.0, 0, -1.5]], { clear: (dx) => dx >= 0 }) })
    then('他往右讓', () => { expect(r.dx).toBeGreaterThan(0) })
  })
  scenario('從背後追上來、走得比他快的人，他往旁邊讓對方先過', ({ when, then, and }) => {
    let r: GiveWay
    when('一個人在他背後 1.15 m、用比他快的速度同方向走來', () => { r = at([[0, -1.15, 0, 3]]) })
    then('他停下', () => { expect(r.k).toBe(0) })
    and('往旁邊讓一步', () => { expect(Math.abs(r.dx)).toBeGreaterThan(0.2) })
  })
  scenario('前面同方向走得比較慢的人，他放慢跟在後面', ({ when, then }) => {
    let r: GiveWay
    when('前面一公尺有人用他一半的速度往同方向走', () => { r = at([[0.1, 1.0, 0, 0.95]]) })
    then('他放慢，但不停下、不往旁邊讓', () => { expect(r.k).toBeGreaterThan(0); expect(r.k).toBeLessThan(1); expect([r.dx, r.dz]).toEqual([0, 0]) })
  })
  scenario('站著不動、離得遠、已經在他身後走開的人，他都不用讓', ({ then, and }) => {
    then('前面站著不動的人（那是站著的人讓他）', () => { expect(at([[0, 1.0, 0, 0]]).k).toBe(1) })
    and('三公尺外迎面走來的人', () => { expect(at([[0, 4.0, 0, -2]]).k).toBe(1) })
    and('迎面走過去、已經在他身後的人', () => { expect(at([[0.3, -0.3, 0, -1.5]]).k).toBe(1) })
  })
  scenario('讓的時候不會站到別人身上', ({ when, then }) => {
    let r: GiveWay
    when('一個人迎面走來，他左邊站著另一個人', () => { r = at([[0.15, 1.0, 0, -1.5], [-0.55, 0, 0, 0]]) })
    then('他讓到的位置離站著的人至少一個身體寬', () => { expect(Math.hypot(r.dx + 0.55, r.dz)).toBeGreaterThanOrEqual(GIVE.clear) })
  })
  scenario('已經讓到旁邊、對方還沒過，那裡還放得下他，他就留在讓開的地方', ({ when, then }) => {
    let r: GiveWay
    when('他已經往右讓開 0.3，迎面的人還在左前方', () => { r = giveWay(0, 0, 0, 1, 1.9, 0.3, 0, [-0.3, 1.0, 0, -1.5], { clear: () => true }, { k: 1, dx: 0, dz: 0, near2: 0 }) })
    then('他留在讓開的地方', () => { expect([r.dx, r.dz]).toEqual([0.3, 0]) })
  })
  scenario('已經讓到旁邊，往前走到那裡放不下他的地方，他回到自己的路上，不留在那裡（第 1476 項）', ({ when, then, and }) => {
    let r: GiveWay
    when('他已經往右讓開 0.3，迎面的人還在左前方，但他右邊現在是櫃檯（只有路上放得下他）', () => {
      r = giveWay(0, 0, 0, 1, 1.9, 0.3, 0, [-0.3, 1.0, 0, -1.5], { clear: (dx) => dx <= 0.05 }, { k: 1, dx: 0, dz: 0, near2: 0 })
    })
    then('他不留在讓開的地方', () => { expect(r.dx).not.toBe(0.3) })
    and('也不往放不下他的那一側讓', () => { expect(r.dx).toBeLessThanOrEqual(0.05) })
  })
  scenario('窄門口裡兩旁都沒有地方讓，迎面有人走來：他沿著自己的路往後退，面向不變（第 1476 項）', ({ when, then, and }) => {
    let r: GiveWay
    when('他左右都沒有站得下的地方（門口兩邊是櫃檯），一個人從前面 1.2 公尺迎面走來', () => { r = at([[0, 1.2, 0, -1.5]], { clear: () => false }) })
    then('他往後退', () => { expect(r.k).toBeLessThan(0) })
    and('退的速度是平常的一半', () => { expect(r.k).toBe(-GIVE.back) })
    and('不往旁邊讓', () => { expect([r.dx, r.dz]).toEqual([0, 0]) })
  })
  scenario('兩旁沒有地方讓，但他正後方站著一個人：不往後退', ({ when, then }) => {
    let r: GiveWay
    when('迎面有人走來，他背後 0.45 站著一個人，兩旁站不下', () => { r = at([[0, 1.2, 0, -1.5], [0, -0.45, 0, 0]], { clear: () => false }) })
    then('他不往後退', () => { expect(r.k).toBeGreaterThanOrEqual(0) })
  })
  scenario('旁邊有地方讓：照舊往旁邊讓，不往後退', ({ when, then, and }) => {
    let r: GiveWay
    when('迎面有人走來，兩旁都站得下', () => { r = at([[0, 1.2, 0, -1.5]], { clear: () => true }) })
    then('他停下來', () => { expect(r.k).toBe(0) })
    and('往旁邊讓', () => { expect(Math.abs(r.dx)).toBeGreaterThan(0.2) })
  })
  scenario('讓到斜後方站住了，帶著這個偏移往前走不下去（門口窄）：對方從身旁走過時，他還是站在旁邊等（第 1476 項）', ({ when, then, and }) => {
    let r: GiveWay
    when('他已經往左後方讓開，迎面的人剛走過他路上的那一點、還在他身旁往後走', () => {
      r = giveWay(0, 0, 0, 1, 1.4, -0.33, -0.31, [0.19, -0.08, 0, -1.2], { clear: () => false, stand: () => true }, { k: 1, dx: 0, dz: 0, near2: 0 })
    })
    then('他留在讓開的地方', () => { expect([r.dx, r.dz]).toEqual([-0.33, -0.31]) })
    and('他等著，不往前走回路上', () => { expect(r.k).toBe(0) })
  })
  scenario('讓開的那一步只看站不站得下：讓到的地方往前走不下去（門口窄），也照樣讓到那裡等（第 1476 項）', ({ when, then, and }) => {
    let r: GiveWay
    when('迎面有人走來，他左邊站得下、但從那裡帶著這個偏移往前走不下去，右邊站不下', () => {
      r = at([[0, 1.2, 0, -1.5]], { clear: () => false, stand: (dx) => dx < 0 })
    })
    then('他停下來', () => { expect(r.k).toBe(0) })
    and('往左讓，不往後退', () => { expect(r.dx).toBeLessThan(0) })
    and('讓開以後對方經過時離他至少一個身體寬', () => { expect(Math.sqrt(r.near2)).toBeGreaterThanOrEqual(GIVE.clear) })
  })
  scenario('讓到斜後方、帶著偏移往前走不下去，得先回到路上：回去那一步會擦到正從身旁走過的人，就先站著（第 1476 項）', ({ when, then }) => {
    let near = 0
    when('他在左後方讓開處，迎面那人剛過他路上的那一點、正從他右邊往後走', () => { near = Math.sqrt(backOn2(0, 0, -0.31, -0.31, [0.19, -0.04, 0, -1.2])) })
    then('回去那一步離對方不到一個身體寬（所以他先不回去）', () => { expect(near).toBeLessThan(GIVE.clear) })
  })
  scenario('同樣站在讓開處，那人已經走遠了，回到路上那一步就不礙事（第 1476 項）', ({ when, then }) => {
    let near = 0
    when('那人已經在他後方一公尺、還在往後走', () => { near = Math.sqrt(backOn2(0, 0, -0.31, -0.31, [0.19, -1.0, 0, -1.2])) })
    then('回去那一步離對方至少一個身體寬', () => { expect(near).toBeGreaterThanOrEqual(GIVE.clear) })
  })
})

feature('老闆看別人走動的速度（第 659 項 d、第 1476 項）', () => {
  scenario('畫面卡了一下（一格 0.156 秒、下一格 0.132 秒），從他身旁走過的人在他眼裡還是在走', ({ given, when, then }) => {
    const g = { x: 0, z: 0, vx: 0, vz: 0, t: 0 }
    let slowest = Infinity
    given('他已經看著一個人以每秒 1.2 公尺走了一秒（每格 1/60 秒）', () => { for (let i = 1; i <= 60; i++) follow(g, (1.2 * i) / 60, 0, i / 60) })
    when('接著兩格來晚了：那人每格的一步在他看過之後才走，他看到的是對方前一格的那一小步；再下一格（0.04 秒）才補上', () => {
      let x = g.x, T = g.t
      for (const [dt, step] of [[0.156, 1.2 / 60], [0.132, 0.04], [0.04, 0.12]]) {
        x += step; T += dt
        follow(g, x, 0, T)
        slowest = Math.min(slowest, Math.hypot(g.vx, g.vz))
      }
    })
    then('那幾格他都還當對方在走', () => { expect(slowest).toBeGreaterThanOrEqual(GIVE.moving) })
  })
  scenario('隔了好一陣子才又看到的人，不當他在走', ({ when, then }) => {
    const g = { x: 0, z: 0, vx: 1.2, vz: 0, t: 0 }
    when('上次看到他是 0.3 秒前', () => { follow(g, 0.36, 0, 0.3) })
    then('當他站著', () => { expect(Math.hypot(g.vx, g.vz)).toBe(0) })
  })
})
