import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { fireAct, shutAct, type ShutNow } from '@/game/staff/bossChores'

feature('老闆在爐前做的事跟著火（店主說的：「沒東西烤?」）', () => {
  scenario('沒開店、炭沒生、網上空的：不搧冷灶、不夾空網，改擦旁邊的大砧板', ({ then, and }) => {
    then('輪到夾、輪到搧，都改成擦砧板', () => {
      expect(fireAct('tongs', false, false, 0, true)).toBe('wipe')
      expect(fireAct('fan', false, false, 0, true)).toBe('wipe')
    })
    and('砧板不在身邊或上面有東西：站著休息，不對空氣比劃', () => {
      expect(fireAct('tongs', false, false, 0, false)).toBe('idle')
      expect(fireAct('fan', false, false, 0, false)).toBe('idle')
    })
  })

  scenario('沒開店但火生著：搧火照搧；網上有東西才夾', ({ then, and }) => {
    then('火生著就搧', () => { expect(fireAct('fan', false, true, 0, true)).toBe('fan') })
    and('火生著、網上有東西就夾；火生著網上空的就擦砧板', () => {
      expect(fireAct('tongs', false, true, 2, true)).toBe('tongs')
      expect(fireAct('tongs', false, true, 0, true)).toBe('wipe')
    })
    and('網上有東西但火沒生：不夾（不會在冷灶上翻）', () => { expect(fireAct('tongs', false, false, 3, true)).toBe('wipe') })
  })

  scenario('營業中：搧火照舊；網上空的就拿著夾子等，不夾空氣，也不去擦砧板', ({ then }) => {
    then('搧照搧、有東西才夾、空的就等', () => {
      expect(fireAct('fan', true, true, 0, true)).toBe('fan')
      expect(fireAct('tongs', true, true, 1, true)).toBe('tongs')
      expect(fireAct('tongs', true, true, 0, true)).toBe('idle')
    })
  })
})

// (item 1238, the owner's 「閉店時，有人物在店內時，應該要找事做。」: the shop shut, him on his phone at his fire among his crew getting ready;
// and through the night's leaving stood still at it half a minute at a time)
feature('閉店時老闆一直有事做（店主說的：「閉店時，有人物在店內時，應該要找事做。」）', () => {
  const now = (o: Partial<ShutNow> = {}): ShutNow => ({ alone: false, closing: false, lit: false, onFire: 0, canWipe: true, round: 0, ...o })
  const beats = ['tongs', 'fan', 'wave', 'idle', 'phone'] as const
  scenario('員工在店裡準備時：不滑手機、不站著、不對沒人的地方揮手，擦砧板或翻進貨帳本', ({ then, and }) => {
    then('輪到揮手、休息、手機，都拿出帳本', () => {
      for (let round = 0; round < 6; round++) for (const b of ['wave', 'idle', 'phone'] as const) expect(shutAct(b, now({ round })), `第 ${round} 輪 ${b}`).toBe('book')
    })
    and('炭沒生：輪到夾、搧就擦砧板；砧板不在身邊就看帳本', () => {
      expect(shutAct('tongs', now())).toBe('wipe')
      expect(shutAct('fan', now())).toBe('wipe')
      expect(shutAct('tongs', now({ canWipe: false }))).toBe('book')
      expect(shutAct('fan', now({ canWipe: false }))).toBe('book')
    })
    and('火生著照搧；網上有東西才夾', () => {
      expect(shutAct('fan', now({ lit: true }))).toBe('fan')
      expect(shutAct('tongs', now({ lit: true, onFire: 2 }))).toBe('tongs')
      expect(shutAct('tongs', now({ lit: true }))).toBe('wipe')
    })
  })
  scenario('店裡只剩他一個：手機只是偶爾休息，每兩輪一次', ({ then, and }) => {
    then('偶數輪輪到手機才滑，奇數輪改看帳本', () => {
      expect(shutAct('phone', now({ alone: true, round: 0 }))).toBe('phone')
      expect(shutAct('phone', now({ alone: true, round: 1 }))).toBe('book')
      expect(shutAct('phone', now({ alone: true, round: 2 }))).toBe('phone')
    })
    and('揮手、休息還是拿帳本', () => {
      expect(shutAct('wave', now({ alone: true }))).toBe('book')
      expect(shutAct('idle', now({ alone: true }))).toBe('book')
    })
  })
  scenario('收店時讓火慢慢熄：不搧火，網上還有東西才夾下來；不滑手機', ({ then, and }) => {
    then('火還生著也不搧，改擦砧板或看帳本', () => {
      expect(shutAct('fan', now({ closing: true, lit: true }))).toBe('wipe')
      expect(shutAct('fan', now({ closing: true, lit: true, canWipe: false }))).toBe('book')
    })
    and('網上還有東西就夾', () => { expect(shutAct('tongs', now({ closing: true, lit: true, onFire: 1 }))).toBe('tongs') })
    and('只剩他一個也不滑手機', () => { expect(shutAct('phone', now({ closing: true, alone: true }))).toBe('book') })
  })
  scenario('不管什麼情況，閉店時的每一拍都在做事，不會站著發呆', ({ then }) => {
    then('所有組合都是夾、搧、擦、帳本或（獨自時的）手機', () => {
      for (const b of beats) for (const alone of [false, true]) for (const closing of [false, true]) for (const lit of [false, true])
        for (const onFire of [0, 3]) for (const canWipe of [false, true]) for (let round = 0; round < 3; round++) {
          const a = shutAct(b, { alone, closing, lit, onFire, canWipe, round })
          expect(['tongs', 'fan', 'wipe', 'book', 'phone']).toContain(a)
          if (a === 'phone') expect(alone && !closing).toBe(true)
        }
    })
  })
})
