import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { fireAct } from '@/game/staff/bossChores'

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
