import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { HOUSE_STAFF, JP_GIVEN, JP_ROMAJI, JP_SURNAMES, personName, TW_GIVEN, TW_ROMAN, TW_SURNAMES } from '@/data/people'

feature('員工的名字在英文介面拼成英文', () => {
  scenario('每個姓、每個名都拼得出來', ({ then, and }) => {
    then('日本的姓與名都有羅馬字', () => {
      const all = [...JP_SURNAMES, ...Object.values(JP_GIVEN).flatMap((a) => Object.values(a).flat())]
      expect(all.filter((n) => !JP_ROMAJI[n])).toEqual([])
    })
    and('台灣的姓與名的每個字都有拼音', () => {
      const chars = [...TW_SURNAMES, ...Object.values(TW_GIVEN).flatMap((a) => Object.values(a).flat(2))].join('')
      expect([...new Set(chars)].filter((c) => !TW_ROMAN[c])).toEqual([])
    })
  })
  scenario('店裡自己的二廚與外場也有名字（第 1245 項）', ({ then, and }) => {
    then('中文、日文、英文都有', () => {
      const chef = HOUSE_STAFF.get('house-chef')!, server = HOUSE_STAFF.get('house-server')!
      expect([chef.role, server.role]).toEqual(['chef', 'server'])
      expect(['zh', 'ja', 'en'].map((l) => personName(chef, l as 'zh' | 'ja' | 'en'))).toEqual(['大野 誠一', '大野 誠一', 'Seiichi Ono'])
      expect(personName(server, 'en')).toBe('Kazuhiko Kojima')
    })
    and('雇來的人不會跟他們同名（姓與名都不在抽名字的名單裡）', () => {
      const pool = new Set([...JP_SURNAMES, ...Object.values(JP_GIVEN).flatMap((a) => Object.values(a).flat())])
      for (const w of HOUSE_STAFF.values()) expect(w.zh.split(' ').filter((n) => pool.has(n))).toEqual([])
    })
  })
  scenario('名在前、姓在後', ({ then, and }) => {
    then('太田 健二 → Kenji Ota', () => { expect(personName({ zh: '太田 健二', ja: '太田 健二' }, 'en')).toBe('Kenji Ota') })
    and('林冠鈞 → Kuan-chun Lin（護照的拼法）', () => { expect(personName({ zh: '林冠鈞', ja: '林 冠鈞' }, 'en')).toBe('Kuan-chun Lin') })
    and('中文、日文照原本', () => {
      expect(personName({ zh: '林冠鈞', ja: '林 冠鈞' }, 'zh')).toBe('林冠鈞')
      expect(personName({ zh: '林冠鈞', ja: '林 冠鈞' }, 'ja')).toBe('林 冠鈞')
    })
  })
})
