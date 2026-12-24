import type { Lang } from './i18n'

/** (item 1913) what the FPS panel says (scene/render/fpsPanel): short, for whoever's playing and not only for whoever wrote it */
type Texts = {
  /** what holds it up (game/system/frameCost's heldUpBy) */
  fine: (busy: string, room: string) => string
  held: string
  cpu: (busy: string, who: string, ms: string) => string
  gpu: (busy: string, who: string, ms: string) => string
  sending: (draws: number) => string
  wait: string
  average: (fps: string) => string
  low: (fps: string) => string
  heads: readonly [string, string, string, string]
  family: { game: string; shadow: string; solid: string; ink: string; clear: string; page: string; wait: string; total: string }
  part: { run: string; place: string; hooks: string; pick: string; things: string; people: string; thingInk: string; peopleInk: string; clear: string; pictures: string; paint: string; redraw: string }
  heavy: string
  worst: (seconds: string) => string
  lasted: (ms: string) => string
  news: readonly [(n: number) => string, (n: number) => string, (n: number) => string]
  zone: { near: string; middle: string; far: string }
  rest: string
  moving: string
  key: string
  drawn: (tier: string, percent: number, held: boolean) => string
  tier: { high: string; medium: string; low: string }
  spared: (n: number) => string
  comma: string
  many: (n: number) => string
}

const wan = (word: string) => (n: number) => (n >= 1e4 ? `${(n / 1e4).toFixed(n >= 1e6 ? 0 : 1)}${word}` : `${Math.round(n)}`)

