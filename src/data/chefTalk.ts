// What the second chef says back when talked to (game/chefChat.ts works out what was asked). He's a person, not a
// form: a few ways of saying each thing, picked at random, now and then a bit of what he's doing as he says it
// (（擦了擦手）), and some small talk — the weather, whether he's tired, who he is, how business is, a joke when
// asked — and when he doesn't follow, he says so and suggests something to make instead.
import type { Lang } from '@/data/i18n'

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]
/** sometimes (chance p) a bit more */
const maybe = (p: number, s: string) => (Math.random() < p ? s : '')

/** what he's doing as he speaks, now and then */
const ASIDE: Record<Lang, string[]> = {
  zh: ['（擦了擦手）', '（把毛巾甩上肩）', '（翻了一下炭）', '（抬頭看了你一眼）', '（一邊切菜一邊說）', '（笑了笑）', '（壓低聲音）'],
  ja: ['（手を拭きながら）', '（炭を返しつつ）', '（ちらっと顔を上げて）', '（笑って）'],
  en: ['(wiping his hands) ', '(turning the coals) ', '(looking up) ', '(smiling) '],
}
const aside = (lang: Lang, p = 0.3) => maybe(p, pick(ASIDE[lang]))

/** (item 2028) under this it's better seasoned another way than put on the menu (what `verdict` says of it) */
export const POOR = 55
/** a word on how a dish came out, by its taste (0-100) */
const verdict: Record<Lang, (taste: number) => string> = {
  zh: (t) => pick(t >= 85 ? ['這個好吃，我自己都想多吃一口。', '這道可以當招牌了。', '漂亮，客人一定喜歡。', '欸這個真的不錯，你嚐嚐看。', '這味道，我敢掛保證。']
    : t >= 70 ? ['味道不錯，可以上菜單。', '還行，賣得出去。', '這道穩的。', '中規中矩，不會出錯。', '嗯，有點意思。']
    : t >= 55 ? ['普普通通，能賣，但不會讓人記住。', '還可以，就是少了點什麼。', '說好吃嘛……也還好。']
    : ['老實說……這個不太搭。', '這味道我不太推，客人可能會皺眉。', '做是做了，但我不會推薦。', '呃，我自己吃了一口就放下了。']),
  ja: (t) => pick(t >= 85 ? ['これは旨い。看板にできますよ。', '上出来です。', 'いやあ、これはいい。'] : t >= 70 ? ['悪くない、メニューに出せます。', 'いけますね。']
    : t >= 55 ? ['まあまあですね。', '可もなく不可もなく、かな。'] : ['正直……合わないですね。', 'お勧めはしません。']),
  en: (t) => pick(t >= 85 ? ['This is good, could be a signature dish.', 'Lovely, customers will love it.'] : t >= 70 ? ['Tastes good, it can go on the menu.', 'Solid.']
    : t >= 55 ? ['So-so: it’ll sell, but nobody will remember it.'] : ['Honestly... this doesn’t go together.', 'I wouldn’t recommend it.']),
}

/** (item 2028) why it came out as it did, in one, on its card (game/kitchen/chefTurn's whyOf): `food`, the food; `k`, the seasoning */
export const WHY: Record<Lang, (say: string, food: string, k: string, salty: boolean) => string> = {
  zh: (say, food, k, salty) => (({ suits: `${k}跟${food}很搭`, steady: `${k}配${food}，穩穩的`, clash: `${k}跟${food}不搭`, crowded: '調味太多，搶了味道', plain: `${food}吃原味就很好`, bare: `有點淡，加${k}會更香`, heat: '火候剛好', crisp: '炸得酥脆', neat: '切得俐落', off: '火候差了一點' }) as Record<string, string>)[say] + (salty ? '，有點鹹' : ''),
  ja: (say, food, k, salty) => (({ suits: `${food}と${k}は相性抜群`, steady: `${k}で手堅い味`, clash: `${food}に${k}は合わない`, crowded: '味付けが多すぎる', plain: `${food}はそのままが一番`, bare: `少し淡い、${k}が欲しい`, heat: '火加減がちょうどいい', crisp: 'からっと揚がった', neat: '切り口がきれい', off: '火加減が惜しい' }) as Record<string, string>)[say] + (salty ? '、少し塩辛い' : ''),
  en: (say, food, k, salty) => (({ suits: `${k} suits ${food}`, steady: `${k} on ${food}: solid`, clash: `${k} doesn’t suit ${food}`, crowded: 'Too many seasonings', plain: `${food} is best plain`, bare: `A bit plain, wants ${k}`, heat: 'Cooked just right', crisp: 'Fried crisp', neat: 'Neatly cut', off: 'The heat was a little off' }) as Record<string, string>)[say] + (salty ? ', a bit salty' : ''),
}

