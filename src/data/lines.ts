// What the chefs and the customers say, in three languages.
import type { Lang } from './i18n'

/** one of a few ways of saying it, picked by a number (a customer's id, a count): the same customer says it the same way */
const pick = <T,>(k: number, ways: T[]) => ways[Math.abs(Math.trunc(k)) % ways.length]

/** the part of the day an hour (0..23) is in, for what's said at the till: morning 6 to 13, afternoon 14 to 17, night the rest */
/** the part of the day by the game's hour (item 372: 「晚了，路上小心」 was said from six in the evening): the morning 5:00-10:59, the afternoon
 * to 16:59, the evening to 21:59, the late night the rest */
export const partOfDay = (hour: number): 'morning' | 'afternoon' | 'evening' | 'late' =>
  hour >= 5 && hour < 11 ? 'morning' : hour >= 11 && hour < 17 ? 'afternoon' : hour >= 17 && hour < 22 ? 'evening' : 'late'

/** an order's dishes, each said once: one ordered twice or more with how many after it (item 52, from a whole day's log: 「外帶一份：
 * 味噌烤白蘿蔔、味噌烤白蘿蔔」 read as the same said twice), in the order they first come */
export const tallyNames = (items: string[], times = '×') => {
  const n = new Map<string, number>()
  for (const x of items) n.set(x, (n.get(x) ?? 0) + 1)
  return [...n].map(([x, k]) => (k > 1 ? `${x}${times}${k}` : x))
}
/** dishes said aloud (item 180): each once, how many after it; two of a dish said as two, not named twice (老闆，味噌烤茄子兩份！) */
const countOf = (names: string[]) => { const m = new Map<string, number>(); for (const n of names) m.set(n, (m.get(n) ?? 0) + 1); return [...m] }
const spokenZh = (names: string[]) => countOf(names).map(([n, k]) => (k > 1 ? `${n}${'零一兩三四五六七八九'[k] ?? k}份` : n)).join('、')
const spokenJa = (names: string[]) => countOf(names).map(([n, k]) => (k > 1 ? `${n}${k}つ` : n)).join('、')
const spokenEn = (names: string[]) => countOf(names).map(([n, k]) => (k > 1 ? `${k} ${n}` : n)).join(', ')
/** (item 1526) what the staff say back of an order (data/crewLines' CREW_ECHO): its first two dishes, each once, with how many when more
 * than one, as the customer said it (two of the same had been said back 「X、X一份」); `one` the order one dish, one of it */
export function echoOf(lang: Lang, said: readonly string[]): { dish: string; one: boolean } {
  const keep = new Set(countOf([...said]).slice(0, 2).map(([n]) => n)), names = said.filter((n) => keep.has(n))
  return { dish: (lang === 'zh' ? spokenZh : lang === 'ja' ? spokenJa : spokenEn)(names), one: said.length === 1 }
}
/** (item 1526) an exchange between two who came in together: a couple, or a grown-up with a child (Roasting's `partner`, `family`); who
 * opens it (`by`: the child, the grown-up, or either), `eat` once their food's come (else waiting for it), the line and the answer */
// (item 1946: 'mates', two of one school)
export type PairLine = { kind: 'couple' | 'family' | 'mates'; eat: boolean; by: 'kid' | 'grown' | 'either'; a: string; b: string
  /** (item 1529) a funny one: who laughs as the answer's said (the one who said the first, the one answering, both) */
  laugh?: 'a' | 'b' | 'both' }

