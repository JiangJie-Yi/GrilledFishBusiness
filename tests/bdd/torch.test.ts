import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { STICK_R } from '@/game/kitchen/coalPile'
import { CLICK_AT, HOLD_AT, nextSpot, TORCH_AGAIN_S, TORCH_BEATS, TORCH_COLD, TORCH_COOL_S, TORCH_CROWD, TORCH_GAP, TORCH_HOLD_S, TORCH_LOAD, TORCH_SPRAY_S, TORCH_TOOK, TORCH_USE_S, TORCH_WAITS,
  TORCH_WAIT_S, TORCH_WANT, beatAt, coldSpot, flameOf, torchBeat, torchBody, torchCall, torchHeats, torchPose, torchSweep, torchTick,
  clickTorch, newPlayerTorch, PLAYER_LIT_S, playerHas, stepPlayerTorch, type TorchNow } from '@/game/kitchen/torch'

/** a busy opening: the crowd in, the hearth cold, a few handfuls just put on (the bed at 0.54, the heat still at 0.2), the owner free at his fire */
const busy = (o: Partial<TorchNow> = {}): TorchNow => ({ open: true, out: false, since: Infinity, load: TORCH_LOAD + 2, guests: TORCH_CROWD + 2,
  heat: 0.2, bed: 0.54, ownerFree: true, ownerHere: true, secondFree: true, ...o })

