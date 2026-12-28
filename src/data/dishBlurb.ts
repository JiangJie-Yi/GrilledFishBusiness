import type { Lang } from '@/data/i18n'
import { besidesWay, type Seasoning } from '@/data/recipes'

/**
 * A line on each dish, by its name on the kitchen's menu (item 1900, the owner's 「食物旁可以有些說明，我有附上台式真實菜單給你作參考，字數不用太多，清晰即可」): what it's like to eat, as a
 * delivery menu's small print tells it, then what's put on it. The food's first, in Chinese, Japanese and English; the seasonings' after it: one, how it goes on;
 * more, a word for each.
 */
type Three = readonly [zh: string, ja: string, en: string]

export const FOOD_BLURB: Readonly<Record<string, Three>> = {
  ExtraFish: ['整尾香魚慢烤，皮香肉細', '鮎を一尾じっくり、皮は香ばしく身はふっくら', 'A whole ayu, slow-grilled, crisp and sweet'],
  Saury: ['整尾炭烤，油脂豐厚、皮酥肉香', '一尾まるごと炭火で、脂がのって皮はぱりっと', 'Whole saury over charcoal, rich and crisp-skinned'],
  Mackerel: ['帶皮炭烤，油香濃、外皮酥', '皮目をぱりっと焼いた、脂の濃い鯖', 'Skin-on mackerel, rich and crackling'],
  Aji: ['肉質細緻清甜，外酥內嫩', '身は上品な甘み、外はかりっと中はふっくら', 'Delicate and sweet, crisp outside'],
  Iwashi: ['整尾直火烤，魚香濃厚，下酒剛好', '丸ごと直火で、濃い旨みは酒のあてに', 'Whole sardines off the flame, made for a drink'],
  Shishamo: ['滿滿魚卵，從頭到尾都能吃', '卵たっぷり、頭から尾まで食べられる', 'Full of roe, eaten head to tail'],
  Salmon: ['厚切鮭魚烤出焦邊，肉嫩多汁', '厚切りの鮭、縁は香ばしく身はしっとり', 'Thick salmon, charred edges, juicy inside'],
  Hokke: ['肉厚多汁，配飯下酒都好', '肉厚でふっくら、ご飯にも酒にも', 'Thick and juicy, good with rice or a drink'],
  Buri: ['油脂飽滿的厚切鰤魚，表面炙出焦香', '脂ののった厚切りの鰤、表面は香ばしく', 'Thick, buttery yellowtail with a seared face'],
  Gindara: ['入口即化的銀鱈，外層微焦、油潤細嫩', 'とろける銀鱈、外は軽く焦がして', 'Melting black cod, lightly charred outside'],
  Nodoguro: ['白肉魚中的極品，油脂甘甜、皮香酥', '白身のトロ、甘い脂と香ばしい皮', 'The richest of white fish, sweet fat, crisp skin'],
  // (item 2024: these five go by how they're made, the salt in it (data/recipes' HOUSE_WAY))
  IseEbi: ['活龍蝦剖半，撒鹽直火烤，肉彈又甜', '活けの伊勢海老を半割り、塩を振って炭火で', 'Live lobster, split, salted and grilled over charcoal'],
  Kinki: ['深海魚整尾鹽烤，油潤甘甜、入口就化', '深海のきんきを一尾、塩だけでとろける脂', 'Deep-sea rockfish, whole, salt-grilled, meltingly rich'],
  OdoriAyu: ['兩尾香魚串成游水的樣子，鰭抹化粧鹽', '二尾を泳ぐ姿に串打ち、ひれに化粧塩', 'Two ayu skewered as if swimming, fins crusted in salt'],
  ToroIwashi: ['兩尾攤開去骨，皮面大火快烤，肉還軟嫩', '二尾を開いて骨を抜き、皮目を強火でさっと', 'Two sardines opened flat, skin seared hard, still soft inside'],
  EbiMaki: ['鮮蝦包紫蘇，捲上五花肉，外酥內彈', '海老を大葉と豚バラで巻いて、外はかりっと', 'Prawn in shiso and pork belly, crisp out, springy in'],
  GrilledCorn: ['整根炭烤，粒粒飽滿香甜', '一本まるごと炭火で、粒が甘くはじける', 'A whole cob over charcoal, sweet and popping'],
  GrilledShiitake: ['厚實香菇烤到冒汁，香氣十足', '肉厚の椎茸を、つゆがにじむまで', 'Thick shiitake grilled till the juice beads'],
  Onigiri: ['外層烤成鍋巴，裡面鬆軟', '外はおこげ、中はふんわり', 'A crisp rice crust, soft inside'],
  ShrimpSkewer: ['鮮蝦直火烤，肉質彈牙', '海老を直火で、ぷりっと甘い', 'Prawns off the flame, springy and sweet'],
  Sausage: ['烤到外皮爆開，一咬噴汁', '皮がはじけるまで焼いて、肉汁たっぷり', 'Grilled till the skin snaps, full of juice'],
  Potato: ['帶皮烤到鬆軟，外皮焦香', '皮つきでほくほく、皮は香ばしく', 'Baked in its skin, fluffy within'],
  SweetPotato: ['慢火烤到流蜜，口感綿密', 'じっくり焼いて蜜がにじむ、ねっとり甘い', 'Slow-roasted till the syrup runs'],
  Yakitori: ['雞腿肉夾大蔥，肉汁配蔥甜', '鶏ももとねぎを交互に、肉汁とねぎの甘み', 'Chicken and leek by turns, juicy and sweet'],
  PorkBelly: ['肥瘦相間，烤到邊緣微酥', '脂と赤身がほどよく、縁はかりっと', 'Streaky pork, crisp at the edges'],
  Squid: ['大火快烤，彈牙又鮮甜', '強火でさっと、ぷりぷりで甘い', 'Quick over a high flame, springy and sweet'],
  Shishito: ['烤到微皺，清香微甜，偶爾一根會辣', '軽くしわが寄るまで、たまに辛いのが当たる', 'Blistered and mild; now and then one’s hot'],
  KingOyster: ['厚切菇肉，口感像干貝', '厚切りで、ほたてのような歯ごたえ', 'Thick-cut, with a bite like scallop'],
  Asparagus: ['清脆多汁，帶一點炭香', 'しゃきっとみずみずしく、炭の香り', 'Crisp and juicy with a touch of smoke'],
  Okra: ['整根直烤，外脆內滑', 'まるごと焼いて、外はしゃきっと中はとろり', 'Grilled whole, crisp out, silky in'],
  Onion: ['厚切烤到透亮，甜味全出來', '厚切りを透き通るまで、甘みたっぷり', 'Thick-cut, grilled clear and sweet'],
  Negi: ['外層烤焦、裡面軟甜', '外は焦がして、中はとろりと甘い', 'Charred outside, soft and sweet within'],
  Carrot: ['慢火烤熟，甜味濃縮', 'じっくり焼いて、甘みが凝縮', 'Slow-grilled, its sweetness deepened'],
  Gobo: ['帶土香的牛蒡，越嚼越香', '土の香り、噛むほど旨い', 'Earthy burdock, better the more you chew'],
  Daikon: ['厚切烤出焦邊，軟嫩多汁', '厚切りを香ばしく、中はじゅわっと', 'Thick daikon, browned edges, juicy'],
  Tomato: ['烤到皮裂，酸甜爆汁', '皮がはじけて、甘酸っぱい果汁', 'Grilled till they split, sweet and sharp'],
  Cucumber: ['大火炙香，爽脆解膩', 'さっと炙って、さっぱりと', 'Seared quick, cool and crunchy'],
  Eggplant: ['皮焦肉軟，入口滑嫩', '皮を焦がして、身はとろとろ', 'Charred skin, meltingly soft'],
  Piman: ['微焦帶甜，清爽解膩', '軽く焦がして、ほろ苦く甘い', 'Lightly charred, bittersweet'],
  Paprika: ['厚肉多汁，甜味明顯', '肉厚でジューシー、甘みしっかり', 'Thick, juicy and sweet'],
  Scallop: ['大顆干貝炙燒，外焦內嫩', '大粒のほたてを炙って、中はしっとり', 'Big scallops seared, tender inside'],
  BloodCake: ['台式米血，外皮微脆、裡面軟Q', '台湾の米血糕、外はかりっと中はもちもち', 'Taiwanese rice cake, crisp out, chewy in'],
  NetMochi: ['烤到鼓起，外脆內軟會牽絲', 'ぷくっとふくらんで、外はかりっと中はのびる', 'Grilled till it puffs, crisp then stretchy'],
  MisoSoup: ['柴魚高湯打底，熱熱一碗暖胃', 'かつおだしの、ほっとする一杯', 'A warming bowl on bonito stock'],
  Sake: ['冷熱都順口，配烤物剛好', '冷やでも燗でも、焼き物によく合う', 'Cold or warm, good with anything grilled'],
  Tamagoyaki: ['一層一層捲起，鬆軟帶高湯甜味', '一枚ずつ巻いて、だしの甘みがふんわり', 'Rolled layer by layer, soft and savoury'],
  Omurice: ['滑嫩蛋皮包炒飯，淋上番茄醬', 'とろとろ卵で包んだご飯に、ケチャップ', 'Soft omelette over fried rice, with ketchup'],
  HandRoll: ['海苔現包，趁脆吃最香', '海苔は巻きたて、ぱりぱりのうちに', 'Rolled to order, best while the nori’s crisp'],
  EggDropSoup: ['蛋花細滑，清爽暖胃', 'ふわふわの卵、やさしい味', 'Silky egg ribbons, light and warming'],
  Fries: ['現切現炸，外酥內鬆', '切りたて揚げたて、外はかりっと中はほくほく', 'Cut and fried to order, crisp and fluffy'],
  Tempura: ['薄衣現炸，鮮蝦配地瓜，趁熱吃', '薄衣で揚げたて、海老とさつまいも', 'Prawn and sweet potato in thin, crisp batter'],
  Edamame: ['鹽水煮毛豆，先來一盤下酒', '塩ゆでの枝豆、まずはこの一皿', 'Salted green soybeans, the first thing to order'],
  Hiyayakko: ['冰涼嫩豆腐，清爽開胃', 'よく冷えた豆腐、さっぱりと', 'Chilled silken tofu, light and cool'],
  Tsukemono: ['自家淺漬，爽脆解膩', '自家製の浅漬け、ぽりぽりと', 'House pickles, crisp and light'],
}
/** what's put on it: on its own (after the food's line), and in a word with others */
export const SEASON_BLURB: Readonly<Record<Seasoning, { alone: Three; word: Three }>> = {
  salt: { alone: ['只撒海鹽，吃原味', '塩だけで、素材の味を', 'with just sea salt'], word: ['撒海鹽', '塩', 'sea salt'] },
  soy: { alone: ['刷上醬油，焦香撲鼻', '醤油を塗って香ばしく', 'brushed with soy'], word: ['刷醬油', '醤油', 'soy'] },
  milk: { alone: ['淋上煉乳，香甜收尾', '練乳をかけて甘く', 'with condensed milk'], word: ['淋煉乳', '練乳', 'condensed milk'] },
  peanut: { alone: ['撒滿花生粉', 'きな粉をたっぷり', 'dusted with peanut powder'], word: ['撒花生粉', 'きな粉', 'peanut powder'] },
  miso: { alone: ['抹上味噌，烤得焦甜', '味噌を塗って、焦げ目も甘く', 'glazed with miso'], word: ['抹味噌', '味噌', 'miso'] },
  wasabi: { alone: ['點一點山葵，嗆香提味', 'わさびをひとつまみ', 'with a dab of wasabi'], word: ['點山葵', 'わさび', 'wasabi'] },
  shichimi: { alone: ['撒上七味粉，微微的辣', '七味をひと振り', 'with a shake of shichimi'], word: ['撒七味粉', '七味', 'shichimi'] },
  yuzu: { alone: ['配柚子胡椒，清香帶辣', '柚子胡椒でぴりっと', 'with yuzu kosho'], word: ['配柚子胡椒', '柚子胡椒', 'yuzu kosho'] },
  lemon: { alone: ['擠點檸檬，清爽解膩', 'レモンをきゅっと', 'with a squeeze of lemon'], word: ['擠檸檬', 'レモン', 'lemon'] },
}