const ZH = {
  // 炭火與料理動作
  addCharcoal: '炭火有點弱了，補兩塊備長炭！',
  noCharcoal: '木炭全空了！麻袋見底了，快叫貨啊！',
  tooHot: '火太旺了！舀點水灑一下，退個火。',
  outOf: (k: string) => {
    const map: Record<string, string> = {
      salt: '岩鹽',
      soy: '特調醬油',
      milk: '煉乳',
      peanut: '花生粉',
      miso: '赤味噌',
      wasabi: '現磨山葵',
      shichimi: '七味唐辛子',
      yuzu: '柚子胡椒',
      lemon: '新鮮檸檬',
    }
    return `${map[k] ?? k}見底了！這份只能原味直上了！`
  },
  done: (n: string) => `${n}烤好了，起鍋！`,
  /** the owner calling a dish off the fire, over his head (item 180) */
  callDone: (n: string) => `${n}好了！`,
  seasoned: (n: string, k: string | string[]) => {
    const map: Record<string, string> = {
      salt: '撒上岩鹽', soy: '刷上醬油', milk: '淋上煉乳', peanut: '撒上花生粉', miso: '抹上赤味噌', wasabi: '點上山葵', shichimi: '撒上七味粉',
      yuzu: '抹上柚子胡椒', lemon: '擠上檸檬汁',
    }
    // (said as each seasoning goes on: not "done" (完成), which it isn't till it comes off the fire (`done`, after); those going on together
    // said together (item 46))
    return `${n}${[k].flat().map((x) => map[x] ?? '').join('、')}。`
  },
  onFire: (n: string) => `${n}上烤架。`,
  fanned: (n: string) => `${n}火力全開！啪嗒啪嗒搧起炭香！`,
  stickAway: '燙燙燙！竹籤俐落收掉！',
  // (item 2024: what's left of a lobster)
  shellAway: '蝦殼收掉，碗空出來！',
  noSkewer: '燒烤串用光了！得先把髒的燒烤串洗好！',
  skewerWash: '把燒烤串刷得亮晶晶！',
  // (item 1977: from whichever of the three suppliers (`from`), the driver having carried it in)
  deliveryIn: (from: string, what: string): string => `${from}的貨都進來了：${what}，我來歸位！`,
  // (item 1549: the manager's: the order he's put through, and what's come in looked over before it's carried in)
  orderedIn: (what: string, more: boolean): string => `叫貨：${what}${more ? ' 等' : ''}，麻煩盡快送到！`,
  deliveryChecked: (from: string, what: string): string => `${from}的貨到了，我點一下：${what}，沒錯！`,
  burntAway: '哎呀焦黑了！這份不能砸了招牌，丟掉重烤！',
  // (item 1837: and nothing left to make another of: their money for it back)
  burntNone: (n: string) => `${n}剛好用完，沒得重烤了…跟客人說抱歉，這道退錢！`,
  orphanAway: '客人等不及先走了…先放在鐵盤上保溫，等下一位點的客人！',
  // (the shop shut for the day: there's no next customer to keep it for)
  orphanMeal: (n: string) => `客人先走了…已經打烊囉，這份${n}就當員工餐吧！`,
  staffMeal: (n: number) => `打烊了，鐵盤上剩下的 ${n} 份當大家的員工餐！`,
  // (a customer would have had a bowl of rice or miso soup with it, and there was none in stock (item 229): said, for it to be ordered in)
  noSide: (kind: 'rice' | 'soup'): string => kind === 'rice' ? '客人想加一碗白飯，可是米沒了！到庫存訂米。' : '客人想加一碗味噌湯，可是味噌湯沒了！到庫存訂味噌湯。',
  // (takeout, the owner's: someone at the till for a takeaway, a delivery rider for an order; the last half hour, only these)
  takeoutOrder: (items: string[]) => `外帶一份：${tallyNames(items).join('、')}，客人在收銀台等！`,
  // (item 1403: one taken on the shop's phone, called out to the kitchen: `app` the delivery app's name (none: they rang), `at` the time it was told for;
  // nothing to be had of what they'd like; rung too long with nobody taking it)
  phoneOrder: (items: string[], app: string, at: string): string => app ? `${app} 外送單：${tallyNames(items).join('、')}，${at} 前出餐！` : `電話外帶：${tallyNames(items).join('、')}，客人 ${at} 來拿！`,
  phoneNone: (app: string): string => app ? `${app} 的外送單做不了，能做的都賣完了，先退單。` : '電話外帶的客人想要的都賣完了，只好說抱歉。',
  phoneMissed: (app: string): string => app ? `${app} 的外送單響太久沒人接，被取消了。` : '外帶電話響太久沒人接，客人掛斷了。',
  // (and said by whoever takes it: an app's order as they press it; into the phone, picking up, saying it back with the time, or sorry)
  phoneTaken: (app: string, n: number): string => `${app} 的單，${n} 道，接了！`,
  phoneHello: '您好，火鉢居酒屋！' as string,
  phoneBack: (n: number, at: string): string => `好的，${n} 道，${at} 可以來拿！`,
  phoneSorry: '不好意思，現在能做的都賣完了…' as string,
  // (item 1837: an order on the phone that can't be made in time any more: said into it, and in the kitchen's log)
  phoneLate: '不好意思，今天收單了，現在點的來不及做…' as string,
  phoneTooLate: (app: string): string => app ? `${app} 的外送單來不及做，今天收單了，先退單。` : '電話外帶來不及做，跟對方說今天收單了。',
  // (item 1545: taken up in the middle of a payment, the phone at the shoulder: a moment asked for; back to it once the payment's done)
  phoneHold: '您好，火鉢居酒屋！不好意思，請稍等一下喔～' as string,
  phoneResume: '讓您久等了！請說～' as string,
  takeoutHand: (rider: boolean): string => rider ? '外送的餐好了，路上小心！' : '久等了！您的外帶，請慢用～',
  // (item 1134: the takeaway's customer, or the rider, as they come up to the till, and the cashier's answer; their thanks with the bag in hand
  // (they said they'd eaten well, the diners' word as they pay))
  // (item 1403: and by how they ordered it: `rang`, they're here for one they rang in)
  takeoutHi: (id: number, rider: boolean, rang = false): string => rider ? pick(id, ['您好，外送取餐！', '外送員取餐，麻煩了！', '我來取外送～'])
    : rang ? pick(id, ['您好，我來拿外帶～', '剛剛打電話訂的外帶～', '電話訂的外帶，我來拿！']) : pick(id, ['您好，我要外帶～', '外帶的，麻煩了！', '想點幾樣外帶回家～']),
  takeoutHiBack: (rider: boolean): string => rider ? '好的，馬上幫您拿，稍等一下！' : '好的，請稍等一下喔～',
  // (item 1837: come in for a takeaway that can't be made in time any more: told so at the till; one taken and not done in time after closing: told sorry for it
  // (theirs isn't paid for till they've got it, a rider's is given back by the platform), and in the kitchen's log; and what they say to it)
  takeoutOver: '不好意思，今天收單了！現在點的來不及做。' as string,
  // (item 2008, the owner's 「營業結束前1H會禁止內用，如果還有客人進來，櫃台會提醒」: one come in for a stool in the last hour, what they're told, theirs to take with them then; the last half hour, neither)
  seatsHi: (id: number): string => pick(id, ['請問還有位子嗎？', '一位，還可以內用嗎？', '還來得及坐下來吃嗎？']),
  seatsOver: '不好意思，內用已經收了，外帶還可以點喔！' as string,
  seatsTake: (id: number): string => pick(id, ['那我外帶回去吃好了！', '好，那幫我外帶～', '那就外帶一份！']),
  allOver: '不好意思，今天內用、外帶都收單了，明天請早一點來！' as string,
  lastTake: '外帶、外送也收單囉！做完手上的就準備打烊。' as string,
  takeoutLate: (rider: boolean): string => rider ? '真的很抱歉，這張單來不及出餐，我們這邊退單！' : '真的很抱歉，您的外帶來不及做好，今天不跟您收錢！',
  takeoutGivenUp: (app: string): string => app ? `${app} 的外送單沒趕上，退單退錢。` : '外帶沒趕上，跟客人道歉、退錢。',
  takeoutNoBack: (id: number, rider: boolean): string => rider ? pick(id, ['好，那我回報平台。', '了解，我跟平台說一聲。']) : pick(id, ['這樣啊，那我改天早點來～', '沒關係，下次早點來！', '好吧，辛苦了，晚安～']),
  // (item 1403: their order's ready: called up to the till to pay for it, then it's handed to them)
  takeoutCall: '外帶好了，這邊先幫您結帳喔～' as string,
  takeoutThanks: (id: number, rider: boolean): string => rider ? pick(id, ['收到，馬上送過去！', '謝啦，我出發了！', '謝謝，先走囉！']) : pick(id, ['謝謝！回家慢慢吃～', '好香喔，謝謝老闆！', '謝謝，下次來店裡吃！']),
  lastCall: '最後點餐囉！接下來只收外帶。' as string,
  // (item 377: each part of the night's crowd as it comes, in the day's log)
  crowd: {
    afterSchool: '放學了，學生、帶小孩的媽媽、早點吃飯的老人家陸續進來。',
    dinner: '晚餐時間，下班的上班族和一家大小坐滿了吧台。',
    evening: '九點了，小朋友都回家了。接下來是大人下班喝一杯的時間。',
    midnight: '十一點半，錯過末班車的、收工的廚師、剛下台的樂團進來了。',
    deep: '十二點半，休息的計程車司機、工地夜班、下班的護理師、趕去上工的魚市場師傅，還有暴走族。',
  } as Record<'afterSchool' | 'dinner' | 'evening' | 'midnight' | 'deep', string>,
  orphanAgain: (n: string) => `運氣太好了！這份熱騰騰的${n}剛好有客人點，直接送上！`,

  // 客人點餐與反應（移除前置編號 #ID）
  order: (id: number, names: string[]) => { const l = spokenZh(names); return pick(id, [`老闆，${l}！`, `麻煩給我${l}。`, `我要${l}，謝謝！`]) },
  /** (item 1604) おかわり: a customer at the bar whose rice is gone with their fish still before them, asking for another bowl */
  okawari: (id: number) => pick(id, ['不好意思，白飯再來一碗！', '飯可以再添一碗嗎？', '老闆，飯再一碗！']),
  nothing: (_id: number) => `看了一圈沒有特別對胃口的…下次路過再來試試！`,
  dear: (_id: number) => `價錢有點高…今天先不點了。`,
  wcDirty: (_id: number) => `哇…這洗手間地板跟馬桶有點嚇人，該打掃啦！`,
  // (item 615: a drink out of a fridge left open too long)
  warmDrink: (_id: number) => `咦？這瓶一點都不冰，冰箱是不是一直開著…`,
  // (item 1725: the fridges empty, they don't get up for one; gone by the time they're there, back with nothing)
  fridgeEmpty: (id: number) => [`老闆，冰箱的飲料都賣光了喔？`, `飲料櫃空空的耶，等下有補嗎？`, `想喝點東西，櫃子裡竟然什麼都沒有…`][id % 3],
  fridgeGone: (id: number) => [`欸，最後一瓶被拿走了…`, `晚一步，飲料沒了。`, `白跑一趟，櫃子空了。`][id % 3],
  // (item 1181: a customer who sees a cockroach or a rat run by; and the chef, as the first one's seen about the shop)
  pestSeen: (_id: number, rat: boolean): string => (rat ? `呀！有老鼠跑過去…這家店也太髒了吧` : `咦！地上有蟑螂…這裡是不是該打掃了`),
  pestWarn: (rat: boolean): string => (rat ? `店裡跑出老鼠了！快把碗洗一洗、垃圾倒一倒、廁所刷一刷！` : `廚房出現蟑螂了！太髒了，快把水槽的碗洗一洗、垃圾倒一倒！`),
  wcPaper: (_id: number) => `救命啊！廁所裡居然連一張衛生紙都沒有了？！`,
  noTissue: (_id: number) => `咦？桌邊抽屜裡的紙巾全空了，擦不了嘴呀…`,
  noReceipt: (_id: number) => `收據機沒紙了嗎？沒關係啦，心意收到就好！`,
  wcNice: (_id: number) => `這家店連洗手間都香香的、擦得發亮，細節真用心！`,
  wcGo: (_id: number, k: number) => [
    '喝太暢快了，先去洗手間釋放一下～',
    '稍微離席洗個手，馬上回來繼續吃！',
    '肚子有點滾…趕緊借個洗手間！',
  ][Math.abs(k) % 3],

  // 店員與迎賓
  welcome: 'いらっしゃいませ！歡迎光臨！',
  /** a customer's tokkuri of sake set at their place with its cup, by the server who carried it out (item 177) */
  sakeServe: (k: number) => [
    '久等了，您的冷酒，請慢用。',
    '清酒來了，酒杯放這邊，請慢用。',
    '您點的清酒一合，請慢慢喝。',
  ][Math.abs(k) % 3],
  /** a customer's rice and miso soup set at their place by the server who carried them out (item 205) */
  sideServe: (k: number, rice: boolean, soup: boolean) => (rice && soup
    ? ['白飯跟味噌湯來了，請慢用。', '您的白飯、味噌湯，小心燙。', '飯和湯幫您放這邊，請慢用。']
    : rice ? ['白飯來了，請慢用。', '您的白飯，剛盛的，請慢用。'] : ['味噌湯來了，小心燙。', '您的味噌湯，請慢用。'])[Math.abs(k) % (rice && soup ? 3 : 2)],
  serveSay: (k: number) => ['久等了，請慢用。', '小心燙，請慢用。', '烤魚來了，趁熱吃喔。'][Math.abs(k) % 3],
  /** (item 1604) their bowl taken up off their place to be filled again (おかわり), and brought back filled */
  againTake: (k: number) => ['好的，碗先幫您收過去，馬上添。', '再一碗是嗎？碗我先拿過去。', '好，馬上幫您添飯。'][Math.abs(k) % 3],
  againServe: (k: number) => ['白飯再一碗，請慢用。', '飯添好了，請慢用。'][Math.abs(k) % 2],
  washSay: (k: number) => ['盤子我來洗。', '洗好烘乾，馬上放回去。', '這疊交給我～'][Math.abs(k) % 3],
  /** a floor server come with a broom to glass broken on the floor (game/spills) */
  sweepSay: (k: number) => ['小心腳下，我來掃。', '破了，先別靠近喔！', '碎片我來清。'][Math.abs(k) % 3],
  // (item 1298, the owner's 「他應該氣撲撲的說，是誰打破的!」: the owner come up to glass broken on his floor, cross; in turn, never the same twice running)
  whoBroke: (k: number) => ['是誰打破的！', '又打破一瓶……是誰啦！', '誰打破的？自己站出來！'][Math.abs(k) % 3],
  // (items 1299, 1303, the owner's 「服務員看到也會把飲料放回去，並低咕唸」: a floor server taking a drink up off the floor to put it back,
  // muttering to themselves; the owner grumbling; in turn, never the same twice running)
  strayMutter: (k: number) => ['誰又把飲料丟在地上了……', '放回去、放回去……', '這瓶怎麼跑到地上來了……', '唉，又要撿……', '冰箱的東西不是放地上的啦……'][Math.abs(k) % 5],
  strayOwner: (k: number) => ['誰把飲料丟在地上的……', '好好的一瓶，放回去。', '真是的，地上又不是架子……', '冰的要放冰箱啊……'][Math.abs(k) % 4],
  // (item 1300, the owner's 「在閉店時，會隨機觸發去拿飲料喝」: a drink of their own drunk, the shop shut: the owner after closing (a can of
  // beer), the owner in the day (tea), one of the staff their night's work done; in turn)
  sipOwnerLate: (k: number) => ['呼，收工後喝這個最痛快。', '辛苦了，敬自己一下。', '總算可以喘口氣了。', '就是在等這一口。'][Math.abs(k) % 4],
  sipOwner: (k: number) => ['喝口茶，等一下再忙。', '嗯，冰得剛剛好。', '開店前先潤個喉。', '呼，舒服多了。'][Math.abs(k) % 4],
  sipQuiet: (k: number) => ['呼，活過來了。', '冰冰涼涼的，真舒服。', '好，繼續忙！', '趁現在有空，喝一口。'][Math.abs(k) % 4],
  sipStaff: (k: number) => ['今天也辛苦了。', '呼，活過來了。', '冰冰涼涼的，真舒服。', '喝完這瓶就回家。'][Math.abs(k) % 4],
  // (item 2021: whichever rice is in the pot; it was always a Koshihikari out of Niigata)
  riceDone: (rice: string) => `[內場] 呼～${rice}的白飯剛炊熟！粒粒分明、米香撲鼻！`,
  soupDone: '[內場] 味噌湯煮好了，豆腐、海帶芽都下鍋，保溫中！',
  soupLow: '[內場] 味噌湯剩沒幾碗了，等一下再加一鍋！',
  fullHouse: '大入！今晚滿座，謝謝大家捧場！',
  // (item 1775) the owner's word as a buff's card comes down over the room (ui/hud/StampCard): each buff's own; those on as the shop opened,
  // their names together
  buffOn: {
    stars: '口碑傳開了，客人會變多！',
    streak: '連續達標，人氣越來越旺！',
    blessed: '惠比壽的祝福，生意興隆！',
    music: '音樂一放，客人也多了！',
    crew: '人手到齊，能多招呼幾位了！',
    menu: '菜單夠豐富，客人有得挑了！',
    busyDay: '今天是熱鬧日子，客人會多！',
  },
  // (item 1812) the shrine's sake offered: a line for each of its three cards
  blessOn: ['惠比壽的祝福！鯛魚跳出水面，今晚大豐收！', '惠比壽的祝福！福氣跳進店裡，客人多點一道！', '惠比壽的祝福！魚兒成雙跳起來，生意興隆！'],
  luckOn: (names: string) => `開門大吉！${names}，今晚會很旺！`,

  // 結帳與離店
  payGo: (_id: number, k: number) => pick(k, [
    '肚子飽到不行！老闆，買單～！',
    '吃得太過癮了！來去櫃檯算一下帳！',
    '最後一口收工！差不多該結帳了。',
    '撐死我了……老闆，麻煩算一下！',
  ]),
  // (item 1526: the shop's in Taiwan: those here say their thanks in Chinese; ごちそうさまでした is the Japanese page's)
  payThanks: (_id: number, k: number) => pick(k, ['謝謝招待，很好吃！', '老闆，今天也很好吃！', '吃得好飽，謝謝老闆！', '下次再來！']),
  // (item 1526, the owner's 「客人的互動要更真實一點」: two who came in together, talking between themselves, one then the other)
  pairTalk: [
    { kind: 'couple', eat: false, by: 'either', a: '今天好累喔。', b: '那就多吃一點吧。' },
    { kind: 'couple', eat: false, by: 'either', a: '這裡聞起來好香。', b: '聞得我更餓了。' },
    { kind: 'couple', eat: false, by: 'either', a: '下次再一起來吧。', b: '好啊，說定了。' },
    { kind: 'couple', eat: false, by: 'either', a: '你想喝什麼？', b: '先來杯啤酒吧。' },
    { kind: 'couple', eat: false, by: 'either', a: '週末要去哪裡？', b: '去海邊走走吧。' },
    { kind: 'couple', eat: true, by: 'either', a: '這個好好吃！', b: '真的，皮好脆。' },
    { kind: 'couple', eat: true, by: 'either', a: '你吃吃看這個。', b: '嗯，好香！' },
    { kind: 'couple', eat: true, by: 'either', a: '魚烤得剛剛好。', b: '師傅真厲害。' },
    { kind: 'family', eat: false, by: 'kid', a: '好香喔，我好餓！', b: '再等一下就來了。' },
    { kind: 'family', eat: false, by: 'kid', a: '我可以喝果汁嗎？', b: '吃完飯再說。' },
    { kind: 'family', eat: false, by: 'kid', a: '那隻貓咪在動！', b: '那是招財貓喔。' },
    { kind: 'family', eat: true, by: 'kid', a: '魚好好吃！', b: '小心魚刺喔。' },
    { kind: 'family', eat: true, by: 'kid', a: '我還要吃！', b: '先把飯吃完。' },
    { kind: 'family', eat: true, by: 'grown', a: '好吃嗎？', b: '超好吃的！' },
    { kind: 'couple', eat: false, by: 'either', a: '我減肥從明天開始。', b: '你昨天也是這樣說的。', laugh: 'both' },
    { kind: 'couple', eat: true, by: 'either', a: '這條魚好像在看我。', b: '牠在問你要不要配一杯。', laugh: 'both' },
    { kind: 'family', eat: true, by: 'kid', a: '你臉上有飯粒！', b: '這是留著等一下吃的。', laugh: 'a' },
  ] as readonly PairLine[],
  /** (item 1526) their food come: hands together, a word before the chopsticks */
  itadaki: (_id: number, k: number) => pick(k, ['開動了！', '我要開動囉！', '看起來好好吃，開動！']),
  /** (item 1529) a toast with the one they came with, their first sip of their drinks together */
  kanpai: (_id: number, k: number) => pick(k, ['乾杯！', '乾啦！', '來，乾杯～！']),
  // (by the game's hour (the owner's: "late at night, mind the road" at half past eight in the morning; item 372: and at six in the evening):
  // data/lines' partOfDay)
  // (item 1409: what it comes to is said once they've answered about their carrier; this, as they're off)
  cashierThanks: (hour = 20) => `謝謝光臨，${({ morning: '祝您今天順利！', afternoon: '慢走喔！', evening: '慢走，歡迎再來！', late: '晚了，路上小心！' } as const)[partOfDay(hour)]}`,
  /** (item 1409, the owner's 「然後會問要不要刷載具，這再加入一下」) at the till: the cashier asks for their carrier as they step up (Taiwan's e-invoice on their phone), they've one or want
   * it on paper, what it comes to (read off their phone, or to be printed), and their invoice laid on the tray as a card's paid */
  askCarrier: (_id: number, k: number) => pick(k, ['請問有載具嗎？', '您好，要刷載具嗎？', '請問發票要存載具嗎？']),
  carrierYes: (_id: number, k: number) => pick(k, ['有，刷這個。', '有，麻煩你。', '要，存手機條碼。', '有載具，在這裡。']),
  carrierNo: (_id: number, k: number) => pick(k, ['沒有，印出來就好。', '不用，給我紙本。', '沒有耶，幫我印出來。', '印紙本，我要對獎！']),
  billIs: (bill: string, saved: boolean) => (saved ? `存好了，一共 ${bill}。` : `好的，一共 ${bill}。`),
  invoiceHere: (card: boolean): string => (card ? '刷好了，這是您的發票。' : '這是您的發票。'),
  /** (item 1356) the cashier taking the customer's note off the change tray: what they've given (exactly the bill: said so), and, laying it on the tray, their change */
  cashTaken: (given: string, exact: boolean) => (exact ? `收您 ${given}，剛好，謝謝！` : `收您 ${given}。`),
  changeBack: (change: string, slip = false) => (slip ? `找您 ${change}，還有您的發票。` : `找您 ${change}，請點收。`),
  wcBack: (_id: number, k: number) => pick(k, [
    '呼～神清氣爽！滿血復活，繼續開吃！',
    '洗完手了，這撲鼻的炭烤香氣真受不了！',
    '回來啦～我的菜應該還熱著吧？',
    '輕鬆多了！再來一輪也沒問題！',
  ]),
  angry: (id: number) => pick(id, ['等太久了，不吃了。', '菜一直沒來，我先走了。', '算了，下次再說。']),
  dark: (_id: number) => `怎麼瞬間眼前一片黑？！跳電還是打烊啦？`,
  darkGone: (_id: number) => `伸手不見五指黑漆漆的，連魚刺都看不見怎麼吃？走人了！`,
  // (item 1655: the room's air thick with the grill's smoke, the hood off and the door and window shut (game/world/air): said once a visit)
  // (item 1836: whether it's off, asked only when it is (`hood`, its switch): the room still clearing, just switched on, they say the rest)
  smoky: (id: number, hood = false) => pick(id, ['咳咳，有點嗆耶…', '煙好大，眼睛有點辣。', '整間都是煙，衣服都是烤魚味了。', ...(hood ? [] : ['抽油煙機沒開嗎？好嗆。'])]),
  // (every stool taken: sat on the bench in the genkan to wait a turn; waited too long there, off)
  benchWait: (id: number) => pick(id, [`客滿了啊⋯⋯那我在這邊坐著等一下。`, `生意真好！我坐這裡排一下。`, `沒位子了？那我等等，一定要吃到！`]),
  benchGone: (id: number) => pick(id, [`等不到位子，下次再來吧。`, `還是沒空位……改天早點來好了。`, `肚子等不及了，先去別家！`]),
  verdict: (id: number, _n: string, stars: number) => pick(id, [
    ['有點焦了…', '跟想像的不太一樣。'],
    ['還可以。', '普普通通。'],
    ['不錯，挺香的。', '配啤酒剛好！'],
    ['外酥內嫩，好吃！', '火候剛好，好吃！'],
    ['太好吃了吧！', '這是我吃過最好吃的！'],
  ][Math.max(0, Math.min(4, stars - 1))]),
  sick: (_id: number, n: string) => `唔…這盤${n}味道怪怪的…肚子一陣絞痛！洗手間在哪裡啊啊！`,
  trial: (who: string, names: string[]) => `【試菜研發】${who}端出了全新私房菜：${names.join('、')}！已謄錄在研發秘笈！`,
  trialNone: (who: string) => `${who}嘆氣：食材庫存不夠豐富，得先進一批頂級貨才能試新菜！`,
}

