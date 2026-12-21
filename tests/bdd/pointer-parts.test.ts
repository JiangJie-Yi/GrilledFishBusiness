import * as THREE from 'three'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { liveOff, liveOn, partHover, partSweep, type PartEvent } from '@/scene/interact/partHover'
import { grabOver, handHas, handHold, handNow, handOver, handReset, handSweep, POINTER_HINT, tipOver } from '@/shops/grill/bar'
import { TIP_AIM, tipSweep, whoOver } from '@/scene/interact/hoverTip'
import { cursorOf, GAME_CURSORS } from '@/scene/interact/cursors'

/** (the magnifier is the game's own pointer: with them off (cursors' GAME_CURSORS, item 1776), nothing's put up for it) */
const LOOK = GAME_CURSORS ? 'look' : ''

// (item 1763, the owner's 「你做的cursor 品質不太OK，且不直覺，請修正，而且有些應該是手卻是放大鏡。」) what the pointer shows over a model's parts,
// and the pointing hand's count of what's under it

/** a part of a model, named as the game's are (a cupboard's door, its body) */
const part = (name: string) => Object.assign(new THREE.Object3D(), { name })
/** R3F's event over one of them; its stop, as R3F's may, calling the model's own onPointerOut from inside it */
const at = (o: THREE.Object3D, onStop?: () => void): PartEvent & { stopped: boolean } => {
  const e = { object: o, stopped: false, stopPropagation: () => { e.stopped = true; onStop?.() } }
  return e
}
/** a cupboard with two doors in front of its body, and what its parts showed: each over and out in turn */
function cupboard() {
  const body = part('Body'), doors = [part('Door0'), part('Door1')]
  const said: string[] = []
  const h = partHover((o) => { const i = doors.indexOf(o); return i < 0 ? null : i }, (i) => { said.push(`over ${i}`) }, (i) => { said.push(`out ${i}`) })
  return { body, doors, said, h }
}