// (item 1562, the owner's 「然後烤台桌上增加噴燈，如果人多炭火生太慢，老闆或二廚會用噴燈加熱。」)
feature('噴燈：人多、炭火起得太慢時，老闆或二廚拿噴燈加熱（第 1562 項）', () => {
  scenario('開店客人湧進來、爐子還是冷的：炭放上去了還沒起，老闆有空就拿噴燈', ({ given, then, and }) => {
    given(`吧台坐了 ${TORCH_CROWD + 2} 位、火上和等著上火的有 ${TORCH_LOAD + 2} 串，炭床 0.54、火力才 0.2`, (w) => { w.s = busy() })
    then('老闆在火前、手上沒東西：他拿', (w) => { expect(torchCall(w.s)).toBe('owner') })
    and('二廚也有空，還是老闆拿（爐前是他的位置，他最近）', (w) => { expect(torchCall({ ...w.s, secondFree: true })).toBe('owner') })
  })

  scenario('人多才用：客人少、單也少，火慢慢起就好', ({ given, then, and }) => {
    given('火一樣起得慢', (w) => { w.s = busy() })
    then(`客人不到 ${TORCH_CROWD} 位、單不到 ${TORCH_LOAD} 串：不用`, (w) => { expect(torchCall({ ...w.s, guests: TORCH_CROWD - 1, load: TORCH_LOAD - 1 })).toBeNull() })
    and(`客人少但單多（${TORCH_LOAD} 串）：用`, (w) => { expect(torchCall({ ...w.s, guests: 1, load: TORCH_LOAD })).toBe('owner') })
    and(`單少但客人多（${TORCH_CROWD} 位）：用（他們馬上要點）`, (w) => { expect(torchCall({ ...w.s, guests: TORCH_CROWD, load: 0 })).toBe('owner') })
  })

  scenario('炭火跟得上就不用：火力夠了，或炭都已經起了', ({ given, then, and }) => {
    given('人多', (w) => { w.s = busy() })
    then(`火力已經 ${TORCH_WANT}（忙的時候要的火）以上：不用`, (w) => { expect(torchCall({ ...w.s, heat: TORCH_WANT, bed: 0.9 })).toBeNull() })
    and(`炭床比火力多不到 ${TORCH_GAP}（剩一點點，自己一下就起了）：不用`, (w) => { expect(torchCall({ ...w.s, heat: 0.4, bed: 0.4 + TORCH_GAP - 0.01 })).toBeNull() })
    and('炭床本身就少（還沒加炭）：噴燈幫不上，等三廚加炭', (w) => { expect(torchCall({ ...w.s, heat: 0.3, bed: 0.3 })).toBeNull() })
  })

  scenario('誰有空誰去：老闆手上有事就等他，老闆不在火前才換二廚', ({ given, then, and, but }) => {
    given('火起得慢、人多', (w) => { w.s = busy() })
    then('老闆在火前但手上端著串：沒人拿（爐前只站得下一個人，二廚不擠進去），等老闆空下來', (w) => {
      expect(torchCall({ ...w.s, ownerFree: false, ownerHere: true, secondFree: true })).toBeNull()
    })
    and('老闆不在火前（去試吃、出去端菜），二廚在砧板前沒事：二廚去', (w) => {
      expect(torchCall({ ...w.s, ownerFree: false, ownerHere: false, secondFree: true })).toBe('second')
    })
    but('二廚也在忙（取料、穿串、幫外場）：沒人去', (w) => {
      expect(torchCall({ ...w.s, ownerFree: false, ownerHere: false, secondFree: false })).toBeNull()
    })
  })

  scenario(`用一次就放回去，${TORCH_COOL_S} 秒內不再拿；有人拿著的時候也不會再叫一個人`, ({ given, then, and }) => {
    given('火起得慢、人多', (w) => { w.s = busy() })
    then('剛放回去：不拿', (w) => { expect(torchCall({ ...w.s, since: 1 })).toBeNull() })
    and(`放回去 ${TORCH_COOL_S} 秒後：又可以拿`, (w) => {
      expect(torchCall({ ...w.s, since: TORCH_COOL_S - 0.1 })).toBeNull()
      expect(torchCall({ ...w.s, since: TORCH_COOL_S })).toBe('owner')
    })
    and('正在用：不會再叫一個人去拿', (w) => { expect(torchCall({ ...w.s, out: true })).toBeNull() })
    and('打烊了：不用', (w) => { expect(torchCall({ ...w.s, open: false })).toBeNull() })
  })

  // (item 1943, the owner's 「木炭放下去，連噴燈都沒用就燃了?」)
  scenario('冷爐放了炭、沒有一根是紅的：不管客人多少都要拿噴燈點', ({ given, then, and, but }) => {
    given('爐子上有炭，全是黑的；店裡沒什麼客人', (w) => { w.s = busy({ guests: 0, load: 0, heat: 0, bed: 0.33, cold: true }) })
    then('營業中：老闆有空就拿起來點', (w) => { expect(torchCall(w.s)).toBe('owner') })
    and('老闆不在火前：二廚去點', (w) => { expect(torchCall({ ...w.s, ownerFree: false, ownerHere: false })).toBe('second') })
    and('單子在等二廚拿料也一樣，先點火（沒有火，拿來也烤不了）；火只是起得慢，就先去拿料', (w) => {
      const away = { ownerFree: false, ownerHere: false, secondWaits: true }
      expect(torchCall({ ...w.s, ...away })).toBe('second')
      expect(torchCall(busy(away))).toBeNull()
      expect(torchCall(busy({ ...away, secondWaits: false }))).toBe('second')
    })
    and('開店前要生火時也點（門還沒開）', (w) => { expect(torchCall({ ...w.s, open: false, light: true })).toBe('owner') })
    but('沒營業、也沒有要生火：不會自己去點（玩家自己放的炭留給玩家）', (w) => { expect(torchCall({ ...w.s, open: false })).toBeNull() })
    and(`點到一半被叫走、放回去了：${TORCH_AGAIN_S} 秒後就能再拿，不用等 ${TORCH_COOL_S} 秒`, (w) => {
      expect(torchCall({ ...w.s, since: TORCH_AGAIN_S - 0.1 })).toBeNull()
      expect(torchCall({ ...w.s, since: TORCH_AGAIN_S })).toBe('owner')
    })
  })

  scenario(`點冷爐時一直噴到夠紅才關火，最多多噴 ${TORCH_HOLD_S} 秒`, ({ when, then, and }) => {
    const run = (hold: (t: number) => boolean) => {
      const c = { t: 0, waited: 0, more: 0 }
      let s = 0
      for (; c.t < TORCH_USE_S && s < 60; s += 1 / 60) torchTick(c, 1 / 60, true, hold(s))
      return { s, more: c.more }
    }
    when('平常用、點到第 8 秒才夠紅、一直沒點起來', (w) => { w.plain = run(() => false); w.lit = run((s) => s < 8); w.never = run(() => true) })
    then('平常一次用完就放回去', (w) => { expect(w.plain.s).toBeCloseTo(TORCH_USE_S, 1); expect(w.plain.more).toBe(0) })
    and('還不夠紅就繼續噴，夠了就關火', (w) => { expect(w.lit.more).toBeGreaterThan(2); expect(w.lit.s).toBeCloseTo(TORCH_USE_S + w.lit.more, 1) })
    and('怎麼都點不著也不會一直噴下去', (w) => { expect(w.never.more).toBeLessThan(TORCH_HOLD_S + 0.1); expect(w.never.s).toBeLessThan(TORCH_USE_S + TORCH_HOLD_S + 0.2) })
    and('多噴的時候火一直是滿的，噴口繼續慢慢掃', () => {
      expect(flameOf(HOLD_AT)).toBe(1)
      expect(Math.abs(torchSweep(HOLD_AT, 0.5) - torchSweep(HOLD_AT, 0.52))).toBeGreaterThan(0)
    })
  })

  scenario('點冷爐時一根著了就移到旁邊還黑的那一根', ({ given, then, and }) => {
    const at = { x: 0, y: 0, z: 0 }, hands = { x: 0.3, z: 0.95 }
    given('一排三根黑炭，噴燈正對著第一根', (w) => {
      w.bed = [0, 0.1, 0.2].map((x) => ({ x, y: 0.25, z: 0.05, heat: 0, along: [0, 0, 0], settled: true }))
    })
    then('第一根還沒著：不離開它', (w) => { expect(nextSpot(w.bed, { x: 0, z: 0.05 }, hands, 1.2, at)).toBe(true); expect(at.x).toBe(0) })
    and(`它有一段過了 ${TORCH_TOOK}：移到最近的黑炭`, (w) => { w.bed[0].along = [0.1, TORCH_TOOK, 0.1]; nextSpot(w.bed, { x: 0, z: 0.05 }, hands, 1.2, at); expect(at.x).toBe(0.1) })
    and('都著了：沒有下一根', (w) => { for (const c of w.bed) c.along = [0.6, 0.6, 0.6]; expect(nextSpot(w.bed, { x: 0, z: 0.05 }, hands, 1.2, at)).toBe(false) })
  })

  scenario('噴燈對準還沒紅的炭：噴在炭上，不噴在旁邊的鹽上，搆不到的不算', ({ given, then, and, but }) => {
    const at = { x: 0, y: 0, z: 0 }
    given('炭床上兩根已經紅了，剛放上去的三根還是黑的（靠在一起），另一根黑的在爐子的另一頭', (w) => {
      w.bed = [
        { x: 0.1, y: 0.24, z: 0.05, heat: 0.95, settled: true },
        { x: -0.05, y: 0.24, z: 0.1, heat: 0.9, settled: true },
        { x: 0.36, y: 0.25, z: 0.04, heat: 0, settled: true },
        { x: 0.47, y: 0.26, z: 0.1, heat: 0.1, settled: true },
        { x: 0.26, y: 0.25, z: -0.03, heat: 0.2, settled: true },
        { x: -0.1, y: 0.25, z: -0.95, heat: 0, settled: true },
      ]
      w.hands = { x: 0.3, z: 0.95 }
    })
    then('對準黑的那三根中間的那一根（不是紅的，也不是三根中間空著的鹽）', (w) => {
      expect(coldSpot(w.bed, w.hands, 1.1, at)).toBe(true)
      expect(at.x).toBe(0.36)
      expect(at.z).toBe(0.04)
    })
    and(`噴的是炭的表面（炭心再加一個炭的半徑 ${STICK_R}）`, () => { expect(at.y).toBeCloseTo(0.25 + STICK_R, 6) })
    and('爐子另一頭那根太遠，噴不到，不算', (w) => {
      expect(coldSpot([w.bed[5]], w.hands, 1.1, at)).toBe(false)
    })
    but(`炭都紅了（${TORCH_COLD} 以上）、還在空中、燒掉了或正在碎：沒有要噴的`, (w) => {
      expect(coldSpot([w.bed[0], w.bed[1]], w.hands, 1.1, at)).toBe(false)
      expect(coldSpot([{ ...w.bed[2], settled: false }, { ...w.bed[3], gone: true }, { ...w.bed[4], dying: true }, null], w.hands, 1.1, at)).toBe(false)
    })
  })

  // (item 2025: the charcoal's a tower now, and the flame at the top of it, as high as his hands, went by over it: nothing ever caught)
  scenario('炭疊成塔的時候，火焰噴在塔腳，火從底下往上爬', ({ given, then, and }) => {
    const at = { x: 0, y: 0, z: 0 }, hands = { x: 0.7, z: 0.95 }
    given('一座九層的井字炭塔，全是黑的', (w) => {
      w.bed = Array.from({ length: 18 }, (_, i) => { const k = Math.floor(i / 2), side = i % 2 ? 0.1 : -0.1; return { x: k % 2 ? side : 0, y: 0.226 + k * STICK_R * 2, z: k % 2 ? 0 : side, heat: 0, along: [0, 0, 0], settled: true } })
    })
    then('對準最底下的一根，靠老闆這一側的', (w) => { expect(coldSpot(w.bed, hands, 1.3, at)).toBe(true); expect(at.y).toBeLessThan(0.226 + STICK_R * 5); expect(Math.hypot(at.x - hands.x, at.z - hands.z)).toBeLessThan(Math.hypot(hands.x, hands.z)) })
    and('那根著了，先繞著塔腳點，不往塔頂噴', (w) => {
      const low: number[] = []
      for (let n = 0; n < 4; n++) { expect(nextSpot(w.bed, at, hands, 1.3, at)).toBe(true); low.push(at.y); for (const s of w.bed) if (s.x === at.x && s.z === at.z && Math.abs(s.y + STICK_R - at.y) < 1e-9) s.along = [0.9, 0.9, 0.9] }
      expect(Math.max(...low)).toBeLessThan(0.226 + STICK_R * 6)
    })
    and('底下都紅了，才輪到上面還黑的', (w) => { for (const s of w.bed) if (s.y < 0.6) { s.heat = 1; s.along = [1, 1, 1] } expect(coldSpot(w.bed, hands, 1.3, at)).toBe(true); expect(at.y).toBeGreaterThan(0.6) })
  })

  scenario('動作：伸手、拿起、舉到炭上方對準、按點火（喀）、噴幾秒、關火、放下、放回原位', ({ then, and }) => {
    then('一次的步驟照順序', () => {
      expect(TORCH_BEATS.map((b) => b.phase)).toEqual(['reach', 'lift', 'aim', 'click', 'spray', 'off', 'lower', 'set'])
      expect(TORCH_USE_S).toBeCloseTo(TORCH_BEATS.reduce((a, b) => a + b.s, 0), 6)
    })
    and('伸手時噴燈還躺在桌上，放回後也回到原位', () => {
      expect(torchPose(0.1).held).toBe(0)
      expect(torchPose(TORCH_USE_S + 0.1).held).toBe(0)
    })
    and('舉起來、對準、噴的時候都在手上', () => {
      for (const p of ['aim', 'click', 'spray', 'off'] as const) expect(torchPose(beatAt(p) + 0.05).held).toBe(1)
    })
    and('對準時舉過頭一點再回來（不是硬停）', () => {
      let top = 0
      for (let t = beatAt('aim'); t < beatAt('click'); t += 0.01) top = Math.max(top, torchPose(t).aim)
      expect(top).toBeGreaterThan(1.02)
      expect(torchPose(beatAt('click')).aim).toBe(1)
    })
    and('放下時有一點回彈（看得出重量），最後停在原位', () => {
      let settle = 0
      for (let t = beatAt('set'); t < TORCH_USE_S; t += 0.01) settle = Math.max(settle, torchPose(t).settle)
      expect(settle).toBeGreaterThan(0.5)
      expect(torchPose(TORCH_USE_S - 1e-6).settle).toBeLessThan(0.05)
    })
  })

  scenario('拿起來先收回身前、火口朝上，舉過調味架才轉過去對準炭；放回也一樣倒過來（火管不從架子裡掃過去）', ({ then, and }) => {
    then('拿起的時候：火管還是躺著時的方向、人還看著它，往後退一步、火口朝上', () => {
      for (let t = beatAt('lift'); t < beatAt('aim'); t += 0.02) {
        const p = torchPose(t)
        expect(p.yaw).toBe(0)
        expect(p.face).toBe(0)
        expect(p.aim).toBe(0)
      }
      const end = torchPose(beatAt('aim') - 1e-6)
      expect(end.step).toBeCloseTo(1, 3)
      expect(end.up).toBeCloseTo(1, 3)
      expect(end.held).toBe(1)
    })
    and('對準的時候：手先整個舉高，人才往前一步跨到架子上方；火口在手舉到頂以後才壓下來對準炭', () => {
      for (let t = beatAt('aim'); t < beatAt('click'); t += 0.005) {
        const p = torchPose(t)
        expect(p.step - 1).toBeLessThanOrEqual(p.high + 1e-9)
        if (p.step - 1 > 0.3) expect(p.high).toBeGreaterThan(0.999)
        if (p.aim > 0) expect(p.high).toBeGreaterThan(0.999)
      }
      const at = torchPose(beatAt('click'))
      expect([at.step, at.face, at.yaw, at.high, at.aim]).toEqual([2, 1, 1, 1, 1])
    })
    and('放回去：火口先抬起來、退一步，手才放低、火管才轉回原本的方向，放平了才鬆手', () => {
      for (let t = beatAt('lower'); t < beatAt('set'); t += 0.005) {
        const p = torchPose(t)
        expect(p.step - 1).toBeLessThanOrEqual(p.high + 1e-9)
        if (p.high < 0.999 || p.yaw < 0.999) { expect(p.step - 1).toBeLessThan(0.3); expect(p.aim).toBeLessThan(0.01) }
      }
      const end = torchPose(beatAt('set') - 1e-6)
      expect(end.step).toBeCloseTo(1, 3)
      expect(end.yaw).toBeCloseTo(0, 3)
      for (let t = beatAt('set'); t < TORCH_USE_S; t += 0.01) {
        const p = torchPose(t)
        if (p.held < 1) { expect(p.up).toBeLessThan(0.05); expect(p.step).toBeLessThan(0.05); expect(p.rise).toBeLessThan(0.05) }
      }
    })
  })

  scenario(`拿起來之前、放回去鬆手之前，手還沒到噴燈那裡就等他（最多 ${TORCH_WAIT_S} 秒），到了才繼續`, ({ given, then, and }) => {
    const run = (there: (t: number) => boolean, until: number) => {
      const c = { t: 0, waited: 0 }
      const seen: number[] = []
      for (let i = 0; i < 2000 && c.t < until; i++) { torchTick(c, 1 / 60, there(c.t)); seen.push(c.t) }
      return seen
    }
    given('兩個等他的時候：伸手拿起之前、放回去放平了、鬆手之前', () => {
      expect(TORCH_WAITS).toEqual([beatAt('lift'), beatAt('set') + 0.3])
      expect(torchPose(TORCH_WAITS[0]).held).toBe(0)
      const set = torchPose(TORCH_WAITS[1])
      expect(set.held).toBe(1)
      expect(set.rise).toBeLessThan(0.01)
      expect(set.up).toBeLessThan(0.01)
      expect(set.step).toBeLessThan(0.01)
    })
    then('手一直在那裡：照常走，不停', () => {
      const seen = run(() => true, TORCH_USE_S)
      expect(seen.length).toBeLessThan(TORCH_USE_S * 60 + 2)
    })
    and('手還沒到：停在拿起之前，到了就接著拿', () => {
      const arrive = 0.9
      let clock = 0
      const seen = run((t) => { clock += 1 / 60; return clock > arrive }, beatAt('aim'))
      const held = seen.filter((t) => t === TORCH_WAITS[0]).length / 60
      expect(held).toBeGreaterThan(arrive - TORCH_WAITS[0] - 0.05)
      expect(held).toBeLessThan(arrive - TORCH_WAITS[0] + 0.05)
    })
    and(`一直沒到：最多等 ${TORCH_WAIT_S} 秒就照常放下（不會卡住）`, () => {
      const seen = run(() => false, TORCH_USE_S)
      expect(seen[seen.length - 1]).toBeGreaterThanOrEqual(TORCH_USE_S)
      for (const w of TORCH_WAITS) {
        const held = seen.filter((t) => t === w).length / 60
        expect(held).toBeGreaterThan(TORCH_WAIT_S - 0.05)
        expect(held).toBeLessThan(TORCH_WAIT_S + 0.05)
      }
    })
  })

  scenario('火只在按下扳機以後才有：點著時衝一下再穩住，關火時慢慢熄', ({ then, and }) => {
    then('拿起、對準、按扳機的前一刻都沒有火', () => {
      for (const t of [0.2, beatAt('lift') + 0.1, beatAt('aim') + 0.2, beatAt('click') + 0.3 * CLICK_AT * 0.9]) expect(flameOf(t)).toBe(0)
    })
    and('點著時火焰比平常大一點再回來', () => {
      let top = 0
      for (let t = beatAt('click'); t < beatAt('spray'); t += 0.005) top = Math.max(top, flameOf(t))
      expect(top).toBeGreaterThan(1.1)
      expect(flameOf(beatAt('spray') + 0.1)).toBe(1)
    })
    and('噴的那幾秒一直是滿的火，炭一直被加熱', () => {
      for (let t = beatAt('spray'); t < beatAt('off'); t += 0.1) { expect(flameOf(t)).toBe(1); expect(torchHeats(t)).toBe(true) }
    })
    and('關火時一路變小到沒有，放下、放回時沒有火', () => {
      expect(flameOf(beatAt('off') + 0.15)).toBeLessThan(0.5)
      expect(flameOf(beatAt('lower') + 0.01)).toBe(0)
      expect(torchHeats(beatAt('lower') + 0.01)).toBe(false)
    })
  })

  scenario('身體：伸手時往前傾，噴的時候身體稍往後、手穩；點火時先頓一下再被火推回一點', ({ then, and }) => {
    then('伸手拿的時候往前傾', () => { expect(torchBody(beatAt('lift')).lean).toBeGreaterThan(0.1) })
    and('噴的時候身體稍往後', () => { expect(torchBody(beatAt('spray') + 1).lean).toBeLessThan(-0.04) })
    and('按扳機前手先往前頓一下，點著後往後一點（不到 2 公分）', () => {
      let pre = 0, kick = 0
      for (let t = beatAt('click'); t < beatAt('spray'); t += 0.003) { const j = torchBody(t).jolt; pre = Math.min(pre, j); kick = Math.max(kick, j) }
      expect(pre).toBeLessThan(0)
      expect(kick).toBeGreaterThan(0.005)
      expect(kick).toBeLessThan(0.02)
    })
    and('噴的時候火口慢慢左右掃過炭面，開頭結尾不會突然甩', () => {
      expect(Math.abs(torchSweep(beatAt('spray')))).toBeLessThan(0.01)
      expect(Math.abs(torchSweep(beatAt('off') - 0.01))).toBeLessThan(0.01)
      let most = 0
      for (let t = beatAt('spray'); t < beatAt('off'); t += 0.02) most = Math.max(most, Math.abs(torchSweep(t)))
      expect(most).toBeGreaterThan(0.1)
    })
    and('用完身體回正', () => { expect(Math.abs(torchBody(TORCH_USE_S - 1e-6).lean)).toBeLessThan(0.01) })
    and('步驟查得到（超過結尾算放好了）', () => { expect(torchBeat(TORCH_USE_S + 5)).toEqual({ phase: 'set', k: 1, i: TORCH_BEATS.length - 1 }) })
  })
})