const JA: typeof ZH = {
  // 炭火と調理
  addCharcoal: '火が落ちてきたな、備長炭を足そう！',
  noCharcoal: '炭が完全に切れた！袋も底をついた、早く発注しないと！',
  tooHot: '火が強すぎる！水を少し打って落ち着かせよう。',
  outOf: (k: string) => {
    const map: Record<string, string> = {
      salt: '天然塩',
      soy: '秘伝の醤油',
      milk: '練乳',
      peanut: 'きな粉',
      miso: '赤味噌',
      wasabi: '生わさび',
      shichimi: '七味唐辛子',
      yuzu: '柚子胡椒',
      lemon: '生レモン',
    }
    return `${map[k] ?? k}が切れた！これは素材の味で勝負だ！`
  },
  done: (n: string) => `${n}、焼き上がり！`,
  /** the owner calling a dish off the fire, over his head (item 180) */
  callDone: (n: string) => `${n}、あがり！`,
  seasoned: (n: string, k: string | string[]) => {
    const map: Record<string, string> = {
      salt: '岩塩をひと振り', soy: '醤油を塗る', milk: '練乳をかける', peanut: 'ピーナッツ粉をまぶす', miso: '赤味噌を塗る', wasabi: 'わさびをのせる',
      shichimi: '七味をふる', yuzu: '柚子胡椒を塗る', lemon: 'レモンを搾る',
    }
    return `${n}に${[k].flat().map((x) => map[x] ?? '').join('、')}。`
  },
  onFire: (n: string) => `${n}を焼き台へ。`,
  fanned: (n: string) => `${n}、パタパタ扇いで炭火の火力を引き上げる！`,
  stickAway: 'アチチッ！串を手早く片付けるぞ！',
  shellAway: '海老の殻を下げて、器を空けるぞ！',
  noSkewer: '焼き串が切れた！使った串を先に洗わないと！',
  skewerWash: '焼き串をピカピカに磨くぞ！',
  deliveryIn: (from: string, what: string) => `${from}さんの荷物、全部入りました：${what}。しまっておきます！`,
  orderedIn: (what: string, more: boolean) => `発注です：${what}${more ? 'ほか' : ''}、早めにお願いします！`,
  deliveryChecked: (from: string, what: string) => `${from}さんの品、検品します：${what}、間違いなし！`,
  burntAway: 'あちゃー、焦げちまった！店の看板に関わる、焼き直しだ！',
  burntNone: (n: string) => `${n}がちょうど切れて焼き直せない…お客さんにお詫びして、その分は返金だ！`,
  orphanAway: 'お客さん帰っちゃったか…バットで保温して、次の注文に回そう！',
  orphanMeal: (n: string) => `お客さん帰っちゃったか…もう閉店だし、この${n}はまかないにしよう！`,
  staffMeal: (n: number) => `閉店だ、バットに残った ${n} 人前はみんなのまかないに！`,
  noSide: (kind: 'rice' | 'soup') => kind === 'rice' ? 'お客さんがご飯を頼みたかったのに、米がない！在庫で米を注文して。' : 'お客さんが味噌汁を頼みたかったのに、切れてる！在庫で味噌汁を注文して。',
  takeoutOrder: (items: string[]) => `お持ち帰り：${tallyNames(items).join('、')}、お客さんがレジでお待ちです！`,
  phoneOrder: (items, app, at) => app ? `${app}のデリバリー：${tallyNames(items).join('、')}、${at}までに！` : `電話でお持ち帰り：${tallyNames(items).join('、')}、${at}に取りに来ます！`,
  phoneNone: (app) => app ? `${app}の注文は作れるものがなく、お断りしました。` : 'お電話のお持ち帰り、ご希望の品が売り切れでお断りしました。',
  phoneMissed: (app) => app ? `${app}の注文に誰も出られず、キャンセルされました。` : 'お持ち帰りの電話に誰も出られず、切れてしまいました。',
  phoneTaken: (app, n) => `${app}、${n}品、受けました！`,
  phoneHello: 'はい、火鉢居酒屋です！',
  phoneBack: (n, at) => `${n}品ですね、${at}にお越しください！`,
  phoneSorry: '申し訳ありません、今日はもう売り切れで…',
  phoneLate: '申し訳ありません、本日は受付終了です。今からだと間に合わなくて…',
  phoneTooLate: (app) => app ? `${app}の注文は間に合わず、本日は受付終了でお断りしました。` : 'お電話のお持ち帰りは間に合わず、本日は受付終了とお伝えしました。',
  phoneHold: 'はい、火鉢居酒屋です！少々お待ちください！',
  phoneResume: 'お待たせいたしました！ご注文どうぞ！',
  takeoutHand: (rider: boolean) => rider ? 'お待たせしました、配達お気をつけて！' : 'お待たせしました！お持ち帰りです、どうぞ～',
  takeoutHi: (id: number, rider: boolean, rang = false) => rider ? pick(id, ['こんばんは、デリバリーの受け取りです！', '配達の受け取りに来ました！', 'お届けの品、受け取りに来ました～'])
    : rang ? pick(id, ['こんばんは、持ち帰りを取りに来ました～', 'さっき電話した持ち帰りです～', '電話で頼んだ持ち帰り、受け取りに来ました！']) : pick(id, ['こんばんは、持ち帰りをお願いします～', 'お持ち帰りの者です、お願いします！', '持ち帰りでいくつか頼みたいです～']),
  takeoutHiBack: (rider: boolean) => rider ? 'はい、すぐお持ちします、少々お待ちください！' : 'はい、少々お待ちくださいね～',
  takeoutOver: '申し訳ありません、本日は受付終了です！今からだと間に合わなくて…',
  seatsHi: (id: number) => pick(id, ['まだ座れますか？', '一人ですけど、店内まだいけます？', '今からでも食べていけますか？']),
  seatsOver: '申し訳ありません、店内は終了しました。お持ち帰りならまだ承れます！',
  seatsTake: (id: number) => pick(id, ['じゃあ持ち帰りで！', 'それなら持ち帰りにします～', 'では、持ち帰りを一つ！']),
  allOver: '申し訳ありません、店内もお持ち帰りも受付終了です。明日はお早めにどうぞ！',
  lastTake: 'お持ち帰りも配達も受付終了です！今の分が終わったら店じまい。',
  takeoutLate: (rider: boolean) => rider ? '本当にすみません、間に合いませんでした。こちらでキャンセルします！' : '本当にすみません、間に合いませんでした。お代は結構です！',
  takeoutGivenUp: (app: string) => app ? `${app}の注文が間に合わず、キャンセルして返金しました。` : 'お持ち帰りが間に合わず、お詫びして返金しました。',
  takeoutNoBack: (id: number, rider: boolean) => rider ? pick(id, ['はい、アプリに連絡しておきます。', '了解です、報告しておきます。']) : pick(id, ['そうですか、また早めに来ます～', '大丈夫です、次は早く来ますね！', 'わかりました、おやすみなさい～']),
  takeoutCall: 'お持ち帰りできました、お会計こちらです～',
  takeoutThanks: (id: number, rider: boolean) => rider ? pick(id, ['受け取りました、すぐお届けします！', 'どうも、行ってきます！', 'ありがとうございます、失礼します！']) : pick(id, ['ありがとう！家でゆっくり食べます～', 'いい匂い！ありがとうございます！', 'どうも、今度はお店で食べますね！']),
  lastCall: 'ラストオーダーです！この後はお持ち帰りのみです。' as string,
  crowd: {
    afterSchool: '放課後。学生、子ども連れのお母さん、早めの夕食のお年寄りが来はじめた。',
    dinner: '夕食どき。仕事帰りの会社員と家族連れでカウンターが埋まってきた。',
    evening: '九時。子どもたちは帰った。ここからは大人が一杯やる時間。',
    midnight: '十一時半。終電を逃した人、仕事帰りの板前、ライブ帰りのバンドマンがやって来た。',
    deep: '零時半。休憩のタクシー運転手、夜間工事の職人、準夜勤明けの看護師、出勤前の市場の人、そして暴走族。',
  },
  orphanAgain: (n: string) => `ツイてる！${n}の注文がちょうど入った、出来立てをそのまま出そう！`,

  // 客の注文と反応（ID番号除去）
  order: (id: number, names: string[]) => { const l = spokenJa(names); return pick(id, [`すみません、${l}！`, `${l}お願いします。`, `${l}ください！`]) },
  /** (item 1604) おかわり: a customer at the bar whose rice is gone with their fish still before them, asking for another bowl */
  okawari: (id: number) => pick(id, ['すみません、おかわりください！', 'ご飯、おかわりお願いします。', 'おかわりもらえますか？']),
  nothing: (_id) => `うーん、今日はピンとくるものがないな…また寄らせてもらうよ！`,
  dear: (_id) => `うーん、ちょっと高いな…今日はやめとくよ。`,
  wcDirty: (_id) => `おっと…トイレの床がちょっと汚れてるな。掃除した方がいいかも。`,
  warmDrink: (_id) => `あれ？これ全然冷えてない…冷蔵庫、開けっぱなしだったのかな。`,
  fridgeEmpty: (id) => [`大将、冷蔵庫の飲み物、売り切れ？`, `飲み物の棚、空っぽだね。補充まだかな。`, `何か飲みたいのに、冷蔵庫に何もない…`][id % 3],
  fridgeGone: (id) => [`あ、最後の一本取られちゃった…`, `一足遅かった、もうないや。`, `無駄足だった、空っぽだ。`][id % 3],
  pestSeen: (_id, rat) => (rat ? `きゃっ、ネズミが走った…この店、汚すぎない？` : `え、床にゴキブリが…ちゃんと掃除してるのかな`),
  pestWarn: (rat) => (rat ? `店にネズミが出た！皿を洗って、ゴミを出して、トイレも磨いて！` : `厨房にゴキブリが出た！汚すぎる、流しの皿を洗ってゴミを出して！`),
  wcPaper: (_id) => `大変だ！トイレットペーパーが完全に切れてるぞ？！`,
  noTissue: (_id) => `あれ？引き出しのティッシュが空っぽだ、口が拭けないや…`,
  noReceipt: (_id) => `レシートの紙切れかい？気にしないで、大丈夫だよ！`,
  wcNice: (_id) => `このお店、トイレまでピカピカで清潔感があって素晴らしいね。`,
  wcGo: (_id, k) => [
    '水分とりすぎたかな、ちょっとお手洗いへ～',
    '手を洗いに少し失礼しますね、すぐ戻ります！',
    '急にお腹が…！トイレ借りまーす！',
  ][Math.abs(k) % 3],

  // スタッフと接客
  welcome: 'いらっしゃいませ！',
  sakeServe: (k) => [
    'お待たせしました、冷酒です。ごゆっくりどうぞ。',
    '日本酒一合お持ちしました。お猪口はこちらに。',
    'お待たせいたしました、お酒です。どうぞごゆっくり。',
  ][Math.abs(k) % 3],
  sideServe: (k: number, rice: boolean, soup: boolean) => (rice && soup
    ? ['ご飯とお味噌汁です、ごゆっくりどうぞ。', 'お待たせしました、ご飯とお味噌汁です。', 'ご飯とお汁、こちらに置きますね。']
    : rice ? ['ご飯お持ちしました。', 'お待たせしました、ご飯です。'] : ['お味噌汁です、熱いのでお気をつけて。', 'お待たせしました、お味噌汁です。'])[Math.abs(k) % (rice && soup ? 3 : 2)],
  serveSay: (k: number) => ['お待たせしました、ごゆっくりどうぞ。', '熱いのでお気をつけて。', '焼き魚です、熱いうちにどうぞ。'][Math.abs(k) % 3],
  /** (item 1604) their bowl taken up off their place to be filled again (おかわり), and brought back filled */
  againTake: (k: number) => ['はい、おかわりですね。お茶碗お預かりします。', 'かしこまりました、すぐお持ちしますね。', 'おかわり、少々お待ちください。'][Math.abs(k) % 3],
  againServe: (k: number) => ['おかわりお待たせしました。', 'ご飯のおかわりです、どうぞ。'][Math.abs(k) % 2],
  washSay: (k: number) => ['お皿、洗います。', '洗って乾かして戻します。', 'この山、片付けます～'][Math.abs(k) % 3],
  sweepSay: (k: number) => ['足元お気をつけて、片付けます。', '割れちゃった、近づかないでくださいね！', '破片、片付けます。'][Math.abs(k) % 3],
  whoBroke: (k: number) => ['誰だ、割ったのは！', 'また割ったな……誰だ！', '割ったのは誰だ？正直に言え！'][Math.abs(k) % 3],
  strayMutter: (k: number) => ['誰だよ、床に置いたの……', 'はいはい、戻しとこ……', 'なんでこんなとこに……', 'もう、また拾うのか……', '冷蔵庫のものは床に置かないでよ……'][Math.abs(k) % 5],
  strayOwner: (k: number) => ['誰だ、床に飲み物置いたのは……', 'ちゃんと戻しとけよ……', 'まったく、床は棚じゃないぞ……', '冷たいのは冷蔵庫だろ……'][Math.abs(k) % 4],
  sipOwnerLate: (k: number) => ['くぅ、仕事終わりの一本は格別だ。', 'お疲れさん、俺。', 'やっと一息つける。', 'これのために働いてるんだよな。'][Math.abs(k) % 4],
  sipOwner: (k: number) => ['お茶でも飲んで、ひと休み。', 'うん、よく冷えてる。', '開店前に喉を潤しとこう。', 'ふう、生き返る。'][Math.abs(k) % 4],
  sipQuiet: (k: number) => ['ふう、生き返った。', '冷たくて気持ちいい。', 'よし、もうひと頑張り！', '今のうちに一口。'][Math.abs(k) % 4],
  sipStaff: (k: number) => ['今日もお疲れさまでした。', 'ふう、生き返った。', '冷たくて気持ちいい。', 'これ飲んだら帰ろう。'][Math.abs(k) % 4],
  riceDone: (rice: string) => `[厨房] ${rice}がふっくら艶やかに炊き上がりました！`,
  soupDone: '[厨房] 味噌汁ができました！豆腐とわかめ入り、保温中です！',
  soupLow: '[厨房] 味噌汁が残りわずかです、すぐ足します！',
  fullHouse: '大入り！満席です、ありがとうございます！',
  buffOn: {
    stars: '評判が広まって、お客さんが増えるぞ！',
    streak: '連続達成、勢いに乗ってきた！',
    blessed: '恵比寿様のご加護で、商売繁盛！',
    music: '音楽につられて、お客さんが増えてきた！',
    crew: '全員揃った、どんどん入ってもらおう！',
    menu: '品書きが揃って、選び放題だ！',
    busyDay: '今日は賑わいの日、お客さんが多いぞ！',
  },
  blessOn: ['恵比寿様のご加護！鯛が跳ねて、今夜は大漁だ！', '恵比寿様のご加護！福が跳んできて、もう一品だ！', '恵比寿様のご加護！めでたい魚が二匹、商売繁盛！'],
  luckOn: (names: string) => `幸先がいいぞ！${names}、今夜は繁盛だ！`,

  // 会計と退店
  payGo: (_id, k) => pick(k, [
    'お腹いっぱい大満足！大将、お勘定頼むよ！',
    'いやあ食った食った！レジで会計しようか！',
    '最後の一口ごちそうさま！そろそろお会計で。',
    'もう食べられない……大将、お勘定！',
  ]),
  payThanks: (_id: number, k: number) => pick(k, ['ごちそうさまでした！', 'おいしかったです！', 'お腹いっぱい、ありがとう！', 'また来ます！']),
  pairTalk: [
    { kind: 'couple', eat: false, by: 'either', a: '今日は疲れたね。', b: 'じゃあ、たくさん食べよう。' },
    { kind: 'couple', eat: false, by: 'either', a: 'いい匂いがするね。', b: 'お腹すいてきた。' },
    { kind: 'couple', eat: false, by: 'either', a: 'また一緒に来ようね。', b: 'うん、約束ね。' },
    { kind: 'couple', eat: false, by: 'either', a: '何飲む？', b: 'とりあえずビールかな。' },
    { kind: 'couple', eat: false, by: 'either', a: '週末どこ行く？', b: '海でも行こうか。' },
    { kind: 'couple', eat: true, by: 'either', a: 'これ、おいしい！', b: 'ほんと、皮がパリパリ。' },
    { kind: 'couple', eat: true, by: 'either', a: 'これ食べてみて。', b: 'うん、いい香り！' },
    { kind: 'couple', eat: true, by: 'either', a: '焼き加減ちょうどいいね。', b: '大将、さすがだね。' },
    { kind: 'family', eat: false, by: 'kid', a: 'いい匂い、お腹すいた！', b: 'もうすぐ来るよ。' },
    { kind: 'family', eat: false, by: 'kid', a: 'ジュース頼んでいい？', b: 'ご飯食べてからね。' },
    { kind: 'family', eat: false, by: 'kid', a: 'あの猫、動いてる！', b: '招き猫だよ。' },
    { kind: 'family', eat: true, by: 'kid', a: 'お魚おいしい！', b: '骨に気をつけてね。' },
    { kind: 'family', eat: true, by: 'kid', a: 'もっと食べたい！', b: 'ご飯も食べてね。' },
    { kind: 'family', eat: true, by: 'grown', a: 'おいしい？', b: 'すっごくおいしい！' },
    { kind: 'couple', eat: false, by: 'either', a: 'ダイエットは明日から。', b: 'それ、昨日も聞いた。', laugh: 'both' },
    { kind: 'couple', eat: true, by: 'either', a: 'この魚、こっち見てる。', b: '一杯どう？って言ってるんだよ。', laugh: 'both' },
    { kind: 'family', eat: true, by: 'kid', a: 'ほっぺにご飯粒ついてる！', b: 'あとで食べる用だよ。', laugh: 'a' },
  ] as readonly PairLine[],
  itadaki: (_id: number, k: number) => pick(k, ['いただきます！', 'いただきまーす！', 'おいしそう、いただきます！']),
  kanpai: (_id: number, k: number) => pick(k, ['乾杯！', 'かんぱーい！', 'お疲れさま、乾杯！']),
  cashierThanks: (hour = 20) => `ありがとうございました。${({ morning: '良い一日を！', afternoon: 'お気をつけて！', evening: 'またお越しください！', late: '夜道、お気をつけて！' } as const)[partOfDay(hour)]}`,
  askCarrier: (_id, k) => pick(k, ['電子レシートはお使いですか？', 'レシートのバーコードはお持ちですか？', 'レシートはスマホに入れますか？']),
  carrierYes: (_id, k) => pick(k, ['はい、これで。', 'はい、お願いします。', 'スマホに入れてください。', 'バーコード、ここです。']),
  carrierNo: (_id, k) => pick(k, ['いえ、紙でお願いします。', '紙のレシートをください。', '持ってないので、紙で。', '紙で。くじの番号を見たいので！']),
  billIs: (bill, saved) => (saved ? `入りました。${bill}になります。` : `はい、${bill}になります。`),
  invoiceHere: (card) => (card ? 'お済みです。こちらレシートです。' : 'こちらレシートです。'),
  cashTaken: (given: string, exact: boolean) => (exact ? `${given}ちょうどお預かりします。` : `${given}お預かりします。`),
  changeBack: (change: string, slip = false) => (slip ? `${change}のお返しとレシートです。` : `${change}のお返しです。お確かめください。`),
  wcBack: (_id, k) => pick(k, [
    'ふぅ～すっきりした！さあ、焼き魚の続きを平らげるぞ！',
    'さっぱりした！香ばしい匂いに胃袋がまた刺激されるな！',
    'ただいま～料理まだ温かいかな？',
    'すっきり！これでまだまだ食べられるぞ！',
  ]),
  angry: (id: number) => pick(id, ['待ちすぎ、もういいです。', '来ないから帰ります。', 'また今度にします。']),
  dark: (_id) => `うわっ、急に真っ暗？！停電か？それとも閉店かい？`,
  darkGone: (_id) => `一寸先も闇じゃ魚の骨も見えやしない！お暇させてもらうよ！`,
  smoky: (id, hood = false) => pick(id, ['ゴホッ、ちょっと煙たいな…', '煙がすごい、目にしみる。', '店中煙だらけ、服まで焼き魚の匂いだ。', ...(hood ? [] : ['換気扇、回ってないの？煙たいよ。'])]),
  benchWait: (id) => pick(id, [`満席かぁ⋯⋯じゃあここで座って待つよ。`, `繁盛してるね！ここで順番待ちするよ。`, `席がない？じゃあ待つよ、絶対食べたいし！`]),
  benchGone: (id) => pick(id, [`席が空かないな、また今度にするよ。`, `やっぱり空かないか……次は早めに来よう。`, `腹が限界だ、他を当たるよ！`]),
  verdict: (id: number, _n: string, stars: number) => pick(id, [
    ['ちょっと焦げてる…', '思ってたのと違うな。'],
    ['まあまあかな。', '普通だね。'],
    ['なかなか香ばしい。', 'ビールに合う！'],
    ['外はカリッと中はふっくら、おいしい！', '火加減ばっちり、おいしい！'],
    ['うますぎる！', '今まで食べた中で一番！'],
  ][Math.max(0, Math.min(4, stars - 1))]),
  sick: (_id, n) => `うっ…この${n}、なんか傷んでないか…お腹が激痛だ、トイレどこだーっ！`,
  trial: (who, names) => `【新作開発】${who}が自慢の逸品を考案：${names.join('、')}！レシピ帖に記録完了！`,
  trialNone: (who) => `${who}：素材が足りないな。上質な仕入れがないと腕が振るえないぜ！`,
}