feature('指著一件擺設的零件：游標與提示跟著指到的那個零件（第 1763 項）', () => {
  scenario('從櫃子本體移到門上，門要換成手與門的提示', ({ given, when, then, and }) => {
    given('一個櫃子，指標先從本體進來', (w) => { w.c = cupboard(); w.c.h.onPointerOver(at(w.c.body)) })
    then('本體不是能點的零件：什麼都不說、也不攔下事件（交給上層的名牌與放大鏡）', (w) => {
      expect(w.c.said).toEqual([])
    })
    when('指標接著移到門上（本體還在射線上，R3F 不會再叫一次 onPointerOver，只叫 onPointerMove）', (w) => { w.e = at(w.c.doors[0]); w.c.h.onPointerMove(w.e) })
    then('換成那扇門的：手與門的提示，事件攔下，上層的放大鏡收起', (w) => {
      expect(w.c.said).toEqual(['over 0'])
      expect(w.e.stopped).toBe(true)
    })
    and('在同一扇門上繼續移動，不會一直重來', (w) => {
      w.c.h.onPointerMove(at(w.c.doors[0]))
      w.c.h.onPointerMove(at(w.c.doors[0]))
      expect(w.c.said).toEqual(['over 0'])
    })
  })
  scenario('從一扇門移到另一扇、再移回本體、再離開', ({ given, when, then }) => {
    given('指標在左邊的門上', (w) => { w.c = cupboard(); w.c.h.onPointerOver(at(w.c.doors[0])) })
    when('移到右邊的門，再移回本體，再離開櫃子', (w) => {
      w.c.h.onPointerMove(at(w.c.doors[1]))
      w.e = at(w.c.body)
      w.c.h.onPointerMove(w.e)
      w.c.h.onPointerOut(at(w.c.body))
    })
    then('左門收起、右門出現；回到本體時右門收起，本體不攔事件；離開時沒有多收一次', (w) => {
      expect(w.c.said).toEqual(['over 0', 'out 0', 'over 1', 'out 1'])
      expect(w.e.stopped).toBe(false)
    })
  })
  scenario('攔下事件時 R3F 從裡面叫了這件擺設自己的 onPointerOut', ({ given, when, then }) => {
    given('指標從本體進來（R3F 記的是本體）', (w) => { w.c = cupboard(); w.c.h.onPointerOver(at(w.c.body)) })
    when('移到門上，攔下事件的那一刻 R3F 收起本體那一筆，叫了 onPointerOut', (w) => {
      w.c.h.onPointerMove(at(w.c.doors[0], () => w.c.h.onPointerOut(at(w.c.body))))
      w.c.h.onPointerOver(at(w.c.doors[0]))
      w.c.h.onPointerMove(at(w.c.doors[0]))
    })
    then('門只出現一次，沒有先收再出', (w) => {
      expect(w.c.said).toEqual(['over 0'])
    })
  })
  scenario('從酒台移到瓶子上，下一步就離開酒台（R3F 攔下事件時收起了酒台自己那一筆，離開時沒有東西可收）', ({ given, when, then, and }) => {
    given('指標從本體進來，移到門上：攔下事件的那一刻 R3F 收起這件擺設那一筆（叫了 onPointerOut），還沒有下一步把它記回去', (w) => {
      w.c = cupboard()
      w.model = part('Cupboard')
      const on = (o: THREE.Object3D, onStop?: () => void): PartEvent => ({ object: o, eventObject: w.model, stopPropagation: () => onStop?.() })
      w.c.h.onPointerOver(on(w.c.body))
      w.c.h.onPointerMove(on(w.c.doors[0], () => w.c.h.onPointerOut(on(w.c.body))))
    })
    then('門出現了', (w) => {
      expect(w.c.said).toEqual(['over 0'])
    })
    and('下一步指標還在門上（R3F 底下還有這件擺設）：什麼都不收', (w) => {
      partSweep(new Map([['k', { eventObject: w.model }]]))
      expect(w.c.said).toEqual(['over 0'])
    })
    when('下一步指標已經離開櫃子：R3F 底下沒有它，也不會叫它的 onPointerOut', (w) => { partSweep(new Map()) })
    then('門照樣收起（手與門的提示不會留在地板上），只收一次', (w) => {
      expect(w.c.said).toEqual(['over 0', 'out 0'])
      partSweep(new Map())
      expect(w.c.said).toEqual(['over 0', 'out 0'])
    })
  })
})

/** R3F's event over a thing with handOver: the canvas under it, nothing to set a pointer on in the test */
const handAt = (o: THREE.Object3D) => ({ stopPropagation: () => {}, nativeEvent: { target: null } as unknown as Event, eventObject: o })

feature('能點的東西上的手：一件只算一次（第 1763 項）', () => {
  scenario('點了之後提示再出一次（水槽的水龍頭、洗碗機、碗盤櫃、馬桶），離開後手就收起', ({ given, when, then }) => {
    given('場景裡的一個水龍頭，指標移上去', (w) => {
      handReset()
      w.scene = new THREE.Scene()
      w.tap = new THREE.Object3D()
      w.scene.add(w.tap)
      handOver.onPointerOver(handAt(w.tap))
    })
    when('點了三下，每一下都再叫一次它的 onPointerOver（把提示換成新的），然後指標離開', (w) => {
      for (let i = 0; i < 3; i++) handOver.onPointerOver(handAt(w.tap))
      handOver.onPointerOut(handAt(w.tap))
    })
    then('指標底下沒有能點的東西了', () => {
      expect(POINTER_HINT.hand).toBe(0)
    })
  })
  scenario('指標底下的東西被拿出場景（R3F 不叫 onPointerOut）', ({ given, when, then }) => {
    given('指標在一個盤子上，盤子被收走了', (w) => {
      handReset()
      w.scene = new THREE.Scene()
      w.plate = new THREE.Object3D()
      w.cup = new THREE.Object3D()
      w.scene.add(w.plate, w.cup)
      handOver.onPointerOver(handAt(w.plate))
      w.scene.remove(w.plate)
    })
    when('指標移到旁邊的杯子上，再離開', (w) => {
      handOver.onPointerOver(handAt(w.cup))
      w.mid = POINTER_HINT.hand
      handOver.onPointerOut(handAt(w.cup))
    })
    then('只算杯子一個；離開後一個都不剩', (w) => {
      expect(w.mid).toBe(1)
      expect(POINTER_HINT.hand).toBe(0)
    })
  })
})

