// The words on the shop's TV over the way in (item 1598, the owner's 「這邊塞一台電視」): the ball clubs (made up: no real club's name or mark),
// the news' headlines (made up, the shop's Osaka's, item 2038: a harbour, the stalls by the river, the subway, a shrine's fair), and the screen's own labels, in the page's
// three languages. game/world/doorTv puts them together; shops/grill/dining/doorTvShows draws them.
import type { Lang } from './i18n'

/** the clubs: the home town's own (the Currents, 黑潮: the warm current past the coast to the south) and the three that come to play them */
export type TvTeam = 'cur' | 'cyp' | 'mun' | 'egr'
export const TV_TEAMS: Record<TvTeam, { short: Record<Lang, string>; long: Record<Lang, string>; colour: string; trim: string }> = {
  cur: { short: { zh: '黑潮', ja: '黒潮', en: 'CUR' }, long: { zh: '黑潮', ja: '黒潮', en: 'Currents' }, colour: '#1d3f7a', trim: '#e8eef8' },
  cyp: { short: { zh: '紅檜', ja: '紅檜', en: 'CYP' }, long: { zh: '紅檜', ja: '紅檜', en: 'Cypress' }, colour: '#9c2b25', trim: '#f2d48a' },
  mun: { short: { zh: '山羌', ja: 'キョン', en: 'MUN' }, long: { zh: '山羌', ja: 'キョン', en: 'Muntjacs' }, colour: '#8a5a2b', trim: '#f4e6c8' },
  egr: { short: { zh: '白鷺', ja: '白鷺', en: 'EGR' }, long: { zh: '白鷺', ja: '白鷺', en: 'Egrets' }, colour: '#1f7a72', trim: '#f6f6f0' },
}

/** what the picture beside the newsreader shows with a headline */
export type TvPicture = 'harbour' | 'market' | 'road' | 'train' | 'temple' | 'rubbish' | 'bento' | 'ballpark' | 'weather'
/** the news' own headlines (each a picture), the ball game's result and tomorrow's weather put among them as the night goes */
export const TV_HEADLINES: { pic: TvPicture; text: Record<Lang, string> }[] = [
  { pic: 'harbour', text: { zh: '漁港清晨卸魚 鯖魚量多價穩', ja: '漁港の朝の水揚げ サバ豊漁で値も安定', en: 'Plenty of mackerel landed at dawn' } },
  { pic: 'market', text: { zh: '河邊屋台人潮回籠 攤商延長營業', ja: '川沿いの屋台に人出戻る 営業時間を延長', en: 'Riverside stalls busy, open late again' } },
  { pic: 'rubbish', text: { zh: '垃圾車收運時間調整 請留意新時段', ja: 'ゴミ収集車の時間が変わります', en: 'Rubbish truck times are changing' } },
  { pic: 'road', text: { zh: '高速公路夜間施工 部分路段封閉', ja: '高速道路で夜間工事 一部通行止め', en: 'Night roadworks close part of the freeway' } },
  { pic: 'train', text: { zh: '地下鐵週末延長營運至凌晨', ja: '地下鉄 週末は深夜まで運行延長', en: 'Subway runs late at weekends' } },
  { pic: 'temple', text: { zh: '神社緣日週日登場 懷舊小吃吸客', ja: '神社の縁日が日曜に 昔ながらの屋台の味', en: 'Shrine fair on Sunday: old-time snacks' } },
  { pic: 'bento', text: { zh: '超商推烤魚便當 上班族搶購', ja: 'コンビニの焼き魚弁当が人気', en: 'Grilled fish bento sells out' } },
]