const EN: typeof ZH = {
  // Grilling & Kitchen Action
  addCharcoal: 'The flame is dying down. Adding two fresh Binchotan coals!',
  noCharcoal: 'We’re completely out of charcoal! The sack is empty—place an order quick!',
  tooHot: 'Too hot! A splash of water to calm the coals down.',
  outOf: (k: string) => {
    const map: Record<string, string> = {
      salt: 'rock salt',
      soy: 'special soy sauce',
      milk: 'condensed milk',
      peanut: 'peanut powder',
      miso: 'red miso',
      wasabi: 'fresh wasabi',
      shichimi: 'shichimi chili',
      yuzu: 'yuzu kosho',
      lemon: 'fresh lemon',
    }
    return `Out of ${map[k] ?? k}! We will have to serve this one unseasoned!`
  },
  done: (n: string) => `${n}, done!`,
  /** the owner calling a dish off the fire, over his head (item 180) */
  callDone: (n: string) => `${n}, up!`,
  seasoned: (n: string, k: string | string[]) => {
    const map: Record<string, string> = {
      salt: 'rock salt', soy: 'soy glaze', milk: 'condensed milk', peanut: 'peanut powder', miso: 'red miso', wasabi: 'wasabi', shichimi: 'shichimi',
      yuzu: 'yuzu kosho', lemon: 'lemon',
    }
    // (two or more said in one, the last after an 'and' (item 46))
    const xs = [k].flat().map((x) => map[x] ?? '')
    return `${n}, with ${xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0]}.`
  },
  onFire: (n: string) => `${n} on the grill.`,
  fanned: (n: string) => `Fanning the embers for ${n}! Fanning up the aroma!`,
  stickAway: 'Hot skewers cleared with chef speed!',
  shellAway: 'Shell cleared away, bowl’s free!',
  noSkewer: 'Out of skewers! The used ones need washing first!',
  skewerWash: 'Scrubbing the skewers till they shine!',
  deliveryIn: (from: string, what: string) => `${from}'s all in: ${what}. I'll put it away!`,
  orderedIn: (what: string, more: boolean) => `Ordering: ${what}${more ? ' and more' : ''}. Quick as you can, please!`,
  deliveryChecked: (from: string, what: string) => `${from} is here. Checking it: ${what}. All there!`,
  burntAway: 'Blast, it charred! Can’t serve this to valued guests—toss it and restart!',
  burntNone: (n: string) => `That was the last of the ${n}: nothing to grill again. Apologise, and give them their money back for it!`,
  orphanAway: 'The patron left... On the square tray to keep warm for the next order!',
  orphanMeal: (n: string) => `They've gone, and we're closed: this ${n} is the staff's supper!`,
  staffMeal: (n: number) => `Closing time: the ${n} left on the square tray make the staff's supper!`,
  noSide: (kind: 'rice' | 'soup') => kind === 'rice' ? "A customer wanted a bowl of rice, but we're out of rice! Order some in from the stock." : "A customer wanted miso soup, but we're out! Order some in from the stock.",
  takeoutOrder: (items: string[]) => `Takeaway: ${tallyNames(items, ' ×').join(', ')}. They're waiting at the till!`,
  phoneOrder: (items, app, at) => app ? `${app} delivery: ${tallyNames(items, ' ×').join(', ')}, out by ${at}!` : `Phone takeaway: ${tallyNames(items, ' ×').join(', ')}, fetched at ${at}!`,
  phoneNone: (app) => app ? `Nothing left for ${app}'s order: turned down.` : 'Nothing left of what they rang for: had to say sorry.',
  phoneMissed: (app) => app ? `Nobody took ${app}'s order in time: it was cancelled.` : 'Nobody got to the phone in time: they hung up.',
  phoneTaken: (app, n) => `${app}, ${n} ${n === 1 ? 'dish' : 'dishes'}: got it!`,
  phoneHello: 'Hello, Hibachi Izakaya!',
  phoneBack: (n, at) => `${n} ${n === 1 ? 'dish' : 'dishes'}, ready at ${at}!`,
  phoneSorry: 'So sorry, we have sold out...',
  phoneLate: 'So sorry, orders are over for today: we could not make it in time...',
  phoneTooLate: (app) => app ? `${app}'s order could not be made in time: orders are over for today.` : 'A phone takeaway could not be made in time: orders are over for today.',
  phoneHold: 'Hibachi Izakaya! Could you hold a moment, please?',
  phoneResume: 'Sorry to keep you waiting! Go ahead.',
  takeoutHand: (rider: boolean) => rider ? 'Here you go. Ride safe!' : 'Thanks for waiting! Your takeaway, enjoy~',
  takeoutHi: (id: number, rider: boolean, rang = false) => rider ? pick(id, ['Hi, delivery pickup!', 'Here to pick up a delivery!', 'Pickup for a delivery, please~'])
    : rang ? pick(id, ['Hi, I am here for my takeaway~', 'I rang about a takeaway~', 'Here for the takeaway I rang in!']) : pick(id, ['Hi, a takeaway please~', 'Takeaway, please!', 'I would like a takeaway~']),
  takeoutHiBack: (rider: boolean) => rider ? 'Sure, it will be right out, one moment!' : 'Sure, just a moment~',
  takeoutOver: 'So sorry, orders are over for today! We could not make it in time.',
  seatsHi: (id: number) => pick(id, ['Any seats left?', 'Just me, can I still eat in?', 'Am I too late to sit down?']),
  seatsOver: 'Sorry, no more eating in tonight, but takeaway is still on!',
  seatsTake: (id: number) => pick(id, ['Takeaway it is then!', 'I will take it home then~', 'OK, one to take away!']),
  allOver: 'So sorry, we are done for tonight, takeaway too. Do come earlier tomorrow!',
  lastTake: 'Takeaway and delivery are closed now too! We finish these and shut.',
  takeoutLate: (rider: boolean) => rider ? 'We are so sorry, this one did not make it. We will cancel it!' : 'We are so sorry, yours did not make it. No charge today!',
  takeoutGivenUp: (app: string) => app ? `${app}'s order did not make it in time: cancelled and refunded.` : 'A takeaway did not make it in time: apologised and refunded.',
  takeoutNoBack: (id: number, rider: boolean) => rider ? pick(id, ['OK, I will tell the app.', 'Got it, I will report it.']) : pick(id, ['I see, I will come earlier next time~', 'No problem, another day then!', 'All right, good night~']),
  takeoutCall: 'Your takeaway is ready! Pay here, please~',
  takeoutThanks: (id: number, rider: boolean) => rider ? pick(id, ['Got it, delivering now!', 'Thanks, off I go!', 'Cheers, see you!']) : pick(id, ['Thanks! I will enjoy it at home~', 'Smells great, thank you!', 'Thanks, I will eat in next time!']),
  lastCall: 'Last orders! Takeaway only from now.' as string,
  crowd: {
    afterSchool: "School's out: students, mothers with their children and the old folk at their early supper are coming in.",
    dinner: 'Dinner time: the offices let out, and families fill the counter.',
    evening: "Nine o'clock: the children have gone home. Now it's the grown-ups' time for a drink after work.",
    midnight: 'Half past eleven: those who missed the last train, cooks off their shift, a band off the stage.',
    deep: 'Half past midnight: taxi drivers on their break, the night road crews, nurses off the late shift, market hands on their way to work, and the bikers.',
  },
  orphanAgain: (n: string) => `What luck! An order just rolled in for ${n}—send it out piping hot!`,

  // Customer Ordering & Feedback (Stripped #ID prefix)
  order: (id: number, names: string[]) => { const l = spokenEn(names); return pick(id, [`Excuse me, ${l}!`, `${l}, please.`, `Could I get ${l}?`]) },
  /** (item 1604) おかわり: a customer at the bar whose rice is gone with their fish still before them, asking for another bowl */
  okawari: (id: number) => pick(id, ['Excuse me, another bowl of rice!', 'Could I get some more rice?', 'More rice, please!']),
  nothing: (_id) => `Nothing catching my eye right now... Catch you next time!`,
  dear: (_id) => `A bit pricey for me... maybe another time.`,
  wcDirty: (_id) => `Yikes... the restroom floor is rather grimy. Needs a scrub!`,
  warmDrink: (_id) => `Huh? This isn't cold at all... was the fridge left open?`,
  fridgeEmpty: (id) => [`The fridges are sold out?`, `Not a drink left in there. Restocking soon?`, `I wanted a drink, and the fridge is empty...`][id % 3],
  fridgeGone: (id) => [`Oh, someone took the last one...`, `Too late, they're all gone.`, `Walked over for nothing. It's empty.`][id % 3],
  pestSeen: (_id, rat) => (rat ? `Eek, a rat just ran past... this place is filthy` : `Ugh, a cockroach on the floor... doesn't anyone clean here?`),
  pestWarn: (rat) => (rat ? `There's a rat in the shop! Wash the dishes, take the rubbish out, scrub the toilets!` : `Cockroaches in the kitchen! It's too dirty: wash what's in the sink and take the rubbish out!`),
  wcPaper: (_id) => `Emergency! There is not a single scrap of toilet paper in here?!`,
  noTissue: (_id) => `Wait, the napkin drawer on the table is bone dry... Can’t wipe up!`,
  noReceipt: (_id) => `Receipt printer out of paper? Don’t worry about it, all good!`,
  wcNice: (_id) => `Even the restroom here is sparkling clean and fresh. Love the attention to detail!`,
  wcGo: (_id, k) => [
    'That drink went right through me, popping to the loo~',
    'Pardon me, just stepping away to wash up!',
    'Oof, rumbling belly... heading to the restroom!',
  ][Math.abs(k) % 3],

  // Staff & Greeting
  welcome: 'Irasshaimase! Welcome!',
  sakeServe: (k) => [
    'Here is your sake, chilled. Please enjoy.',
    'Your sake, and the cup right here. Enjoy.',
    'One go of sake for you. Take your time.',
  ][Math.abs(k) % 3],
  sideServe: (k: number, rice: boolean, soup: boolean) => (rice && soup
    ? ['Your rice and miso soup. Enjoy.', 'Rice and miso soup, right here.', 'Rice and soup for you. Careful, it is hot.']
    : rice ? ['Your rice, fresh from the pot.', 'Here is your rice. Enjoy.'] : ['Your miso soup. Careful, it is hot.', 'Miso soup for you. Enjoy.'])[Math.abs(k) % (rice && soup ? 3 : 2)],
  serveSay: (k: number) => ['Thanks for waiting, enjoy!', 'Careful, it is hot. Enjoy!', 'Grilled fish, best while hot!'][Math.abs(k) % 3],
  /** (item 1604) their bowl taken up off their place to be filled again (おかわり), and brought back filled */
  againTake: (k: number) => ['Sure, I will take your bowl and fill it up.', 'Another bowl? Right away.', 'One more rice, coming up.'][Math.abs(k) % 3],
  againServe: (k: number) => ['Here is your rice refill.', 'Another bowl of rice. Enjoy.'][Math.abs(k) % 2],
  washSay: (k: number) => ['Dishes, on it.', 'Washed, dried, back on the rack.', 'Leave this pile to me.'][Math.abs(k) % 3],
  sweepSay: (k: number) => ['Mind your step, sweeping up.', 'Broken! Keep clear, please.', 'Got the shards.'][Math.abs(k) % 3],
  whoBroke: (k: number) => ['Who broke this?!', 'Another one smashed... who was it?!', 'Who broke it? Own up!'][Math.abs(k) % 3],
  strayMutter: (k: number) => ['Who left this on the floor...', 'Back you go, back you go...', 'How did this end up down here...', 'Picking up again, huh...', 'Fridge things do not live on the floor...'][Math.abs(k) % 5],
  strayOwner: (k: number) => ['Who left a drink on my floor...', 'A good bottle, back where it belongs.', 'Honestly, the floor is not a shelf...', 'Cold ones go in the fridge...'][Math.abs(k) % 4],
  sipOwnerLate: (k: number) => ['Ah, nothing beats the one after closing.', 'Good work today, me.', 'Finally, a breather.', 'This is what I work for.'][Math.abs(k) % 4],
  sipOwner: (k: number) => ['A sip of tea, then back to it.', 'Mm, nice and cold.', 'Wet my throat before we open.', 'Phew, that hits the spot.'][Math.abs(k) % 4],
  sipQuiet: (k: number) => ['Phew, that brings me back.', 'Nice and cold.', 'Right, back to it!', 'A sip while it\'s quiet.'][Math.abs(k) % 4],
  sipStaff: (k: number) => ['Good work today, everyone.', 'Phew, that brings me back.', 'Nice and cold.', 'One drink, then home.'][Math.abs(k) % 4],
  riceDone: (rice: string) => `[Kitchen] Freshly steamed ${rice} rice is ready! Fluffy and fragrant!`,
  soupDone: '[Kitchen] The miso soup is hot, tofu and wakame in, kept warm!',
  soupLow: '[Kitchen] Only a few bowls of miso soup left: more going on soon!',
  fullHouse: 'Full house! Every seat taken, thank you all!',
  buffOn: {
    stars: "Word's got round: more are coming in!",
    streak: "Another target met: we're on a roll!",
    blessed: "Ebisu's blessing: may business boom!",
    music: "The music's drawing them in!",
    crew: 'A full crew: we can take more in!',
    menu: 'A full menu: something for everyone!',
    busyDay: 'A busy day: here they come!',
  },
  blessOn: ["Ebisu's blessing! The bream leaps: a big catch tonight!", "Ebisu's blessing! Luck leaps in: one dish more each!", "Ebisu's blessing! Two fish leap: may business boom!"],
  luckOn: (names: string) => `A lucky start: ${names}!`,

  // Checkout & Departure
  payGo: (_id, k) => pick(k, [
    'Bursting at the seams! Check please, Chef!',
    'What a feast! Let’s head to the register and settle up!',
    'Last bite done! Time to pay up.',
    'I can’t eat another thing… check, please!',
  ]),
  payThanks: (_id: number, k: number) => pick(k, ['Thanks, that was great!', 'Gochisousama!', 'So full, thank you!', 'We will be back!']),
  pairTalk: [
    { kind: 'couple', eat: false, by: 'either', a: "I'm so tired today.", b: "Then let's eat well." },
    { kind: 'couple', eat: false, by: 'either', a: 'It smells so good in here.', b: "Now I'm starving." },
    { kind: 'couple', eat: false, by: 'either', a: "Let's come here again.", b: "Deal, it's a promise." },
    { kind: 'couple', eat: false, by: 'either', a: 'What are you drinking?', b: 'A beer to start.' },
    { kind: 'couple', eat: false, by: 'either', a: 'Where to this weekend?', b: 'Maybe the beach.' },
    { kind: 'couple', eat: true, by: 'either', a: 'This is so good!', b: "The skin's so crispy." },
    { kind: 'couple', eat: true, by: 'either', a: 'Here, try this.', b: 'Mm, smells great!' },
    { kind: 'couple', eat: true, by: 'either', a: 'Grilled just right.', b: "The chef's good." },
    { kind: 'family', eat: false, by: 'kid', a: "It smells good, I'm hungry!", b: "It's coming soon." },
    { kind: 'family', eat: false, by: 'kid', a: 'Can I get a juice?', b: 'After your rice.' },
    { kind: 'family', eat: false, by: 'kid', a: "That cat's moving!", b: "It's a lucky cat." },
    { kind: 'family', eat: true, by: 'kid', a: 'The fish is yummy!', b: 'Watch the bones.' },
    { kind: 'family', eat: true, by: 'kid', a: 'I want more!', b: 'Eat your rice too.' },
    { kind: 'family', eat: true, by: 'grown', a: 'Is it good?', b: 'Super good!' },
    { kind: 'couple', eat: false, by: 'either', a: 'My diet starts tomorrow.', b: 'You said that yesterday.', laugh: 'both' },
    { kind: 'couple', eat: true, by: 'either', a: 'This fish is looking at me.', b: "It's asking if you want a drink.", laugh: 'both' },
    { kind: 'family', eat: true, by: 'kid', a: "There's rice on your cheek!", b: 'Saving it for later.', laugh: 'a' },
  ] as readonly PairLine[],
  itadaki: (_id: number, k: number) => pick(k, ["Let's eat!", 'Looks great, digging in!', 'Thanks for the food!']),
  kanpai: (_id: number, k: number) => pick(k, ['Cheers!', 'Kanpai!', 'Bottoms up!']),
  cashierThanks: (hour = 20) => `Thank you for coming. ${({ morning: 'Have a good day!', afternoon: 'Take care!', evening: 'Enjoy your evening!', late: 'Safe home tonight!' } as const)[partOfDay(hour)]}`,
  askCarrier: (_id, k) => pick(k, ['Do you have an e-invoice barcode?', 'Invoice to your phone?', 'Is the invoice going on your phone?']),
  carrierYes: (_id, k) => pick(k, ['Yes, here.', 'Yes, please.', 'On my phone, thanks.', 'Here’s my barcode.']),
  carrierNo: (_id, k) => pick(k, ['No, just print it.', 'On paper, please.', 'I don’t have one, print it please.', 'On paper: I want to check the lottery!']),
  billIs: (bill, saved) => (saved ? `Got it. That’s ${bill}.` : `Sure. That’s ${bill}.`),
  invoiceHere: (card) => (card ? 'All done. Here’s your invoice.' : 'Here’s your invoice.'),
  cashTaken: (given: string, exact: boolean) => (exact ? `${given}, exactly. Thank you!` : `Out of ${given}.`),
  changeBack: (change: string, slip = false) => (slip ? `Here’s your change, ${change}, and your invoice.` : `Here's your change, ${change}.`),
  wcBack: (_id, k) => pick(k, [
    'Whew, refreshed and recharged! Back to the grilled fish feast!',
    'All washed up! That charcoal smoke aroma has my appetite roaring again!',
    'I’m back~ hope my food’s still warm!',
    'Much better! Ready for another round!',
  ]),
  angry: (id: number) => pick(id, ['Too long a wait. I am off.', 'Still nothing... I am leaving.', 'Never mind, another time.']),
  dark: (_id) => `Whoa, lights out?! Did a breaker flip or are we closing?!`,
  darkGone: (_id) => `Pitch black in here—can’t even see the fish bones! I’m out!`,
  smoky: (id, hood = false) => pick(id, ['Cough, cough… bit smoky in here.', 'So much smoke, my eyes are stinging.', 'The whole place is smoke. My clothes smell of fish now.', ...(hood ? [] : ['Is the extractor off? It’s so smoky.'])]),
  benchWait: (id) => pick(id, [`Full up, huh… I’ll sit here and wait my turn.`, `Busy place! I’ll wait here in line.`, `No seats? I’ll wait, I really want to eat here!`]),
  benchGone: (id) => pick(id, [`No seat coming free. Another time, then.`, `Still nothing… I’ll come earlier next time.`, `I’m too hungry to wait, trying elsewhere!`]),
  verdict: (id: number, _n: string, stars: number) => pick(id, [
    ['A bit burnt...', 'Not what I hoped.'],
    ['It is okay.', 'Pretty average.'],
    ['Nice and smoky.', 'Great with a beer!'],
    ['Crisp outside, tender inside!', 'Grilled just right!'],
    ['Incredible!', 'The best I have ever had!'],
  ][Math.max(0, Math.min(4, stars - 1))]),
  sick: (_id, n) => `Ugh... that ${n} tasted funky... My stomach is cramping! Restroom, stat!`,
  trial: (who, names) => `[Culinary R&D] ${who} concocted an inventive new recipe: ${names.join(', ')}! Saved to notebook!`,
  trialNone: (who) => `${who}: Not enough ingredients in stock. Order fresh supplies before testing new dishes!`,
}