/** (item 2028) what he's at with a dish he's been asked for, on the talk's line of it (game/kitchen/trialRun): `food`, what it's made of; `rod`, it goes on a skewer */
export const TRIAL_WORDS: Record<Lang, (at: { step: string; hold: string | null }, dish: string, food: string, rod: boolean) => string> = {
  zh: ({ step, hold }, dish, food, rod) => (hold === 'in' ? `${dish}：上班就做` : hold === 'shut' ? `${dish}：收店後做` : hold === 'hearth' ? (rod ? '串好了，等你用完爐子' : '備好料了，等你用完爐子')
    : hold === 'owner' ? (step === 'wait' ? `${dish}：等你回來就做` : rod ? '串好了，等你回來上火' : '備好料了，等你回來上火')
    : ({ wait: `${dish}：排下一道`, fetch: `去拿${food}`, cut: rod ? `${food}切好、串起來` : `處理${food}`, fire: rod ? '串好了，上火' : '備好了，上火', cook: '調味、顧火候', plate: '裝盤', serve: '端過去給你', taste: '請你嚐一口' } as Record<string, string>)[step] ?? dish),
  ja: ({ step, hold }, dish, food, rod) => (hold === 'in' ? `${dish}：出勤したら作ります` : hold === 'shut' ? `${dish}：閉店後に作ります` : hold === 'hearth' ? `${rod ? '串打ち完了' : '仕込み完了'}、火が空くのを待っています`
    : hold === 'owner' ? (step === 'wait' ? `${dish}：お戻りになったら作ります` : `${rod ? '串打ち完了' : '仕込み完了'}、お戻りを待っています`)
    : ({ wait: `${dish}：この次に作ります`, fetch: `${food}を取りに行きます`, cut: rod ? `${food}を切って串打ち` : `${food}を仕込み中`, fire: rod ? '串打ち完了、火にかけます' : '仕込み完了、火にかけます', cook: '味付けと火加減', plate: '盛り付け', serve: 'お持ちします', taste: '味見をどうぞ' } as Record<string, string>)[step] ?? dish),
  en: ({ step, hold }, dish, food, rod) => (hold === 'in' ? `${dish}: once I’m in` : hold === 'shut' ? `${dish}: after we shut` : hold === 'hearth' ? `${rod ? 'Skewered' : 'Prepped'}, waiting for the fire`
    : hold === 'owner' ? (step === 'wait' ? `${dish}: once you’re back` : `${rod ? 'Skewered' : 'Prepped'}, waiting for you`)
    : ({ wait: `${dish}: next up`, fetch: `Fetching: ${food}`, cut: rod ? `Cutting and skewering: ${food}` : `Prepping: ${food}`, fire: rod ? 'Skewered, onto the fire' : 'Prepped, onto the fire', cook: 'Seasoning, minding the fire', plate: 'Plating up', serve: 'Bringing it over', taste: 'Have a taste' } as Record<string, string>)[step] ?? dish),
}