/** the screen's own labels */
export const TV_WORDS: Record<Lang, {
  /** each programme's name, as its corner tag and the pointer's tip have it */
  shows: { pregame: string; baseball: string; sports: string; late: string; morning: string; midday: string; evening: string; weather: string }
  live: string
  /** (item 1921) its sound off */
  muted: string
  /** the ticker's label (the news' running words) */
  flash: string
  /** the half inning, the game before its first pitch and after its last out */
  inning: (n: number, top: boolean) => string
  pre: string
  final: string
  /** the ball park, and the first pitch's time */
  park: string
  firstPitch: (hhmm: string) => string
  /** the replay's tag, the night's result as a headline */
  replay: string
  result: (winner: string, loser: string, w: number, l: number) => string
  /** the weather: its title, the city, the day it's for (tomorrow, or today after midnight), the sky, when a shower comes, the rain's chance */
  weather: string
  city: string
  when: (tomorrow: boolean) => string
  date: (month: number, date: number, weekday: number) => string
  sky: { clear: string; cloudy: string; shower: string; rain: string; typhoon: string; thunder: string }
  showerFrom: (hour: number) => string
  rain: string
  /** tomorrow's weather as a headline */
  forecast: (tomorrow: boolean, sky: string, rain: number) => string
}> = {
  zh: {
    shows: { pregame: '賽前直擊', baseball: '職棒轉播', sports: '體育新聞', late: '深夜新聞', morning: '晨間新聞', midday: '午間新聞', evening: '晚間新聞', weather: '天氣預報' },
    live: '現場直播',
    muted: '靜音',
    flash: '快訊',
    inning: (n, top) => `${n}局${top ? '上' : '下'}`,
    pre: '賽前',
    final: '終場',
    park: '海灣球場',
    firstPitch: (t) => `今晚 ${t} 開打`,
    replay: '精華重播',
    result: (w, l, a, b) => `職棒 ${w} ${a}：${b} 擊敗${l}`,
    weather: '天氣預報',
    city: '大阪',
    when: (t) => (t ? '明天' : '今天'),
    date: (m, d, wd) => `${m}/${d}（${'日一二三四五六'[wd]}）`,
    sky: { clear: '晴天', cloudy: '多雲', shower: '多雲 短暫陣雨', rain: '陰天 有雨', typhoon: '颱風 強風豪雨', thunder: '午後雷陣雨' },
    showerFrom: (h) => `約 ${h} 點起有陣雨`,
    rain: '降雨機率',
    forecast: (t, s, r) => `${t ? '明天' : '今天'}大阪 ${s} 降雨機率 ${r}%`,
  },
  ja: {
    shows: { pregame: '試合前中継', baseball: 'プロ野球中継', sports: 'スポーツニュース', late: '深夜ニュース', morning: '朝のニュース', midday: '昼のニュース', evening: '夜のニュース', weather: '天気予報' },
    live: '生中継',
    muted: '消音',
    flash: '速報',
    inning: (n, top) => `${n}回${top ? '表' : '裏'}`,
    pre: '試合前',
    final: '試合終了',
    park: '海湾球場',
    firstPitch: (t) => `${t} 試合開始`,
    replay: 'ハイライト',
    result: (w, l, a, b) => `プロ野球 ${w}が${l}に ${a}－${b} で勝利`,
    weather: '天気予報',
    city: '大阪',
    when: (t) => (t ? '明日' : '今日'),
    date: (m, d, wd) => `${m}/${d}（${'日月火水木金土'[wd]}）`,
    sky: { clear: '晴れ', cloudy: 'くもり', shower: 'くもり 一時雨', rain: '雨', typhoon: '台風 暴風雨', thunder: '午後 雷雨' },
    showerFrom: (h) => `${h}時ごろから一時雨`,
    rain: '降水確率',
    forecast: (t, s, r) => `${t ? '明日' : '今日'}の大阪 ${s} 降水確率 ${r}%`,
  },
  en: {
    shows: { pregame: 'PRE-GAME', baseball: 'BASEBALL', sports: 'SPORTS NEWS', late: 'LATE NEWS', morning: 'MORNING NEWS', midday: 'MIDDAY NEWS', evening: 'EVENING NEWS', weather: 'WEATHER' },
    live: 'LIVE',
    muted: 'MUTE',
    flash: 'NEWS',
    inning: (n, top) => `${top ? 'TOP' : 'BOT'} ${n}`,
    pre: 'PRE-GAME',
    final: 'FINAL',
    park: 'BAY PARK',
    firstPitch: (t) => `FIRST PITCH ${t}`,
    replay: 'HIGHLIGHTS',
    result: (w, l, a, b) => `Baseball: ${w} beat ${l} ${a}-${b}`,
    weather: 'WEATHER',
    city: 'OSAKA',
    when: (t) => (t ? 'TOMORROW' : 'TODAY'),
    date: (m, d, wd) => `${['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][wd]} ${m}/${d}`,
    sky: { clear: 'Fair', cloudy: 'Cloudy', shower: 'Showers', rain: 'Rain', typhoon: 'Typhoon', thunder: 'Thunderstorms' },
    showerFrom: (h) => `Showers from about ${h}:00`,
    rain: 'RAIN',
    forecast: (t, s, r) => `${t ? 'Tomorrow' : 'Today'} in Osaka: ${s}, ${r}% chance of rain`,
  },
}