export const LINES: Record<Lang, typeof ZH> = { zh: ZH, ja: JA, en: EN }

/** (item 1539, the owner's 「接單的時候也得有鈴聲、互動」) the kitchen answering an order's call as its ticket prints, one of the cooks, each
 * their own way of it; by how the order came: sat at the bar (said back to them already: the rest of the kitchen's answer), a takeaway at the
 * till, one rung in, a delivery's */
/** (item 2023: a dish on the house for one kept waiting, the owner's word for it) */
export const TICKET_HEARD: Record<Lang, Record<'seat' | 'walk' | 'call' | 'app' | 'treat', readonly string[]>> = {
  zh: { treat: ['招待一份，馬上做！', '招待的先做，好！'], seat: ['好～！', '收到！', '來了來了！', '馬上做！'], walk: ['外帶收到！', '外帶一張，好！'], call: ['電話單收到！', '電話外帶，好！'], app: ['外送單收到！', '外送一張，好！'] },
  ja: {
    treat: ['サービス一丁、すぐ作ります！', 'サービス、先にやります！'], seat: ['はい、喜んでー！', 'はいよー！', 'ありがとうございまーす！', '入りまーす！'], walk: ['お持ち帰り、はいよー！', 'テイクアウト入りまーす！'],
    call: ['電話のお持ち帰り、はいよー！', 'お電話のご注文、入りまーす！'], app: ['デリバリー入りまーす！', 'デリバリー、はいよー！'],
  },
  en: { treat: ['One on the house, on it!', 'The treat first, got it!'], seat: ['Heard!', 'Yes, chef!', 'Got it!', 'On it!'], walk: ['Takeaway, heard!', 'One to go, got it!'], call: ['Phone order, heard!', 'Phone takeaway, got it!'], app: ['Delivery, heard!', 'Delivery order, got it!'] },
}