export const CHEF_TALK = {
  zh: {
    hello: () => pick(['老闆好！今天想試什麼？', '在呢，要做什麼跟我說。', '老闆，有什麼吩咐？', '來了來了，今天想吃點什麼？', '老闆，炭我先顧著，要做什麼喊一聲。']),
    thanks: () => pick(['應該的。', '不會不會，有事再叫我。', '老闆客氣了。', '哈，這是我的工作嘛。', '有你這句話就夠了。']) + aside('zh'),
    unknown: (suggest: string) => pick([
      `老闆，這句我沒聽懂耶……要不要我先烤個${suggest}？`,
      '嗯？你是說……？（歪頭）不然跟我說想吃魚、肉還是蔬菜，我來配。',
      `我腦袋轉不過來了，哈哈。說個食材，像「${suggest}」，或說「你決定」也行。`,
      `這個我不太懂，我只會烤東西啦。要不要來份${suggest}？`,
    ]),
    confused: () => pick(['（看了看你）怎麼了？想到什麼就說，我都聽著。', '哈，老闆你這表情……是想吃什麼又說不出來吧？', '別急，慢慢說。想吃魚、肉，還是要我決定？']),
    makeWhat: () => pick(['要做哪一道？跟我說食材，要加什麼調味也可以講。', '好啊，做什麼？', '你說，我來烤。魚、肉、蔬菜都有。', '想吃什麼？說不出名字的話，說「魚」或「肉」也行。']),
    no: () => pick(['好，那先這樣。', '沒問題，需要再叫我。', '了解，我去顧火。', '行，那我先備料。']),
    noStock: (dish: string) => pick([`${dish}的材料沒了，先進貨吧。`, `冰箱裡沒有做${dish}的料了，老闆要先叫貨。`, `欸，${dish}的料剛好用完了，要先補貨。`]),
    unknownFood: () => pick(['這個我們店裡沒有耶，換一樣吧。', '這個沒進貨喔，要不要看看別的？']),
    // (item 2028: `on`, the menu has it already; not on it, whether to put it on, from the card under his words: ui/panels/ChefCard)
    made: (dish: string, taste: number, chose: boolean, on = false) =>
      `${aside('zh', 0.25)}${chose ? pick([`我照我的方式做成${dish}了。`, `那我做成${dish}。`, `交給我就對了，${dish}，`]) : pick([`${dish}好了，`, `來，${dish}。`, `${dish}做好了，`, `${dish}出爐，小心燙。`])}${verdict.zh(taste)}${on ? '這道菜單上已經有了。' : taste < POOR ? '要再調一下嗎？' : '要上架嗎？'}`,
    warn: (dish: string) => pick([`${dish}？……這個搭配有點冒險，`, `老闆確定？${dish}我是沒做過，`, `${dish}啊……好吧，你是老闆，`]),
    batchNone: () => pick(['能試的都試過了，或是材料不夠了。', '欸，沒東西可試了，要嘛都試過了，要嘛缺料。']),
    /** (item 2024) the house's new dishes: the chip; what's to be bought in first, each with what one costs; which there are, the first offered (item 2028) */
    newChip: '試做新菜',
    newNeeds: (goods: string[]) => `${goods.join('、')}要先到庫存叫貨才能做。`,
    newOnes: (names: string[]) => (names.length > 1 ? `新菜有${names.join('、')}。先做${names[0]}？` : `新菜有${names[0]}，要做嗎？`),
    advise: (food: string, best: string, dish: string) => pick([`${food}的話，我會${best}，做成${dish}，要我做做看嗎？`,
      `${food}啊……${best}最對味，就是${dish}。要試嗎？`, `${food}我推${best}，${dish}，簡單又好吃。來一份？`]),
    advisePlain: (food: string) => pick([`${food}原味最好吃，什麼都別加。要我烤一份嗎？`, `${food}吃的是原味，加東西反而可惜。烤一份？`]),
    adviseAny: (dish: string) => pick([`我覺得可以試試${dish}，客人應該會喜歡。要做嗎？`, `還沒試過${dish}吧？我來做一份？`, `今天的料不錯，${dish}怎麼樣？`]),
    adviseNone: () => '該試的都試過了，老闆可以組些套餐。',
    // (item 2028: the menu's changes at a word: ui/panels/ChefCard has them to press as well)
    put: (dish: string, price: string) => pick([`好，${dish}上架了，${price}。`, `${dish}掛上去了，賣 ${price}。`]),
    already: (dish: string, price: string) => `${dish}已經在菜單上了，賣 ${price}。`,
    full: (max: number, out: string, n: number) => `菜單滿 ${max} 道了。${n > 0 ? `賣最差的是${out}，最近才 ${n} 份` : `最沒人點的是${out}`}，換掉它好嗎？`,
    swapped: (dish: string, out: string, price: string) => `換好了：${out}下架，${dish}上架，${price}。`,
    tookOff: (dish: string) => pick([`好，${dish}下架了。`, `${dish}拿下來了。`]),
    notOn: (dish: string) => `菜單上沒有${dish}。`,
    repriced: (dish: string, from: string, to: string) => `${dish}從 ${from} 改成 ${to} 了。`,
    samePrice: (dish: string, price: string) => `${dish}本來就賣 ${price}。`,
    /** what a price does besides: a small plate held at the cheapest main, small plates brought down with a main, under what it costs */
    priceNote: { cap: (to: string) => `小菜不能比主菜貴，最多 ${to}。`, sides: (n: number) => `${n} 樣小菜也跟著降。`, loss: (cost: string) => `低於成本 ${cost}，賣一份虧一份。` },
    askPrice: (dish: string, price: string) => `好，${dish}就定 ${price}。要上架嗎？`,
    costs: (dish: string, price: string) => `${dish}現在賣 ${price}。`,
    wouldCost: (dish: string, price: string) => `${dish}還沒上架，我會定 ${price}。`,
    which: { putOn: '要上架哪一道？說菜名就好。', takeOff: '要下架哪一道？說菜名就好。', price: '要改哪一道的價錢？說菜名就好。', howMuch: '哪一道？說菜名就好。', dish: '要調哪一道？先說菜名。' },
    best: (dish: string, n: number) => `最近賣最好的是${dish}，${n} 份。`,
    worst: (dish: string, n: number) => (n > 0 ? `最近賣最差的是${dish}，才 ${n} 份。要換掉嗎？` : `${dish}最近都沒人點。要換掉嗎？`),
    noSales: '還沒開始賣，看不出來。開店一晚就知道了。',
    undone: (dish: string) => `好，${dish}照原來的。`, noUndo: '菜單沒有剛改過的地方。',
    /** every way there is of a food tried */
    noWay: (dish: string) => pick([`${dish}能配的我都試過了，就這個味道最好。`, `${dish}沒有別的配法了，換一道試試？`]),
    /** with customers in: kept till the shop's shut */
    laterMenu: (dish: string) => `營業中菜單先不動，${dish}收店後我再提醒你。`,
    /** (item 2028) asked for again while he's at it; tasted, told on the screen too (the talk may be put away) */
    trialOn: (dish: string) => `${dish}已經在做了，好了端給你嚐。`,
    triedNote: (dish: string, taste: number) => `${dish}試做好了，${taste} 分`,
    laterCook: (dish: string | null) => `現在客人多，走不開。收店後我就${dish ? `做${dish}` : '去試'}。`,
    menuBusy: '營業中菜單先不動，收店後再改。',
    /** and brought out again */
    remind: { putOn: (dish: string) => `收店了。剛剛說要上架的${dish}，現在可以上了。`, takeOff: (dish: string) => `收店了。剛剛說要下架的${dish}，現在可以拿掉了。`, price: (dish: string) => `收店了。剛剛說要改價的${dish}，現在可以改了。` },
    remindNote: (dish: string) => `二廚在等你決定${dish}：經營 → 廚房 → 料理研製`,
    /** not followed at all: what he does, and three things to press (madeOf: from what there is) */
    can: () => pick(['這句我沒聽懂。試做、上架、下架、改價我都行，像這樣說：', '嗯？我會試做新菜，也能幫你上架、改價。像這樣說：']),
    chipMake: (dish: string) => `做${dish}`,
    /** the card's two other buttons, as they're said */
    sayRetune: '再調一下', sayAnother: '換一道',
    /** asked for a kind of food (魚, 肉, 蔬菜…): what he'd make of it */
    byKind: (kind: string, dish: string) => pick([`想吃${kind}啊，那我推${dish}。要做嗎？`, `${kind}的話……今天做${dish}最好，來一份？`, `${kind}喔？${dish}怎麼樣？`]),
    byKindNone: (kind: string) => pick([`${kind}的料現在沒有耶，先進點貨吧。`, `我們這沒有${kind}可以做，換一樣？`]),
    stock: (low: string[]) => (low.length ? pick([`${low.join('、')}快沒了，其他還夠。`, `我看一下……${low.join('、')}剩不多，要補一下。`]) : pick(['材料都還夠，放心。', '冰箱滿滿的，安心啦。'])),
    stockEmpty: () => pick(['冰箱是空的，什麼都沒有，要先進貨。', '老闆，冰箱空空的，連根蔥都沒有。']),
    /** small talk */
    chat: {
      weather: () => pick(['這種天氣最適合來點熱的。', '外面再怎麼樣，爐子前面永遠是夏天，哈。', '天氣好客人就多，我得多備點料。']),
      tired: (fatigue: number) => fatigue > 60 ? pick(['老實說有點累了……不過撐得住。', '腰有點痠，等等收店我要好好躺一下。'])
        : pick(['不累不累，精神好得很！', '還行，炭火前面待習慣了。', '才剛開始呢，放心交給我。']),
      praise: () => pick(['嘿嘿，被老闆誇獎，今天幹勁滿滿。', '別誇了，我會驕傲的。', '（不好意思地抓抓頭）謝謝老闆。']),
      complain: () => pick(['真的嗎？那我再調整一下火候。', '抱歉……下一份我特別注意。', '哪裡不對你跟我說，鹹了還是焦了？']),
      who: (name: string, about: string) => pick([`我是${name}啊，老闆你忘了？${about}`, `${name}，你的二廚。${about}`, `叫我${name}就好。${about}`]),
      joke: () => pick(['為什麼秋刀魚考試都考很好？因為牠很「秋」……好啦，我烤魚比較在行。', '我跟炭火最熟了，它每天都對我很「熱情」。', '客人說我烤的魚有靈魂，我說那是鹽。']),
      business: (open: boolean, guests: number) => open ? (guests ? pick([`現在有 ${guests} 位客人，手腳要快了。`, '生意不錯喔，老闆笑一個。']) : pick(['還沒什麼客人，正好先備料。', '慢慢來，客人會來的。']))
        : pick(['還沒開店呢，先把菜色定好吧。', '先試幾道拿手的，開店時就不怕了。']),
      bye: () => pick(['好，有事再叫我。', '我把爐子顧好，你去忙。', '慢走，我在這。']),
    },
    placeholder: '跟二廚說…（例：幫我做鹽烤玉米、想吃魚、你決定）',
    send: '說',
    chips: ['一鍵生成菜單 40 道', '有什麼推薦？', '隨便試 3 道', '庫存還夠嗎？'],
    /** a whole menu worked out and put up (by the second chef, and the third if there is one) */
    menuMade: (dishes: string[], who: string) => pick([`${who}一口氣排了 ${dishes.length} 道：${dishes.join('、')}。都上架了，價錢你再看看。`,
      `好，菜單弄好了！${who}做了${dishes.join('、')}，共 ${dishes.length} 道，已經上架。`]),
    menuNone: () => pick(['沒得排了：要嘛都上架了，要嘛材料不夠，先補貨吧。', '材料不夠排菜單，先叫點貨。']),
    /** (item 1999) the food for it ordered and not in yet: due `when`; its time come and nothing of it down yet; put down by the front door, to be carried in */
    menuWaits: (at: { when: string } | 'asked' | 'soon' | 'door') => (at === 'asked' ? '食材正在叫，送到搬進倉庫我就排菜單。' : at === 'door' ? '貨送到門口了，等搬進倉庫我就排菜單。' : at === 'soon' ? '食材就快到了，搬進倉庫我就排菜單。'
      : pick([`手上的材料排不出來。貨訂了，${at.when} 會到，搬進來我就排。`, `食材還在路上，${at.when} 到，到了我馬上排菜單。`])),
    menuShut: () => pick(['現在營業中，菜單先不動，打烊後我再排。', '客人還在點菜，現在換菜單會亂掉。打烊後跟我說一聲。']),
    menuFull: (max: number) => pick([`菜單已經滿 ${max} 道了，要換新的就先下架幾道。`, `滿了滿了，${max} 道都排上了。想換菜的話，先拿掉幾道吧。`]),
    together: (a: string, b: string) => `${a}跟${b}`,
  },
  ja: {
    hello: () => pick(['お疲れさまです。何を作りましょう？', 'はい、何でしょう？', '炭は見てますよ。何にします？']),
    thanks: () => pick(['いえいえ。', 'また呼んでください。', '仕事ですから。']),
    unknown: (suggest: string) => pick([`……すみません、よく分かりません。${suggest}でも焼きましょうか？`, '魚、肉、野菜、どれがいいです？おまかせでもいいですよ。']),
    confused: () => pick(['どうしました？ゆっくりでいいですよ。', '何か食べたいけど名前が出てこない、って顔ですね。']),
    makeWhat: () => pick(['何を作りましょう？食材と味付けを教えてください。', '魚、肉、野菜、なんでもどうぞ。']),
    no: () => pick(['分かりました。', 'じゃあ仕込みに戻ります。']),
    noStock: (dish: string) => `${dish}の材料が切れています。仕入れをお願いします。`,
    unknownFood: () => 'それはうちにはないですね。',
    made: (dish: string, taste: number, chose: boolean, on = false) => `${aside('ja', 0.2)}${chose ? `私のやり方で${dish}にしました。` : `${dish}、できました。`}${verdict.ja(taste)}${on ? 'これはもうメニューに載っています。' : taste < POOR ? '味を変えてみますか？' : 'メニューに載せますか？'}`,
    warn: (dish: string) => `${dish}ですか……ちょっと冒険ですね。`,
    batchNone: () => '試せるものはもうないか、材料が足りません。',
    newChip: '新しい料理を試作',
    newNeeds: (goods: string[]) => `${goods.join('、')}は、先に在庫で仕入れてください。`,
    newOnes: (names: string[]) => (names.length > 1 ? `新しい料理は${names.join('、')}です。まず${names[0]}を作りましょうか？` : `新しい料理は${names[0]}です。作りましょうか？`),
    advise: (food: string, best: string, dish: string) => `${food}なら${best}で、${dish}がいいですね。作りましょうか？`,
    advisePlain: (food: string) => `${food}は何もつけずに焼くのが一番。焼きましょうか？`,
    adviseAny: (dish: string) => `${dish}を試してみませんか？作りましょうか？`,
    adviseNone: () => 'もう全部試しました。セットを組んでみては。',
    put: (dish: string, price: string) => `${dish}、${price}で載せました。`,
    already: (dish: string, price: string) => `${dish}はもうメニューに載っています（${price}）。`,
    full: (max: number, out: string, n: number) => `メニューは ${max} 品でいっぱいです。${n > 0 ? `一番出ていないのは${out}（${n} 食）` : `一番出ていないのは${out}`}。入れ替えますか？`,
    swapped: (dish: string, out: string, price: string) => `${out}を外して、${dish}を${price}で載せました。`,
    tookOff: (dish: string) => `${dish}をメニューから外しました。`,
    notOn: (dish: string) => `${dish}はメニューにありません。`,
    repriced: (dish: string, from: string, to: string) => `${dish}を${from}から${to}にしました。`,
    samePrice: (dish: string, price: string) => `${dish}はもともと${price}です。`,
    priceNote: { cap: (to: string) => `小鉢は主菜より高くできないので、${to}までです。`, sides: (n: number) => `小鉢 ${n} 品も一緒に下がりました。`, loss: (cost: string) => `原価 ${cost} を下回っています。` },
    askPrice: (dish: string, price: string) => `では${dish}は${price}で。メニューに載せますか？`,
    costs: (dish: string, price: string) => `${dish}は今${price}です。`,
    wouldCost: (dish: string, price: string) => `${dish}はまだ載せていません。${price}がいいと思います。`,
    which: { putOn: 'どれを載せますか？料理名でどうぞ。', takeOff: 'どれを外しますか？料理名でどうぞ。', price: 'どれの値段ですか？料理名でどうぞ。', howMuch: 'どれですか？料理名でどうぞ。', dish: 'どれの味を変えますか？料理名でどうぞ。' },
    best: (dish: string, n: number) => `一番出ているのは${dish}、${n} 食です。`,
    worst: (dish: string, n: number) => (n > 0 ? `一番出ていないのは${dish}、${n} 食です。入れ替えますか？` : `${dish}は最近出ていません。入れ替えますか？`),
    noSales: 'まだ売り始めていないので分かりません。一晩やれば見えてきます。',
    undone: (dish: string) => `${dish}を元に戻しました。`, noUndo: '元に戻すものはありません。',
    noWay: (dish: string) => `${dish}は合う味付けを全部試しました。別の料理にしますか？`,
    laterMenu: (dish: string) => `営業中はメニューを変えられません。${dish}は閉店後に声をかけますね。`,
    trialOn: (dish: string) => `${dish}はもう作っています。できたらお持ちします。`,
    triedNote: (dish: string, taste: number) => `${dish}の試作ができました：${taste}点`,
    laterCook: (dish: string | null) => `今は手が離せません。閉店後に${dish ? `${dish}を` : ''}作りますね。`,
    menuBusy: '営業中はメニューを変えられません。閉店後にしましょう。',
    remind: { putOn: (dish: string) => `閉店しました。さっきの${dish}、もう載せられますよ。`, takeOff: (dish: string) => `閉店しました。さっきの${dish}、もう外せますよ。`, price: (dish: string) => `閉店しました。さっきの${dish}の値段、もう変えられますよ。` },
    remindNote: (dish: string) => `二番手が${dish}の返事を待っています：経営 → 厨房 → 料理研究`,
    can: () => 'すみません、よく分かりません。試作、メニューの入れ替え、値段の変更ができます。例えば：',
    chipMake: (dish: string) => `${dish}を作って`,
    sayRetune: '味を変えて', sayAnother: '別の料理にして',
    byKind: (kind: string, dish: string) => `${kind}なら${dish}がおすすめです。作りましょうか？`,
    byKindNone: (kind: string) => `${kind}は今切らしてます。`,
    stock: (low: string[]) => (low.length ? `${low.join('、')}が残り少ないです。` : '材料は足りています。'),
    stockEmpty: () => '冷蔵庫は空です。仕入れが先ですね。',
    chat: {
      weather: () => pick(['こういう日は温かいものに限りますね。', '炉の前はいつでも夏ですよ。']),
      tired: (fatigue: number) => (fatigue > 60 ? '正直ちょっと疲れました……でも大丈夫です。' : 'まだまだ元気ですよ。'),
      praise: () => pick(['照れますね。', 'ありがとうございます、励みになります。']),
      complain: () => pick(['すみません、火加減を見直します。', 'どこがダメでした？しょっぱい？焦げ？']),
      who: (name: string, about: string) => `${name}です。${about}`,
      joke: () => '炭とは毎日熱い関係でして……すみません、焼くほうが得意です。',
      business: (open: boolean, guests: number) => (open ? (guests ? `今お客さんが${guests}人です。` : 'まだ静かですね。') : 'まだ開店前です。'),
      bye: () => 'はい、また呼んでください。',
    },
    placeholder: '二番手に話しかける…（例：塩焼きとうもろこしを作って、魚が食べたい、おまかせ）',
    send: '送る',
    chips: ['メニュー40品おまかせ', 'おすすめは？', '3品おまかせ', '在庫は？'],
    menuMade: (dishes: string[], who: string) => `${who}で${dishes.length}品作って、メニューに載せました：${dishes.join('、')}`,
    menuNone: () => 'もう載せられるものがないか、材料が足りません。',
    menuWaits: (at: { when: string } | 'asked' | 'soon' | 'door') => (at === 'asked' ? 'いま食材を注文しています。届いて倉庫に入れたら、すぐ組みますね。' : at === 'door' ? '食材は店先に届いています。倉庫に入れたら、すぐ組みますね。' : at === 'soon' ? 'まもなく食材が届きます。倉庫に入れたら、すぐ組みますね。'
      : `今ある材料では組めません。注文した食材は${at.when}に届くので、運び込んだら組みますね。`),
    menuShut: () => '営業中はお品書きを変えられません。閉店後に組みましょう。',
    menuFull: (max: number) => `お品書きはもう ${max} 品でいっぱいです。入れ替えるなら、先にいくつか下げてください。`,
    together: (a: string, b: string) => `${a}と${b}`,
  },
  en: {
    hello: () => pick(['Boss! What shall we try today?', 'Here. Tell me what to make.', 'What can I do for you?', 'Coming! What do you fancy today?']),
    thanks: () => pick(['My pleasure.', 'Any time, just call.', 'That’s the job, boss.', 'Hearing that is enough.']) + aside('en'),
    unknown: (suggest: string) => pick([
      `Sorry boss, I didn’t catch that... shall I grill some ${suggest}?`,
      'Hm? You mean...? Tell me fish, meat or veg and I’ll put something together.',
      `Lost me there, ha. Name an ingredient, like "${suggest}", or say "you choose".`,
    ]),
    confused: () => pick(['(looks at you) What is it? Say whatever comes to mind.', 'No rush. Fish, meat, or shall I decide?']),
    makeWhat: () => pick(['Which one? Tell me the ingredient, and any seasoning.', 'Sure, what shall I make?', 'You say, I grill. Fish, meat, veg, we’ve got it.']),
    no: () => pick(['Right, that’s it for now.', 'No problem, call me if you need.', 'Got it, I’ll mind the fire.']),
    noStock: (dish: string) => pick([`We’re out of what ${dish} needs, stock up first.`, `Nothing in the fridge for ${dish}, order some in.`]),
    unknownFood: () => pick(['We don’t have that here, try something else.', 'Not in stock, how about something else?']),
    made: (dish: string, taste: number, chose: boolean, on = false) =>
      `${aside('en', 0.25)}${chose ? pick([`I made it my way: ${dish}. `, `${dish} it is. `]) : pick([`${dish}, done. `, `Here, ${dish}. `, `${dish}, careful, it’s hot. `])}${verdict.en(taste)} ${on ? 'It’s on the menu already.' : taste < POOR ? 'Shall I season it another way?' : 'Put it on the menu?'}`,
    warn: (dish: string) => pick([`${dish}? ...that’s a bit of a gamble, `, `Sure, boss? I’ve never made ${dish}, `]),
    batchNone: () => pick(['Everything’s been tried, or we’re short of ingredients.']),
    newChip: 'Try the new dishes',
    newNeeds: (goods: string[]) => `Order these in from the stock first: ${goods.join(', ')}.`,
    newOnes: (names: string[]) => (names.length > 1 ? `New ones: ${names.join(', ')}. ${names[0]} first?` : `There’s a new one, ${names[0]}. Make it?`),
    advise: (food: string, best: string, dish: string) => pick([`With ${food} I’d ${best}: ${dish}. Shall I make one?`, `${food}... ${best} suits it best: ${dish}. Try it?`]),
    advisePlain: (food: string) => pick([`${food} is best plain, nothing on it. Shall I grill one?`]),
    adviseAny: (dish: string) => pick([`How about ${dish}? Customers would like it. Make one?`, `Haven’t tried ${dish} yet, have we? I’ll make one?`]),
    adviseNone: () => 'We’ve tried all there is; put some sets together, boss.',
    put: (dish: string, price: string) => `${dish} is on the menu, at ${price}.`,
    already: (dish: string, price: string) => `${dish} is on the menu already, at ${price}.`,
    full: (max: number, out: string, n: number) => `The menu’s full, all ${max}. ${n > 0 ? `${out} sells worst, only ${n} lately` : `Nobody’s ordering ${out}`}. Swap it out?`,
    swapped: (dish: string, out: string, price: string) => `Done: ${out} is off, ${dish} is on at ${price}.`,
    tookOff: (dish: string) => `${dish} is off the menu.`,
    notOn: (dish: string) => `${dish} isn’t on the menu.`,
    repriced: (dish: string, from: string, to: string) => `${dish}: from ${from} to ${to}.`,
    samePrice: (dish: string, price: string) => `${dish} is ${price} already.`,
    priceNote: { cap: (to: string) => ` A small plate can’t cost more than a main: ${to} at most.`, sides: (n: number) => ` ${n} small plates came down with it.`, loss: (cost: string) => ` That’s under its cost, ${cost}.` },
    askPrice: (dish: string, price: string) => `Right, ${price} for ${dish}. Put it on the menu?`,
    costs: (dish: string, price: string) => `${dish} is ${price} now.`,
    wouldCost: (dish: string, price: string) => `${dish} isn’t on the menu yet. I’d ask ${price}.`,
    which: { putOn: 'Which dish goes on? Just say its name.', takeOff: 'Which dish comes off? Just say its name.', price: 'Whose price? Just say the dish.', howMuch: 'Which one? Just say the dish.', dish: 'Which dish shall I change? Just say its name.' },
    best: (dish: string, n: number) => `${dish} sells best lately: ${n}.`,
    worst: (dish: string, n: number) => (n > 0 ? `${dish} sells worst lately: only ${n}. Swap it out?` : `Nobody’s ordered ${dish} lately. Swap it out?`),
    noSales: 'We haven’t sold anything yet. One evening open and we’ll know.',
    undone: (dish: string) => `${dish} is back as it was.`, noUndo: 'Nothing on the menu to take back.',
    noWay: (dish: string) => `I’ve tried everything that goes with ${dish}. Another dish?`,
    laterMenu: (dish: string) => `Not while we’re open. I’ll remind you about ${dish} once we’ve shut.`,
    trialOn: (dish: string) => `${dish} is on its way already. I’ll bring it to you.`,
    triedNote: (dish: string, taste: number) => `${dish} tried out: ${taste} points`,
    laterCook: (dish: string | null) => `Too busy with customers now. I’ll make ${dish ?? 'it'} once we’ve shut.`,
    menuBusy: 'Not while we’re open: once we’ve shut.',
    remind: { putOn: (dish: string) => `We’ve shut. ${dish} can go on the menu now.`, takeOff: (dish: string) => `We’ve shut. ${dish} can come off now.`, price: (dish: string) => `We’ve shut. The price of ${dish} can be changed now.` },
    remindNote: (dish: string) => `The sous chef’s waiting on ${dish}: Office, Kitchen, Test kitchen`,
    can: () => 'Sorry, I didn’t catch that. I can try dishes out, put them on or off the menu and change prices. For example:',
    chipMake: (dish: string) => `Make ${dish.charAt(0).toLowerCase()}${dish.slice(1)}`,
    sayRetune: 'Season it another way', sayAnother: 'Another dish',
    byKind: (kind: string, dish: string) => pick([`Fancy ${kind}? Then ${dish}. Make one?`, `${kind}... ${dish} is best today, one?`]),
    byKindNone: (kind: string) => pick([`No ${kind} in right now, stock up first.`, `We have no ${kind} to cook, something else?`]),
    stock: (low: string[]) => (low.length ? pick([`${low.join(', ')} running low, the rest is fine.`]) : pick(['Plenty of everything, don’t worry.', 'Fridge is full, relax.'])),
    stockEmpty: () => pick(['The fridge is empty, nothing at all. Stock up first.']),
    chat: {
      weather: () => pick(['Weather like this calls for something hot.', 'Whatever it’s like out there, it’s always summer at the grill.']),
      tired: (fatigue: number) => fatigue > 60 ? pick(['Honestly, a bit tired... but I’ll manage.', 'Back’s aching, I’ll lie down after closing.'])
        : pick(['Not tired at all, full of beans!', 'Fine, I’m used to the charcoal.']),
      praise: () => pick(['Hehe, praise from the boss, I’m fired up today.', 'Stop, I’ll get a big head.']),
      complain: () => pick(['Really? I’ll adjust the heat.', 'Sorry... I’ll watch the next one.', 'What was wrong, too salty or burnt?']),
      who: (name: string, about: string) => pick([`I’m ${name}, boss, did you forget? ${about}`, `${name}, your sous chef. ${about}`]),
      joke: () => pick(['Charcoal and I are close: it’s always warm with me.', 'A customer said my fish has soul. I said that’s the salt.']),
      business: (open: boolean, guests: number) => open ? (guests ? pick([`${guests} customers in, gotta be quick.`, 'Business is good, smile, boss.']) : pick(['Quiet so far, good time to prep.']))
        : pick(['Not open yet, let’s settle the menu first.']),
      bye: () => pick(['Right, call me any time.', 'I’ll mind the grill, you go on.']),
    },
    placeholder: 'Talk to the sous chef… (e.g. make salt-grilled corn, I want fish, you choose)',
    send: 'Say',
    chips: ['Make a 40-dish menu', 'Any recommendations?', 'Try 3 at random', 'Enough stock?'],
    menuMade: (dishes: string[], who: string) => `${who} put together ${dishes.length} dishes: ${dishes.join(', ')}. All on the menu; check the prices.`,
    menuNone: () => pick(['Nothing more to add: all on already, or not enough ingredients. Stock up first.']),
    menuWaits: (at: { when: string } | 'asked' | 'soon' | 'door') => (at === 'asked' ? "The food's being ordered. I'll do the menu as soon as it's in the stock room."
      : at === 'door' ? "The food's at the front door. I'll do the menu as soon as it's in the stock room."
      : at === 'soon' ? "The food's nearly here. I'll do the menu as soon as it's in the stock room." : `Not enough in for a menu yet. The food's ordered and due ${at.when}: I'll do it once it's in.`),
    menuShut: () => 'Not while we’re open: I’ll put the menu together once we’ve shut.',
    menuFull: (max: number) => `The menu’s full already, all ${max}. Take a few off first if you want new ones on.`,
    together: (a: string, b: string) => `${a} and ${b}`,
  },
} satisfies Record<Lang, unknown>

/** the things often said to him, a press away: a menu made up always first, what the first day's guide points at (ui/screens/FirstDayGuide); `fresh`, any of the house's new dishes (item
 * 2024) not tried yet, those next. (They stood first: the guide lit them for the menu, a new shop's never made and never opened) */
export const chefChips = (T: { chips: readonly string[]; newChip: string }, fresh: boolean): readonly string[] => (fresh ? [T.chips[0], T.newChip, ...T.chips.slice(1)] : T.chips)