// (item 1867, the owner's 「噴燈造型再優化且為可互動元件」)
feature('噴燈：玩家自己點火、拿去噴炭（第 1867 項）', () => {
  const go = (p: ReturnType<typeof newPlayerTorch>, s: number, over = false) => { const heard: string[] = []; for (let k = 0; k < Math.round(s * 60); k++) { const h = stepPlayerTorch(p, 1 / 60, over); if (h) heard.push(h) } return heard }
  scenario('點一下立起來點火，再點一下熄火躺回去', ({ given, when, then, and }) => {
    const p = newPlayerTorch(), w = { heard: [] as string[] }
    given('噴燈躺在桌上', () => { expect(playerHas(p)).toBe(false) })
    when('點一下', () => { clickTorch(p); w.heard = go(p, 1) })
    then('立起來才點著，聽到一聲點火', () => { expect(p.up).toBe(1); expect(p.f).toBe(1); expect(w.heard).toEqual(['light']) })
    and('這時員工不會來拿', () => { expect(playerHas(p)).toBe(true) })
    and('再點一下：熄了才躺回去，又可以給員工用', () => { clickTorch(p); expect(go(p, 1)).toEqual(['out']); expect(playerHas(p)).toBe(false) })
  })
  scenario('拿在手上：只有在炭上才噴火，放開就熄火歸位', ({ given, when, then, and }) => {
    const p = newPlayerTorch()
    given('拿起來，還沒到炭上', () => { p.held = true; go(p, 0.6); expect(p.f).toBe(0) })
    when('移到炭上', () => { expect(go(p, 0.4, true)).toEqual(['light']) })
    then('火開到最大', () => { expect(p.f).toBe(1) })
    and('離開炭就熄', () => { expect(go(p, 0.4, false)).toEqual(['out']) })
    and('放開：回到原位', () => { p.held = false; go(p, 0.6); expect(playerHas(p)).toBe(false) })
  })
  scenario(`點著就忘了它：${PLAYER_LIT_S} 秒自己熄火`, ({ given, then }) => {
    const p = newPlayerTorch()
    given('點著以後沒人理', () => { clickTorch(p); go(p, PLAYER_LIT_S - 1); expect(p.f).toBe(1) })
    then('時間到就熄、躺回去', () => { go(p, 3); expect(playerHas(p)).toBe(false) })
  })
})
