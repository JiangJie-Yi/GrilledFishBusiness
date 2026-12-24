// 電視的頻道（店主第 1886 項：「樓上與樓下電視的台數與畫面品質要一致」「樓上電視可以轉到色色的頻道」）
import { expect } from 'vitest'
import { TV_CAPTIONS, TV_LIST } from '@/data/tvChannels'
import { TV_LINES } from '@/data/tvLines'
import { TV_CHANNELS, nextChannel } from '@/game/staff/dormTv'
import { channelWords, showOn, tvShowAt } from '@/game/world/doorTv'
import { tvMix } from '@/game/world/tvSound'
import { newScore, scoreStep, tvTopic } from '@/game/world/tvWatch'
import { feature, scenario } from './bdd'

const at = (h: number, m = 0) => h * 60 + m

feature('樓上樓下的電視是同一份頻道', () => {
  scenario('一直按右鍵換台', ({ given, then, and }) => {
    given('樓上樓下共用同一份頻道表', () => {})
    then('每按一次換下一台，輪完一圈回到第一台', () => {
      let ch = 0
      const seen: string[] = []
      for (let i = 0; i < TV_CHANNELS; i++) { seen.push(TV_LIST[ch].id); ch = nextChannel(ch) }
      expect(ch).toBe(0)
      expect(new Set(seen).size).toBe(TV_LIST.length)
    })
    and('每一台中日英都有台名', () => { for (const c of TV_LIST) for (const l of ['zh', 'ja', 'en'] as const) expect(c.name[l].length).toBeGreaterThan(0) })
  })
  scenario('各台播自己的節目', ({ given, then, and }) => {
    const of = (id: string) => TV_LIST.findIndex((c) => c.id === id)
    given('一整天', () => {})
    then('第一台照時間播（整點插播天氣、傍晚職棒），跟以前一樣', () => { for (let m = 0; m < 1440; m += 5) expect(showOn(0, m)).toBe(tvShowAt(m)) })
    and('體育台：開賽前直擊、比賽中轉播、其他時間體育新聞，整點也不插播天氣', () => {
      expect([at(17), at(18), at(21, 5), at(23), at(3), at(10)].map((m) => showOn(of('sports'), m))).toEqual(['pregame', 'baseball', 'baseball', 'sports', 'sports', 'sports'])
    })
    and('新聞、氣象、美食、海洋、色香味台整天都是自己的', () => { for (const id of ['news', 'weather', 'cooking', 'ocean', 'coded'] as const) for (let m = 0; m < 1440; m += 30) expect(showOn(of(id), m)).toBe(id) })
    and('角落的台號從 1 數起', () => { expect(channelWords(of('cooking'), at(20), 'zh')).toEqual({ no: 5, name: '美食台', now: null }) })
  })
  scenario('轉到別台時', ({ given, when, then, and }) => {
    const s = newScore()
    let came = false
    given('正在看職棒', () => { scoreStep(s, 9, at(18), 'baseball') })
    when('轉到美食台，這段時間有人得分', () => { for (let m = at(18); m < at(21); m++) came ||= scoreStep(s, 9, m, 'cooking') })
    then('沒有人會知道得分', () => { expect(came).toBe(false) })
    and('看的人聊的是美食台，不是球賽', () => { expect(tvTopic(9, at(19, 30), 'cooking').keys).toEqual(['cooking']) })
    and('新的三台與「誰轉台了」每種語言都有話說', () => { for (const k of ['cooking', 'ocean', 'coded', 'switched']) for (const l of TV_LINES[k].any) expect(l.every((x) => x.length > 0)).toBe(true) })
  })
  scenario('色香味台', ({ given, then, and }) => {
    given('樓下店裡有小孩', () => {})
    then('樓下鎖著、沒有聲音，字卡請人上二樓看', () => { expect(tvMix('coded')).toEqual({ crowd: 0, talk: 0, tune: 0 }); expect(TV_CAPTIONS.zh.locked).toContain('店內不播') })
    and('樓上是鎖碼畫面，偶爾清楚一下，看到的是烤魚', () => { expect(TV_CAPTIONS.zh.clear).toContain('秋刀魚') })
  })
})