/** the page's body, as much of the page as the pointer's set on (the canvas draws no picture in the test: each kind's plain pointer) */
function page() {
  const body = { style: { cursor: '' }, dataset: {} as Record<string, string> } as unknown as HTMLElement
  ;(globalThis as unknown as { document?: unknown }).document = {
    body, documentElement: { style: { setProperty: () => {} } }, createElement: () => ({ width: 0, height: 0, getContext: () => null }),
  }
  return body
}

feature('東西在指標下被拿走：名牌、放大鏡、手跟著收起（第 1763 項）', () => {
  scenario('指著客人時客人出門了（模型被拿出場景，R3F 不叫 onPointerOut），滑鼠再動一下', ({ given, when, then, and }) => {
    given('指標在一位客人身上：名牌與放大鏡', (w) => {
      w.body = page()
      w.scene = new THREE.Scene()
      w.guest = new THREE.Object3D()
      w.scene.add(w.guest)
      whoOver(() => '阿明').onPointerOver({ eventObject: w.guest })
      w.had = cursorOf(w.body)
    })
    when('客人出門、模型拿掉，滑鼠在空地上動了一下', (w) => {
      w.scene.remove(w.guest)
      tipSweep()
    })
    then('先前是放大鏡', (w) => { expect(w.had).toBe(LOOK) })
    and('名牌收起、放大鏡拿掉', (w) => {
      expect(TIP_AIM.obj).toBe(null)
      expect(cursorOf(w.body)).toBe('')
      delete (globalThis as unknown as { document?: unknown }).document
    })
  })
  scenario('指著還在的東西：不動它', ({ given, when, then }) => {
    given('指標在一位還坐著的客人身上', (w) => {
      w.body = page()
      w.scene = new THREE.Scene()
      w.guest = new THREE.Object3D()
      w.scene.add(w.guest)
      whoOver(() => '阿明').onPointerOver({ eventObject: w.guest })
    })
    when('滑鼠動了一下', () => { tipSweep() })
    then('名牌與放大鏡都還在', (w) => {
      expect(TIP_AIM.obj).toBe(w.guest)
      expect(cursorOf(w.body)).toBe(LOOK)
      delete (globalThis as unknown as { document?: unknown }).document
    })
  })
  scenario('指著能點的盤子時盤子被收走，滑鼠在原地動一下（沒有指到別的東西）', ({ given, when, then }) => {
    given('指標在盤子上：手', (w) => {
      handReset()
      w.scene = new THREE.Scene()
      w.plate = new THREE.Object3D()
      w.scene.add(w.plate)
      handOver.onPointerOver(handAt(w.plate))
    })
    when('盤子收走，滑鼠動一下', (w) => {
      w.scene.remove(w.plate)
      handSweep()
    })
    then('手收起', () => { expect(POINTER_HINT.hand).toBe(0) })
  })
})

