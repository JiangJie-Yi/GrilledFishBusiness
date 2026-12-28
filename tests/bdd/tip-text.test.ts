import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { tipIn } from '@/data/tipText'
import { RICE_IDS, RICE_SHELVES } from '@/data/rice'
import { binHints, riceBestFor, SACK_HINTS, sackCardUi, sackTitle, shelfUi } from '@/data/riceText'
import { KEY_HELP, keyHelp } from '@/data/registerKeys'
import { manualKeys, REGISTER_MANUAL } from '@/data/registerManual'

feature('滑鼠指著東西時的標籤（日文、英文）', () => {
  scenario('寫成中文的名稱與說明照網頁語言顯示', ({ then, and }) => {
    then('名稱翻過去', () => {
      expect(tipIn('飯桶', 'en')).toBe('Rice tub')
      expect(tipIn('飯桶', 'ja')).toBe('おひつ')
    })
    and('說明裡帶數字的照樣翻', () => {
      expect(tipIn('剩 120/200・點一下抽一張', 'en')).toBe('120/200 left · Click to take one')
      expect(tipIn('煮飯中⋯⋯還要 12 秒', 'ja')).toBe('炊飯中……あと 12 秒')
    })
    and('庫存的說明（幾樣東西各幾份）也翻', () => {
      expect(tipIn('馬鈴薯 3・地瓜 0｜點一下看常溫區的庫存', 'en')).toBe('Potato 3 · Sweet potato 0｜Click for the larder')
      expect(tipIn('剩 8 份・做飯糰的主食・點一下開常溫區補貨', 'ja')).toBe('残り 8 人前・おにぎりのご飯・クリックで常温を補充')
    })
    and('｜ 後面的操作提示各自翻', () => {
      expect(tipIn('使用中：裡面有人｜點一下開關（有人時會敲門）', 'en')).toBe('Occupied｜Click to open or shut (knocks if occupied)')
    })
  })
  scenario('英文介面不留中文：店裡擺設、廚房、碗盤的標籤都翻得到（第 1938 項）', ({ then, and }) => {
    then('玄關、神龕、儲藏室、吧台上的東西', () => {
      for (const l of ['玄關拉門｜點一下拉開，一直開著', '供花・榊與小菊｜平安：客人更有耐心，等比較久才走｜點一下換一組花', '儲藏室｜只有倉儲員工進出｜點裡面的貨看飲料庫存', '筷架｜靛藍釉的筷架，黑漆塗箸擱在上面']) expect(tipIn(l, 'en'), l).not.toMatch(/[\u3400-\u9fff]/)
    })
    and('神棚的酒壺：還有幾瓶清酒可以供、沒有了、已經供上（第 2027 項）', () => {
      expect(tipIn('點一下供清酒（用 1 瓶，剩 12 瓶）', 'en')).toBe('Click to offer sake (uses 1 bottle, 12 left)')
      expect(tipIn('點一下供清酒（用 1 瓶，剩 12 瓶）', 'ja')).toBe('クリックで日本酒を供える（1本使用、残り 12 本）')
      for (const l of ['清酒沒有了，點一下去補貨', '已經供上了，祝福還在']) for (const lang of ['ja', 'en'] as const) expect(tipIn(l, lang), l).not.toMatch(lang === 'en' ? /[\u3400-\u9fff]/ : /[點經還]/)
    })
    and('帶數字的：飲料櫃的溫度、砧板、碗櫃、保溫的外帶', () => {
      expect(tipIn('現在 6℃（設定 4℃）', 'en')).toBe('Now 6℃ (set to 4℃)')
      expect(tipIn('食材 3/10｜點一下打開冷凍區', 'en')).toBe('3/10 on the board｜Click for the freezer')
      expect(tipIn('筷子 24/30 雙（10 雙一束，3 束）｜點一下關上', 'ja')).toBe('箸 24/30 膳（10 膳ずつ 3 束）｜クリックで閉める')
      expect(tipIn('外送用的保溫袋（とどけ丸）｜裡面有 2 袋打包好的外帶｜點一下打開', 'en')).toBe('A delivery rider’s warm bag (Todokemaru)｜2 packed takeaways in it｜Click to open')
    })
    and('電鍋裡是哪一種米的飯、剩多少（第 2021 項）', () => {
      expect(tipIn('保溫中・越光飯剩 1.2 kg（生米重）｜點一下掀開鍋蓋', 'ja')).toBe('保温中・コシヒカリ 残り 1.2 kg（生米）｜クリックで蓋を開ける')
      expect(tipIn('保溫中・龍之瞳飯剩 940 g（生米重）', 'en')).toBe('Keeping warm · Inochi-no-Ichi, 940 g left (dry weight)')
    })
    // (item 2021: data/riceText's own words, said in the page's language: nothing of another's in them)
    and('白米桶與旁邊的米袋（第 1952、2021 項）：一句話說得完，每種米、每種語言都沒有別的語言的字', () => {
      expect(sackTitle('mizukagami', 'zh')).toBe('水鏡 滋賀 5 kg')
      expect(sackTitle('mizukagami', 'zh', '3.2 kg')).toBe('水鏡 滋賀 剩 3.2 kg')
      expect(sackTitle('koshi', 'ja', '940 g')).toBe('コシヒカリ 兵庫・丹波篠山 残り 940 g')
      expect(sackTitle('inochi', 'en')).toBe('Inochi-no-Ichi, Kawachinagano, 2 kg')
      expect(binHints('koshi', '3.1 kg', 2, 'zh')).toEqual(['越光 剩 3.1 kg', '還有 2 袋沒開'])
      expect(binHints('hino', null, 0, 'zh')).toEqual(['桶裡沒有米了', '沒有整袋的米了'])
      for (const id of RICE_IDS) {
        const words = (l: 'zh' | 'ja' | 'en') => {
          const card = sackCardUi(l), shelf = shelfUi(l)
          return [sackTitle(id, l), sackTitle(id, l, '3.2 kg'), ...binHints(id, '3.2 kg', 1, l), ...binHints(id, null, 0, l), riceBestFor(id, l), ...Object.values(SACK_HINTS).map((h) => h[l]),
            card.of(5), card.bowl(80), card.when('3.2 kg', '1.7 kg'), card.after(id), shelf.all('14.2 kg'), shelf.have(0, 0), shelf.have(2, 1), shelf.best(id), shelf.buyTip(id, '¥2,980'),
            ...[...Object.values(card), ...Object.values(shelf)].filter((v) => typeof v === 'string'), ...RICE_SHELVES.map((s) => s.says[l])]
        }
        for (const s of words('en')) expect(s, s).not.toMatch(/[\u3040-\u30ff\u3400-\u9fff]/)
        for (const s of words('zh')) expect(s, s).not.toMatch(/[\u3041-\u309f\u30a1-\u30fa]/)
        for (const s of words('ja')) expect(s, s).not.toMatch(/[裡邊倒這]/)
      }
    })
  })
  scenario('收銀機每個鍵的說明、說明書每一頁都有三種語言（第 1938 項）', ({ then, and }) => {
    then('按鍵：英文裡沒有中文，部門的名稱也翻', () => {
      for (const id of Object.keys(KEY_HELP)) expect(keyHelp(id, 'en', { name: '燒烤', price: 'NT$80' }), id).not.toMatch(/[\u3400-\u9fff]/)
      expect(keyHelp('D1', 'en', { name: '燒烤', price: 'NT$80' })).toBe('Department Grill: rings up the amount keyed in, or NT$80 if none')
      expect(keyHelp('D1', 'ja', { name: '燒烤', price: '¥380' })).toContain('焼き物')
    })
    and('說明書：標題、步驟、按鍵的名字', () => {
      for (const p of REGISTER_MANUAL) for (const t of [p.title.en, ...p.steps.flatMap((s) => [s.text.en, manualKeys(s.keys, 'en')])]) expect(t, t).not.toMatch(/[\u3400-\u9fff]/)
      expect(manualKeys('數字 → 部門 1–4', 'ja')).toBe('数字 → 部門 1–4')
      expect(manualKeys('數字 → 部門 1–4', 'zh')).toBe('數字 → 部門 1–4')
    })
  })
  scenario('洗手間的擦手紙、洗手乳、衛生紙還剩多少，也照語言顯示', ({ then, and }) => {
    then('擦手紙與洗手乳', () => {
      expect(tipIn('點一下抽一張擦手紙・還有 120 張', 'en')).toBe('Click to take a paper towel · 120 left')
      expect(tipIn('按一下擠一下・還有 248 下', 'ja')).toBe('押すと1回分出る・残り 248 回')
    })
    and('用完了、換備品', () => {
      expect(tipIn('空了！點一下換上補充包（備品 2 包）', 'en')).toBe('Empty! Click to put a refill in (2 spare)')
      expect(tipIn('抽取衛生紙 / 轉動紙捲・還夠 12 位客人用', 'en')).toBe('Pull a sheet / turn the roll · Enough for 12 more')
    })
  })
  scenario('碗盤架與瀝水籃的盤子數量也照語言顯示', ({ then }) => {
    then('碗盤架', () => {
      expect(tipIn('大皿 70・長角皿 64・丸皿 30・豆皿 24｜全店 188/200・矮架 20｜使用中 6・水槽 3・洗碗機 0・瀝水籃 3', 'en'))
        .toBe('Platters 70 · Long plates 64 · Round plates 30 · Small plates 24｜All racks 188/200 · Low rack 20｜In use 6 · Sink 3 · Washer 0 · Drainer 3')
      expect(tipIn('3/6 個盤子・還要 12 秒瀝乾', 'ja')).toBe('皿 3/6・あと 12 秒で乾く')
    })
  })
  scenario('門口石燈籠、它的蠟燭與火柴盒的標籤兩行講完，也照語言顯示（第 1652、1811 項）', ({ then, and }) => {
    then('點著或熄著、蠟燭燒了幾 %，點一下打開或關上', () => {
      expect(tipIn('點著・已燒 37%｜點一下：打開', 'en')).toBe('Lit · 37% burnt｜Click: open it')
      expect(tipIn('熄著・已燒 4%｜點一下：關上', 'ja')).toBe('消えている・4% 燃えた｜クリック：閉める')
    })
    and('門開著的蠟燭：點一下捏熄、拖火柴盒過來點燃、燒完了請老闆去倉庫拿新的', () => {
      expect(tipIn('已燒 37%｜點一下：捏熄', 'en')).toBe('37% burnt｜Click: pinch it out')
      expect(tipIn('已燒 37%｜拖火柴盒過來：點燃', 'ja')).toBe('37% 燃えた｜マッチ箱をここへドラッグ：灯す')
      expect(tipIn('蠟燭燒完了｜點一下：請老闆換新的', 'en')).toBe('The candle has burnt down｜Click: ask the owner for a new one')
      expect(tipIn('蠟燭燒完了｜已請老闆去倉庫拿', 'ja')).toBe('ろうそくは燃え尽きた｜店主に頼んだ、倉庫から持ってくる')
      expect(tipIn('【石燈籠】蠟燭', 'en')).toBe('[Stone lantern] Candle')
    })
    and('火柴盒還剩幾根、拖到蠟燭上點燃、缺什麼', () => {
      expect(tipIn('這盒剩 12 根｜拖到蠟燭上：點燃', 'ja')).toBe('この箱は残り 12 本｜ろうそくへドラッグ：灯す')
      expect(tipIn('放開：點燃', 'en')).toBe('Let go: light it')
      expect(tipIn('這盒空了｜沒有火柴了：到庫存補貨', 'en')).toBe('This box is empty｜No matches: restock them')
      expect(tipIn('【石燈籠】火柴盒', 'ja')).toBe('【石灯籠】マッチ箱')
    })
  })
  scenario('門口石燈籠：老闆在路上、去倉庫拿新蠟燭、在窗前點或換的標籤也照語言顯示（第 1782、1811 項）', ({ then, and }) => {
    then('老闆在路上', () => {
      expect(tipIn('熄著・已燒 20%｜老闆正要去點・點一下：打開', 'en')).toBe('Out · 20% burnt｜The owner is on his way to light it · Click: open it')
      expect(tipIn('蠟燭燒完了｜老闆去倉庫拿新的・點一下：打開', 'ja')).toBe('ろうそくは燃え尽きた｜店主が倉庫へ取りに行った・クリック：開ける')
    })
    and('老闆站在窗前點、換蠟燭', () => {
      expect(tipIn('蠟燭燒完了｜老闆正在點', 'ja')).toBe('ろうそくは燃え尽きた｜店主が灯している')
      expect(tipIn('蠟燭燒完了｜老闆正在換蠟燭', 'en')).toBe('The candle has burnt down｜The owner is changing the candle')
    })
  })
  scenario('石燈籠、水表電表、飲水機、紙杯、員工拉門、倉庫窗的標籤，三種語言每一句都在一行裡（第 1807、1810、1811、1815、1817 項）', ({ given, then }) => {
    const LINES = [
      '熄著・已燒 88%', '蠟燭燒完了', '老闆正在換蠟燭', '點一下：關上', '老闆去倉庫拿新的・點一下：打開', '老闆正要去點・點一下：打開', '拖火柴盒過來：點燃', '沒有火柴了：到庫存補貨', '沒有蠟燭了：到庫存補貨', '已請老闆去倉庫拿', '點一下：請老闆換新的',
      '今天用電 128.47 度・電費 NT$1,234.5', '表上 04818.07 度・現在 9120 瓦', '點一下看用電明細', '今天用水 1280 公升・水費 NT$123.4', '表上 01263.408 立方公尺', '點一下看用水明細',
      '按住出水口出水，點水桶會咕嚕冒泡', '按住就出水，放開就停', '紙杯放到下面，水就接進杯子', '正在幫客人裝水', '按住往下拖：抽一個紙杯', '拖到出水口下面接水，或放回紙杯架', '點一下喝掉', '拖給客人，或丟進回收桶', '用過了：拖進回收桶', '放開：放到出水口下面', '放開：給這位客人喝', '放開：丟進回收桶', '放開：放回紙杯架', '冷、溫、熱水，客人自己裝水喝', '紙杯在左邊牆上，喝完丟下面的回收桶', '桶裝水 20.0 / 20 公升・備用 12 桶', '機內還剩 12 杯・沒有備用桶：到庫存補貨', '機內還剩 12 杯・點一下換上備用桶', '今晚 -12 度，最想喝溫的', '沒水了：先點上面的水桶換一桶', '沒水了，也沒有備用桶：到庫存補貨',
      '杯管裡 26 / 50 個・備用 12 條', '快用完了・沒有備用紙杯：到庫存補貨', '客人從下面抽一個，喝完丟下面的回收桶', '滿了：客人會把杯子帶回座位', '快滿了：倉儲會來收', '點一下把袋子拿去倉庫回收', '只喝過水的紙杯，資源回收',
      '點一下打開（員工休息室）', '點一下關上（員工休息室）', '點一下開窗（開著時，風會吹動倉庫的門簾）', '點一下關窗',
    ]
    // (the tag's words 296 px wide at 12 px: a full-width character 12, a half-width one 5.55 on the average, as measured in the browser)
    const wide = (s: string) => [...s].reduce((n, c) => n + (c.charCodeAt(0) >= 0x2e80 || c === '・' ? 12 : 5.55), 0)
    given('每一句都有日文、英文', () => { for (const l of LINES) for (const lang of ['ja', 'en'] as const) expect(tipIn(l, lang), `${lang} ${l}`).not.toBe(l) })
    then('都不比標籤寬', () => { for (const l of LINES) for (const lang of ['zh', 'ja', 'en'] as const) expect(wide(tipIn(l, lang)), `${lang} ${tipIn(l, lang)}`).toBeLessThanOrEqual(296) })
  })
  scenario('中文介面原樣顯示，對照表沒有的也原樣', ({ then }) => {
    then('不變', () => {
      expect(tipIn('飯桶', 'zh')).toBe('飯桶')
      expect(tipIn('某個沒列到的東西', 'en')).toBe('某個沒列到的東西')
    })
  })
})