export const FRAME_TEXT: Record<Lang, Texts> = {
  zh: {
    fine: (busy, room) => `順暢：一格花 ${busy} 毫秒，還有 ${room} 毫秒的餘裕`,
    held: '太慢了，自動限在每秒 30 格',
    cpu: (busy, who, ms) => `卡在處理器：一格要 ${busy} 毫秒，最多的是${who}（${ms}）`,
    gpu: (busy, who, ms) => `卡在顯示卡：一格要 ${busy} 毫秒，最多的是${who}（${ms}）`,
    sending: (n) => `卡在瀏覽器送圖：一格要畫 ${n} 次`,
    wait: '量測中',
    average: (fps) => `平均 ${fps} FPS`,
    low: (fps) => `最差 1% ${fps} FPS`,
    heads: ['處理器', '顯示卡', '繪製', '三角面'],
    family: { game: '遊戲', shadow: '影子', solid: '本體', ink: '描線', clear: '透明', page: '網頁', wait: '等待', total: '合計' },
    part: { run: '運算', place: '位置', hooks: '場景', pick: '挑選', things: '擺設', people: '人物', thingInk: '擺設', peopleInk: '人物', clear: '煙、玻璃、光', pictures: '螢幕裡的畫面', paint: '排版', redraw: '更新' },
    heavy: '運算最花的',
    worst: (s) => `最慢的一格（${s} 秒前）`,
    lasted: (ms) => `${ms} 毫秒：`,
    news: [(n) => `新編 ${n} 個著色程式`, (n) => `新送 ${n} 張貼圖`, (n) => `新送 ${n} 個形狀`],
    zone: { near: '近看', middle: '中間', far: '遠看' },
    rest: '鏡頭停著',
    moving: '鏡頭在動',
    key: '平均／最差 1%',
    drawn: (tier, p, held) => `畫質${tier}，解析度 ${p}%${held ? '，限 30 格' : ''}`,
    tier: { high: '高', medium: '中', low: '低' },
    spared: (n) => `少畫 ${n} 次`,
    comma: '、',
    many: wan('萬'),
  },
  ja: {
    fine: (busy, room) => `快調：1コマ ${busy} ミリ秒、残り ${room} ミリ秒`,
    held: '重いため、毎秒30コマに抑えています',
    cpu: (busy, who, ms) => `CPUが遅れ：1コマ ${busy} ミリ秒、最多は${who}（${ms}）`,
    gpu: (busy, who, ms) => `GPUが遅れ：1コマ ${busy} ミリ秒、最多は${who}（${ms}）`,
    sending: (n) => `ブラウザの転送が遅れ：1コマ ${n} 回の描画`,
    wait: '計測中',
    average: (fps) => `平均 ${fps} FPS`,
    low: (fps) => `下位1% ${fps} FPS`,
    heads: ['CPU', 'GPU', '描画', '三角形'],
    family: { game: 'ゲーム', shadow: '影', solid: '本体', ink: '輪郭線', clear: '半透明', page: 'ページ', wait: '待ち', total: '合計' },
    part: { run: '計算', place: '位置', hooks: '場面', pick: '選別', things: '家具', people: '人物', thingInk: '家具', peopleInk: '人物', clear: '煙・ガラス・光', pictures: '画面の中の絵', paint: 'レイアウト', redraw: '更新' },
    heavy: '重い計算',
    worst: (s) => `最長の1コマ（${s} 秒前）`,
    lasted: (ms) => `${ms} ミリ秒：`,
    news: [(n) => `シェーダー ${n} 個を新規`, (n) => `画像 ${n} 枚を新規`, (n) => `形状 ${n} 個を新規`],
    zone: { near: '近く', middle: '中間', far: '遠く' },
    rest: '静止',
    moving: '移動中',
    key: '平均／下位1%',
    drawn: (tier, p, held) => `画質${tier}、解像度 ${p}%${held ? '、30コマ制限' : ''}`,
    tier: { high: '高', medium: '中', low: '低' },
    spared: (n) => `描画 ${n} 回を省略`,
    comma: '、',
    many: wan('万'),
  },
  en: {
    fine: (busy, room) => `Smooth: ${busy} ms a frame, ${room} ms to spare`,
    held: 'Too slow: held to 30 frames a second',
    cpu: (busy, who, ms) => `Processor: ${busy} ms a frame, mostly ${who} (${ms})`,
    gpu: (busy, who, ms) => `Graphics card: ${busy} ms a frame, mostly ${who} (${ms})`,
    sending: (n) => `The browser is behind, passing on ${n} draws a frame`,
    wait: 'Measuring',
    average: (fps) => `Average ${fps} FPS`,
    low: (fps) => `Lowest 1% ${fps} FPS`,
    heads: ['CPU', 'GPU', 'Draws', 'Tris'],
    family: { game: 'game', shadow: 'shadows', solid: 'solid', ink: 'outlines', clear: 'see-through', page: 'page', wait: 'waiting', total: 'in all' },
    part: { run: 'logic', place: 'places', hooks: 'scene', pick: 'picking', things: 'things', people: 'people', thingInk: 'things', peopleInk: 'people', clear: 'smoke, glass, light', pictures: 'pictures on screens', paint: 'layout', redraw: 'updates' },
    heavy: 'Heaviest logic',
    worst: (s) => `Longest frame (${s} s ago)`,
    lasted: (ms) => `${ms} ms: `,
    news: [(n) => `${n} new shaders`, (n) => `${n} new pictures`, (n) => `${n} new shapes`],
    zone: { near: 'Near', middle: 'Middle', far: 'Far' },
    rest: 'At rest',
    moving: 'Moving',
    key: 'Average / lowest 1%',
    drawn: (tier, p, held) => `Quality ${tier}, ${p}% resolution${held ? ', held to 30' : ''}`,
    tier: { high: 'high', medium: 'medium', low: 'low' },
    spared: (n) => `${n} draws spared`,
    comma: ', ',
    many: (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : `${Math.round(n)}`),
  },
}
/** the heaviest of the shop's workings by what they do, for the dev server's list (scene/render/loopTimes tells them by their component); any other by its own
 * name */
export const LOOP_NAMES: Record<string, Record<Lang, string>> = {
  GuestBar3DImpl: { zh: '客人與外場', ja: '客とホール', en: 'Customers and servers' },
  RoastingImpl: { zh: '廚房與火', ja: '厨房と火', en: 'Kitchen and fire' },
  Boss: { zh: '老闆', ja: '店主', en: 'The owner' },
  StaffFigureImpl: { zh: '員工動作', ja: '店員の動き', en: 'Staff motion' },
  FolkFigureImpl: { zh: '客人動作', ja: '客の動き', en: 'Customer motion' },
  WorldBatch: { zh: '合併場景', ja: '場面の結合', en: 'Merged room' },
  ShadowPacer: { zh: '影子排程', ja: '影の順番', en: 'Shadow turns' },
  LightFlares: { zh: '燈的光暈', ja: '灯りの光芒', en: 'Lamp flares' },
  OccluderFade: { zh: '擋住時變淡', ja: '遮る物を薄く', en: 'See-past fading' },
  SteamImpl: { zh: '蒸氣', ja: '湯気', en: 'Steam' },
  Movable: { zh: '擺設位置', ja: '家具の位置', en: 'Pieces placed' },
  Scene: { zh: '鏡頭與場景', ja: 'カメラと場面', en: 'Camera and scene' },
  Html: { zh: '名牌與提示', ja: '名札と案内', en: 'Tags and tips' },
}