feature('能點的是指的手、拿得起來的是張開的手：各算各的（第 1763 項）', () => {
  scenario('水槽的流理台：有髒盤時是張開的手，盤子拿完就不算了', ({ given, when, then, and }) => {
    given('流理台裡有髒盤，指標在上面', (w) => {
      handReset()
      w.scene = new THREE.Scene()
      w.basin = new THREE.Object3D()
      w.scene.add(w.basin)
      handHold(w.basin, 'grab', null)
    })
    then('指標下有一件拿得起來的，游標是張開的手', (w) => {
      expect(POINTER_HINT.grab).toBe(1)
      expect(POINTER_HINT.hand).toBe(0)
      expect(handNow()).toBe('grab')
      expect(handHas(w.basin)).toBe(true)
    })
    when('同一格又登記一次（每一格都重看）', (w) => { handHold(w.basin, 'grab', null) })
    then('還是只算一件', () => { expect(POINTER_HINT.grab).toBe(1) })
    when('最後一個髒盤被拿走（不再拿得起東西）', (w) => { handHold(w.basin, null, null) })
    then('不算了，游標交回去（沒有別的能點的：空的）', (w) => {
      expect(POINTER_HINT.grab).toBe(0)
      expect(handNow()).toBe('')
      expect(handHas(w.basin)).toBe(false)
    })
    and('同一件換種類（拿得起 → 只能點），不會多算或少算', (w) => {
      handHold(w.basin, 'grab', null)
      handHold(w.basin, 'point', null)
      expect([POINTER_HINT.grab, POINTER_HINT.hand]).toEqual([0, 1])
      handHold(w.basin, null, null)
      expect([POINTER_HINT.grab, POINTER_HINT.hand]).toEqual([0, 0])
    })
  })
  scenario('菜瓜布（拿得起）在洗碗機的門（能點）前面：兩件都在指標下時，張開的手優先', ({ given, then, when }) => {
    given('指標下同時有門與菜瓜布', (w) => {
      handReset()
      w.scene = new THREE.Scene()
      w.door = new THREE.Object3D(); w.sponge = new THREE.Object3D()
      w.scene.add(w.door, w.sponge)
      handOver.onPointerOver(handAt(w.door))
      tipOver('菜瓜布', '', 'grab').onPointerOver(handAt(w.sponge))
    })
    then('游標是張開的手', () => { expect(handNow()).toBe('grab') })
    when('離開菜瓜布', (w) => { grabOver.onPointerOut(handAt(w.sponge)) })
    then('剩下門：指的手', () => { expect(handNow()).toBe('point') })
  })
  scenario('拿著盤子時離開髒盤堆，盤子堆不會一直算在指標下', ({ given, when, then }) => {
    given('指標在髒盤堆上（張開的手），按下去拿起一個', (w) => {
      handReset()
      w.scene = new THREE.Scene()
      w.pile = new THREE.Object3D()
      w.scene.add(w.pile)
      tipOver('髒盤子', '', 'grab').onPointerOver(handAt(w.pile))
    })
    when('拿著盤子離開（離開時照樣收）', (w) => { if (handHas(w.pile)) tipOver('髒盤子', '', 'grab').onPointerOut(handAt(w.pile)) })
    then('指標下沒有拿得起的了', () => { expect(POINTER_HINT.grab).toBe(0) })
  })
})

feature('自己記零件的擺設（鞋櫃的門、收銀機的鍵）：R3F 弄丟了也會收（第 1763 項）', () => {
  scenario('門亮著時 R3F 把整個鞋櫃那一筆清掉，下一步指標離開鞋櫃', ({ given, when, then, and }) => {
    given('鞋櫃的一扇門亮著（手與名牌），登記給 partSweep', (w) => {
      handReset()
      w.scene = new THREE.Scene()
      w.cupboard = new THREE.Object3D()
      w.scene.add(w.cupboard)
      w.me = {}
      w.off = 0
      handHold(w.me, 'point', null)
      liveOn(w.me, w.cupboard, () => { w.off++; liveOff(w.me); handHold(w.me, null, null) })
    })
    when('還在鞋櫃上動（R3F 底下有它）', (w) => { partSweep(new Map([['k', { eventObject: w.cupboard }]])) })
    then('不動它', (w) => {
      expect(w.off).toBe(0)
      expect(POINTER_HINT.hand).toBe(1)
    })
    when('下一步已經離開鞋櫃：R3F 底下沒有它，也不會叫它的 onPointerOut', () => { partSweep(new Map()) })
    then('門收起、手不留在整個畫面上', (w) => {
      expect(w.off).toBe(1)
      expect(POINTER_HINT.hand).toBe(0)
    })
    and('再掃一次也不會再收', (w) => {
      partSweep(new Map())
      expect(w.off).toBe(1)
    })
  })
})
