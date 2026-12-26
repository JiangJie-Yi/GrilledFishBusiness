import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { comesAlone, comesAt, familyShare, isChild, kindOf, NEVER_ALONE, WITH_CHILD } from '@/data/guests'

const at = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }

// (item 1685, the owner's 「然後通常小學生不會自己來，都是長輩帶(爺孫or爸媽帶)」)
feature('小學生由長輩帶來，不自己一個人進店', () => {
  scenario('一個人進來的客人（入座、長凳、外帶、打電話）不會是小學生', ({ then, and }) => {
    then('放學後與晚餐時間，二萬個號碼裡一個人進來的沒有小學生', () => {
      for (const t of ['16:45', '17:30', '18:45', '19:15']) {
        for (let id = 1; id <= 20000; id++) if (comesAlone(id, at(t))) expect(isChild(id)).toBe(false)
      }
    })
    // (item 1946: the girls too)
    and('但那個時間小學生本來是會來的（跟著大人），男生女生都有', () => {
      for (const k of ['kid', 'kidGirl'] as const) {
        let kids = 0
        for (let id = 1; id <= 20000; id++) if (comesAt(id, at('17:30')) && kindOf(id).kind === k) kids++
        expect(kids, k).toBeGreaterThan(0)
      }
    })
    and('其他客人照舊：一個人會來的，一個人還是會來', () => {
      for (let id = 1; id <= 5000; id++) if (!NEVER_ALONE.has(kindOf(id).kind)) expect(comesAlone(id, at('20:00'))).toBe(comesAt(id, at('20:00')))
    })
  })
  scenario('帶小孩來的是爸媽或爺爺奶奶', ({ then, and }) => {
    then('帶小孩的大人：家庭主婦、上班族、OL、公務員、中年大叔（爸媽），老爺爺、老奶奶、阿嬤（爺孫）', () => {
      for (const k of ['housewife', 'salaryman', 'officeLady', 'civilServant', 'uncle', 'grandpa', 'grandma', 'ama'] as const) expect(WITH_CHILD.has(k)).toBe(true)
      for (const k of ['kid', 'kidGirl'] as const) expect(WITH_CHILD.has(k)).toBe(false)
    })
    and('放學後的兩人組六成是大人帶小孩，晚餐四成，之後沒有', () => {
      expect(familyShare(at('17:30'))).toBe(0.6)
      expect(familyShare(at('19:45'))).toBe(0.4)
      expect(familyShare(at('22:15'))).toBe(0)
    })
  })
})