/** the line by a dish: the food, and what's on it; none for a food without one (a set's its foods' names) */
export function dishBlurb(p: { id: string; dabs: readonly Seasoning[] }, lang: Lang): string {
  const k = lang === 'ja' ? 1 : lang === 'en' ? 2 : 0, food = FOOD_BLURB[p.id]?.[k]
  if (!food) return ''
  // (item 2024: one named for how it's made has its salt told in its own line)
  const on = [...new Set(besidesWay(p.id, p.dabs) ?? p.dabs)]
  if (lang === 'en') return `${food}${on.length === 1 ? `, ${SEASON_BLURB[on[0]].alone[2]}` : on.length ? `, with ${on.slice(0, -1).map((s) => SEASON_BLURB[s].word[2]).join(', ')} and ${SEASON_BLURB[on[on.length - 1]].word[2]}` : ''}.`
  if (lang === 'ja') return `${food}。${on.length === 1 ? `${SEASON_BLURB[on[0]].alone[1]}。` : on.length ? `${on.map((s) => SEASON_BLURB[s].word[1]).join('と')}で。` : ''}`
  return `${food}${on.length === 1 ? `，${SEASON_BLURB[on[0]].alone[0]}` : on.length ? `，${on.map((s) => SEASON_BLURB[s].word[0]).join('、')}` : ''}。`
}
