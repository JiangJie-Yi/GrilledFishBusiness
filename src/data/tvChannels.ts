// The televisions' channels (item 1886, the owner's 「樓上與樓下電視的台數與畫面品質要一致」): the one list, for the big set over the way in and the one upstairs alike.
// What's on each by the clock is game/world/doorTv's showOn; the pictures dining/doorTvShows and tvMoreShows. The first goes by the clock, as the shop's always did.
import type { Lang } from './i18n'

export type TvChannelId = 'general' | 'news' | 'weather' | 'sports' | 'cooking' | 'ocean' | 'coded'
export const TV_LIST: readonly { readonly id: TvChannelId; readonly name: Record<Lang, string> }[] = [
  { id: 'general', name: { zh: '綜合台', ja: '総合チャンネル', en: 'General' } },
  { id: 'news', name: { zh: '新聞台', ja: 'ニュースチャンネル', en: 'News' } },
  { id: 'weather', name: { zh: '氣象台', ja: '天気チャンネル', en: 'Weather' } },
  { id: 'sports', name: { zh: '體育台', ja: 'スポーツチャンネル', en: 'Sports' } },
  { id: 'cooking', name: { zh: '美食台', ja: 'グルメチャンネル', en: 'Food' } },
  { id: 'ocean', name: { zh: '海洋台', ja: '海のチャンネル', en: 'Ocean' } },
  // (the owner's 「樓上電視可以轉到色色的頻道」: coded, as such a channel is; what clears out of it now and then is a grilled fish, 「色香味」俱全. In the shop it's locked)
  { id: 'coded', name: { zh: '色香味台', ja: '深夜の味覚', en: 'After Dark' } },
]

/** what the food's, the sea's and the coded channel's pictures say */
export const TV_CAPTIONS: Record<Lang, {
  tonight: string
  dishes: readonly [string, string]
  steps: readonly [string, string, string]
  done: string
  sea: readonly [string, string, string]
  coded: string
  clear: string
  locked: string
  upstairs: string
}> = {
  zh: {
    tonight: '今晚就做這道', dishes: ['奶油醬燒鮭魚', '薑燒鯖魚'],
    steps: ['魚皮朝下，小火慢煎', '翻面，下醬汁', '收汁到發亮就起鍋'], done: '趁熱上桌',
    sea: ['鬼蝠魟，翼展可達七公尺', '沙丁魚群，靠轉向躲開獵食者', '珊瑚礁養活四分之一的海洋生物'],
    coded: '鎖碼中', clear: '深夜放毒：炭烤秋刀魚', locked: '本頻道店內不播', upstairs: '要看請上二樓',
  },
  ja: {
    tonight: '今夜の一品', dishes: ['鮭のバター醤油焼き', '鯖のしょうが焼き'],
    steps: ['皮から弱火でじっくり', '返して、たれを入れる', '照りが出たら出来上がり'], done: '熱々をどうぞ',
    sea: ['オニイトマキエイ、翼は七メートルにも', 'イワシの群れ、向きを変えて身を守る', 'サンゴ礁は海の生き物の四分の一を育む'],
    coded: 'スクランブル中', clear: '深夜の飯テロ：炭火のさんま', locked: '店内では放送できません', upstairs: '続きは二階で',
  },
  en: {
    tonight: "Tonight's dish", dishes: ['Butter-soy salmon', 'Ginger mackerel'],
    steps: ['Skin side down, low heat', 'Turn it, then the sauce', 'Off the heat once it shines'], done: 'Serve it hot',
    sea: ['Giant manta: up to seven metres across', 'Sardines turn together to dodge hunters', 'Reefs feed a quarter of all sea life'],
    coded: 'SCRAMBLED', clear: 'Midnight cravings: charcoal saury', locked: 'Not shown in the shop', upstairs: 'Try the set upstairs',
  },
}