// (item 1553, the owner's 「增加一個廚餘桶，如果有客人沒吃完」) what a customer says now and then putting down what they won't finish, by why
// (game/guests/leftovers' LeftWhy; not the sick: what they say is their own): two of each, which by who's saying it
export type LeftSays = 'full' | 'drunk' | 'hurry' | 'cross' | 'taste'
export const LEFT_LINES: Record<Lang, Record<LeftSays, readonly [string, string]>> = {
  zh: {
    full: ['好飽……吃不下了。', '點太多了，剩下的就不吃了。'],
    drunk: ['喝太多了，吃不太下……', '酒喝飽了，菜吃不完了。'],
    hurry: ['要打烊了，先這樣吧。', '時間差不多了，不吃了。'],
    cross: ['……算了，不吃了。', '沒胃口了。'],
    taste: ['這個……不太合我胃口。', '味道不太對，不吃了。'],
  },
  ja: {
    full: ['お腹いっぱい……もう食べられない。', '頼みすぎたな、残りはもういいや。'],
    drunk: ['飲みすぎて箸が進まない……', 'お酒でお腹いっぱいだ。'],
    hurry: ['もう閉店か、ここまでにしよう。', 'そろそろ時間だ、ごちそうさま。'],
    cross: ['……もういいや。', '食欲なくなった。'],
    taste: ['これは……ちょっと口に合わないな。', 'なんか味が違う、やめとこう。'],
  },
  en: {
    full: ['So full... I can’t finish this.', 'Ordered too much. I’ll leave the rest.'],
    drunk: ['Drank too much to eat...', 'Too much to drink, no room left.'],
    hurry: ['Closing time, I’ll stop here.', 'Time’s up, I’ll leave it.'],
    cross: ['...Forget it, I’m done.', 'Lost my appetite.'],
    taste: ['This one’s... not for me.', 'Doesn’t taste right. I’ll pass.'],
  },
}
export const leftLine = (lang: Lang, id: number, why: LeftSays) => LEFT_LINES[lang][why][Math.abs(id) % 2]
