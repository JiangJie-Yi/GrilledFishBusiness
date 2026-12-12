import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ANSWER_GAP_MS, BELL_GAP_MS, DOWN_MS, OUT_HOLD_MS, RAIL_PLACES, WALK_SEND_MS, allOut, answerDue, answerer, clipped, crossed, doneOf, drafted, dueDown, dueSend, hanging, nextClip, onRail, printMsOf, printerFree, pruned, sent,
  takenDown, type Hand, type Ticket, type TicketLine } from '@/game/kitchen/orderTickets'

const dish = (zh: string, ids: string[] = [zh]): TicketLine => ({ zh, ja: zh, en: zh, ids })
const order = (id: number, kind: Ticket['kind'] = 'seat', n = 2) => ({ id, kind, seat: kind === 'seat' ? (id % 8) + 1 : 0, dishes: Array.from({ length: n }, (_, k) => dish(`菜${k}`)), minute: 17 * 60 })

// (item 1539, the owner's 「接單的時候也得有鈴聲、互動」)
feature('接單有鈴聲：出單機與單架（第 1539 項）', () => {
  scenario('店內一張單：客人說出、複誦之後才印，響一次鈴，印完二廚夾上單架', ({ given, when, then, and }) => {
    given('一位客人進門點了兩道（廚房已經在做，單還沒送進出單機）', (w) => { w.list = drafted([], order(7), 1) })
    then('還沒印、沒響鈴、單架上沒有', (w) => {
      expect(Number.isFinite(w.list[0].printAt)).toBe(false)
      expect(hanging(w.list, 1e9)).toEqual([])
      expect(onRail(w.list)).toEqual([])
    })
    when('他坐下說出點的菜、二廚複誦（10 秒時送進出單機）', (w) => { w.list = sent(w.list, 7, 10000, 'c2') })
    then('馬上開始印，響鈴，記得是二廚喊進來的', (w) => {
      expect(w.list[0].printAt).toBe(10000)
      expect(w.list[0].bell).toBe(true)
      expect(w.list[0].caller).toBe('c2')
    })
    and('印完以前不能撕，印完就掛在出單機上等人撕', (w) => {
      expect(nextClip(w.list, 10000 + printMsOf(2) - 1)).toBeUndefined()
      expect(nextClip(w.list, 10000 + printMsOf(2))?.id).toBe(7)
    })
    when('二廚撕下夾上單架', (w) => { w.list = clipped(w.list, 1, 12000) })
    then('單架第一格就是它，出單機上沒有掛著的', (w) => {
      expect(onRail(w.list).map((r) => [r.t.id, r.place])).toEqual([[7, 0]])
      expect(hanging(w.list, 13000)).toEqual([])
    })
    and('同一張單再送一次不會再印', (w) => { expect(sent(w.list, 7, 20000)).toBe(w.list) })
  })

  scenario('忙的時候一秒內三張單：只響一次鈴，三張一張接一張印，不重疊', ({ given, when, then, and }) => {
    given('三位客人的單', (w) => { w.list = [order(1), order(2, 'walk', 1), order(3, 'app', 3)].reduce((l, o, k) => drafted(l, o, k + 1), [] as Ticket[]) })
    when('0、300、900 毫秒各送一張', (w) => { w.list = sent(sent(sent(w.list, 1, 0), 2, 300), 3, 900) })
    then('只有第一張響鈴', (w) => { expect(w.list.map((t: Ticket) => t.bell)).toEqual([true, false, false]) })
    and('每一張在前一張印完才開始', (w) => {
      const [a, b, c] = w.list as Ticket[]
      expect(b.printAt).toBe(a.printAt + a.printMs)
      expect(c.printAt).toBe(b.printAt + b.printMs)
      expect(printerFree(w.list)).toBe(printMsOf(2) + printMsOf(1) + printMsOf(3))
    })
  })

  scenario('安靜的時候兩張單隔 5 秒：各響一次；隔太近（印完了、鈴才剛響）就不響', ({ given, when, then }) => {
    given('兩張單', (w) => { w.list = drafted(drafted(drafted([], order(1), 1), order(2), 2), order(3), 3) })
    when('0 秒、5 秒各送一張，第三張在第二張印完後 0.5 秒送', (w) => {
      w.list = sent(sent(w.list, 1, 0), 2, 5000)
      w.list = sent(w.list, 3, 5000 + printMsOf(2) + 500)
    })
    then('前兩張各響一次，第三張離上一聲不到 2.5 秒，不響', (w) => {
      expect(w.list.map((t: Ticket) => t.bell)).toEqual([true, true, false])
      expect(w.list[2].printAt - w.list[1].printAt).toBeLessThan(BELL_GAP_MS)
    })
  })

  scenario('單架：先夾的在靠出單機那一頭，拿下一張後後面的往前補；上完一道劃掉一道', ({ given, when, then, and }) => {
    given('三張單都印好、依序夾上', (w) => {
      w.list = [1, 2, 3].reduce((l, id, k) => clipped(sent(drafted(l, order(id), k + 1), id, k * 3000), k + 1, k * 3000 + 2000), [] as Ticket[])
    })
    then('依夾上的順序排', (w) => { expect(onRail(w.list).map((r) => [r.t.id, r.place])).toEqual([[1, 0], [2, 1], [3, 2]]) })
    when('第 2 位的第一道上了', (w) => { w.list = crossed(w.list, 2, ['菜0'], 15000) })
    then('那張劃掉一道', (w) => {
      const t = w.list.find((x: Ticket) => x.id === 2)
      expect([t.out, t.done]).toEqual([1, [true, false]])
      expect(allOut(t)).toBe(false)
    })
    and('同樣的再報一次，單子不變', (w) => { expect(crossed(w.list, 2, ['菜0'], 15500)).toBe(w.list) })
    when('第 1 位的都上完了，拿下來', (w) => { w.list = takenDown(w.list, 1, 20000) })
    then('後面的往前補', (w) => { expect(onRail(w.list).map((r) => [r.t.id, r.place])).toEqual([[2, 0], [3, 1]]) })
    and(`拿下的那張 ${DOWN_MS} 毫秒後就不見了`, (w) => {
      expect(pruned(w.list, 20000 + DOWN_MS).length).toBe(3)
      expect(pruned(w.list, 20000 + DOWN_MS + 1).length).toBe(2)
    })
  })

  scenario(`單架最多 ${RAIL_PLACES} 格，多的疊在最後一格`, ({ given, then }) => {
    given(`${RAIL_PLACES + 2} 張單都夾上`, (w) => {
      w.list = Array.from({ length: RAIL_PLACES + 2 }, (_, k) => k + 1).reduce((l, id) => clipped(sent(drafted(l, order(id), id), id, id * 1000), id, id * 1000 + 1600), [] as Ticket[])
    })
    then('最後兩張跟第十張同一格', (w) => {
      expect(onRail(w.list).map((r) => r.place).slice(-3)).toEqual([RAIL_PLACES - 1, RAIL_PLACES - 1, RAIL_PLACES - 1])
    })
  })

  scenario('上菜不照單上的順序：上了哪道劃哪道；套餐兩樣都上了才劃；同一道點兩份要上兩次', ({ given, then, and }) => {
    given('一張單：鹽烤鯖魚、烤串套餐（雞腿串＋蔥串）、鹽烤鯖魚', (w) => {
      w.d = [dish('鹽烤鯖魚', ['Saba']), dish('烤串套餐', ['Thigh', 'Negi']), dish('鹽烤鯖魚', ['Saba'])]
    })
    then('先上了蔥串：還沒有一行劃掉', (w) => { expect(doneOf(w.d, ['Negi'])).toEqual([false, false, false]) })
    and('再上一份鯖魚：只劃掉一行鯖魚', (w) => { expect(doneOf(w.d, ['Negi', 'Saba'])).toEqual([true, false, false]) })
    and('雞腿串也上了：套餐劃掉', (w) => { expect(doneOf(w.d, ['Negi', 'Saba', 'Thigh'])).toEqual([true, true, false]) })
    and('第二份鯖魚上了：全部劃掉', (w) => {
      const list = crossed(sent(drafted([], { id: 9, kind: 'seat', seat: 2, dishes: w.d, minute: 0 }, 1), 9, 0), 9, ['Negi', 'Saba', 'Thigh', 'Saba'], 30000)
      expect(allOut(list[0])).toBe(true)
    })
  })

  scenario(`全部上完的單，最後一道劃掉後再掛 ${OUT_HOLD_MS / 1000} 秒才取下（看得到最後一道被劃掉）`, ({ given, when, then, and }) => {
    given('一張兩道的單夾在單架上', (w) => { w.list = clipped(sent(drafted([], order(4), 1), 4, 0), 1, 2000) })
    when('第一道上了', (w) => { w.list = crossed(w.list, 4, ['菜0'], 10000) })
    then('還不取下', (w) => { expect(dueDown(w.list[0], 10000 + OUT_HOLD_MS * 3)).toBe(false) })
    when('第二道也上了', (w) => { w.list = crossed(w.list, 4, ['菜0', '菜1'], 12000) })
    then(`${OUT_HOLD_MS / 1000} 秒內還掛著`, (w) => { expect(dueDown(w.list[0], 12000 + OUT_HOLD_MS - 1)).toBe(false) })
    and('時間到就取下，取下後不再算一次', (w) => {
      expect(dueDown(w.list[0], 12000 + OUT_HOLD_MS)).toBe(true)
      w.list = takenDown(w.list, 4, 12000 + OUT_HOLD_MS)
      expect(dueDown(w.list[0], 12000 + OUT_HOLD_MS * 2)).toBe(false)
    })
  })

  scenario(`外帶客人被擋在門口：收銀台還沒回應，下單 ${WALK_SEND_MS / 1000} 秒後單照樣印出來；已經印了就不再印一次`, ({ given, then, and }) => {
    given('一張外帶單，第 1000 毫秒下單', (w) => { w.list = drafted([], { ...order(6, 'walk'), sendBy: 1000 + WALK_SEND_MS }, 1) })
    then('時間還沒到，不送', (w) => { expect(dueSend(w.list[0], 1000 + WALK_SEND_MS - 1)).toBe(false) })
    and('時間到了，送', (w) => { expect(dueSend(w.list[0], 1000 + WALK_SEND_MS)).toBe(true) })
    and('收銀台先回應、單已經送了：時間到也不再送', (w) => {
      const list = sent(w.list, 6, 4000)
      expect(dueSend(list[0], 1000 + WALK_SEND_MS)).toBe(false)
      expect(sent(list, 6, 1000 + WALK_SEND_MS)).toBe(list)
    })
  })

  scenario('客人沒坐下就走了：還沒印的單直接拿掉，不會印出來', ({ given, when, then }) => {
    given('一張還沒送進出單機的單', (w) => { w.list = drafted([], order(5), 1) })
    when('客人走了', (w) => { w.list = takenDown(w.list, 5, 1000) })
    then('單不在了', (w) => { expect(w.list).toEqual([]) })
  })

  scenario('誰應聲：不是剛複誦的那位、不是正在說話的人；廚房只剩老闆時老闆應', ({ given, then, and }) => {
    given('老闆、二廚、三廚在廚房，二廚剛複誦、三廚正在說話', (w) => {
      w.k = [{ id: 'owner', role: 'owner', talking: false }, { id: 'c2', role: 'chef', talking: false }, { id: 'c3', role: 'sous', talking: true }] as Hand[]
    })
    then('只能是老闆應（三廚在說話、二廚是複誦的人）', (w) => { expect(answerer(w.k, 'c2', 0.99)).toBe('owner') })
    and('三廚沒在說話時，由廚師應而不是老闆', (w) => {
      const k = w.k.map((h: Hand) => ({ ...h, talking: false }))
      expect(answerer(k, 'c2', 0)).toBe('c3')
      expect(answerer(k, 'c2', 0.99)).toBe('c3')
    })
    and('廚房沒有別人可以應，就沒人應', () => { expect(answerer([{ id: 'owner', role: 'owner', talking: true }], undefined, 0.5)).toBeUndefined() })
    and(`${ANSWER_GAP_MS / 1000} 秒內不重複應`, () => {
      expect(answerDue(10000, 10000 + ANSWER_GAP_MS - 1)).toBe(false)
      expect(answerDue(10000, 10000 + ANSWER_GAP_MS)).toBe(true)
    })
  })
})
