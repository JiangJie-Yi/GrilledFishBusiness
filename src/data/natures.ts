/**
 * What each of the staff is like (item 1969, the owner's 「增加性格系統，有的冷靜睿智、陽剛、活潑樂觀..，這會影響至面部表情，也多少跟EQ、人際關係」): the
 * eight natures, in words; and how each two of them get on, with why. What a nature does (their face, how far they go in what they feel, what they take to heart,
 * who has it) is game/staff/nature's.
 */
export const NATURE_IDS = ['cool', 'bold', 'sunny', 'gentle', 'shy', 'hasty', 'dreamy', 'sharp'] as const
export type NatureId = (typeof NATURE_IDS)[number]
export type Said3 = { zh: string; ja: string; en: string }

/** each one's name (`her`: a woman's, where it isn't the same word); and what they're like, and after the ｜ what they take to heart (game/staff/nature's CARES), as the hover label splits it */
export const NATURES: Readonly<Record<NatureId, { name: Said3; her?: Said3; says: Said3 }>> = {
  cool: { name: { zh: '冷靜睿智', ja: '冷静沈着', en: 'Level-headed' },
    says: { zh: '臉上不太動，忙起來也不亂｜看重加薪，客套話沒什麼用', ja: '顔には出さず、忙しくても乱れない｜お世辞より昇給が効く', en: 'Shows little, steady in a rush｜A raise means more than praise' } },
  bold: { name: { zh: '陽剛直爽', ja: '豪快', en: 'Bold' }, her: { zh: '豪爽直率', ja: '姉御肌', en: 'Bold' },
    says: { zh: '有話直說，嗓門大，挨罵不記仇｜最愛大家一起吃飯，最氣減薪', ja: '思ったことは口に出し、叱られても引きずらない｜食事会が一番、減給は許せない', en: 'Says it straight, shrugs off a scolding｜Loves a meal out, hates a pay cut' } },
  sunny: { name: { zh: '活潑樂觀', ja: '明朗快活', en: 'Cheerful' },
    says: { zh: '常掛著笑，生氣很快就過｜被誇、出遊最高興', ja: 'いつも笑顔、怒ってもすぐ忘れる｜褒め言葉と社員旅行が好き', en: 'Always a smile, soon over a bad mood｜Loves praise and a trip away' } },
  gentle: { name: { zh: '溫柔細心', ja: '気配り上手', en: 'Caring' },
    says: { zh: '說話輕，記得每個人的事｜一句謝謝、一份禮物會記很久', ja: '話し方は穏やか、人のことをよく覚えている｜ねぎらいと贈り物を忘れない', en: 'Soft-spoken, remembers everyone｜Never forgets a thank-you or a gift' } },
  shy: { name: { zh: '害羞內向', ja: '内気', en: 'Shy' },
    says: { zh: '不太敢看人，容易臉紅｜被誇很高興，挨罵會難過很久', ja: '目を合わせるのが苦手で、すぐ赤くなる｜褒めると喜び、叱られると長く落ち込む', en: 'Looks away, colours up easily｜Glows at praise, takes a scolding hard' } },
  hasty: { name: { zh: '急性子', ja: 'せっかち', en: 'Impatient' },
    says: { zh: '眉頭容易皺，氣來得快、去得也快｜最受不了加班和白跑一趟', ja: '眉間にしわが寄りやすく、怒ってもすぐ冷める｜残業と無駄足が大嫌い', en: 'Quick to frown, up fast and down fast｜Can’t stand overtime or a wasted trip' } },
  dreamy: { name: { zh: '浪漫感性', ja: 'ロマンチスト', en: 'Romantic' },
    says: { zh: '常看著遠方想事情，心情都寫在臉上｜收到禮物最開心', ja: '遠くを見て考えごと、気持ちがすぐ顔に出る｜贈り物に一番弱い', en: 'Lost in thought, every feeling on show｜Melts at a gift' } },
  sharp: { name: { zh: '毒舌吐槽', ja: '毒舌ツッコミ', en: 'Sharp-tongued' },
    says: { zh: '嘴上不饒人，心裡其實在意｜被誇會嘴硬，減薪記很久', ja: '口は悪いが、実は気にかけている｜褒めると照れ隠し、減給は忘れない', en: 'Sharp tongue, soft heart｜Quips at praise, never forgets a pay cut' } },
}
/** what one's nature is called, a woman's or a man's */
export const natureWord = (n: NatureId, female: boolean): Said3 => (female ? NATURES[n].her : undefined) ?? NATURES[n].name

/** how two get on: -2 at each other's throats .. 2 made for each other */
export type Fit = -2 | -1 | 0 | 1 | 2
export const FIT_WORD: Readonly<Record<Fit, Said3>> = {
  [-2]: { zh: '不對盤', ja: '犬猿の仲', en: 'Clash' }, [-1]: { zh: '不太合', ja: '合わない', en: 'Poor match' }, 0: { zh: '普通', ja: 'ふつう', en: 'So-so' },
  1: { zh: '合得來', ja: '気が合う', en: 'Get along' }, 2: { zh: '很合拍', ja: '相性ぴったり', en: 'Great match' },
}
type Match = Said3 & { fit: Fit }
const m = (fit: Fit, zh: string, ja: string, en: string): Match => ({ fit, zh, ja, en })
/** every two of the eight, the same either way round (`a|b`, in NATURE_IDS' order): how they get on, and why, for the relations page to say */
export const MATCHES: Readonly<Record<string, Match>> = {
  'cool|cool': m(1, '都不多話，做事有默契', '口数は少ないが、息が合う', 'Few words, and always in step'),
  'cool|bold': m(0, '一個先想，一個先動', '先に考える人と、先に動く人', 'One thinks first, one acts first'),
  'cool|sunny': m(1, '一個穩住場面，一個帶氣氛', '場を落ち着かせる人と、盛り上げる人', 'One steadies the room, one lifts it'),
  'cool|gentle': m(2, '都細心，交接不用多說', 'どちらも細やかで、引き継ぎに言葉いらず', 'Both careful: a handover needs no words'),
  'cool|shy': m(1, '不追問，待在一起很自在', '深く聞かないので、居心地がいい', 'No prying, so it’s easy company'),
  'cool|hasty': m(-1, '一個不急，一個等不了', '急がない人と、待てない人', 'One won’t hurry, one can’t wait'),
  'cool|dreamy': m(-1, '一個講道理，一個憑感覺', '理屈の人と、感覚の人', 'One goes by reason, one by feeling'),
  'cool|sharp': m(1, '聽得懂彼此的冷笑話', 'お互いの皮肉がちゃんと通じる', 'They get each other’s dry jokes'),
  'bold|bold': m(1, '有話直說，喝一杯就沒事', '言いたいことを言って、一杯飲めば元通り', 'Out with it, a drink, and it’s done'),
  'bold|sunny': m(2, '都愛熱鬧，一起做最有勁', 'にぎやか好き同士、一緒だと勢いが出る', 'Both love a crowd, best side by side'),
  'bold|gentle': m(1, '嗓門大的那個，肯聽勸', '声は大きいが、この人の言うことは聞く', 'The loud one listens to the kind one'),
  'bold|shy': m(-1, '嗓門太大，對方不敢開口', '声が大きすぎて、相手が話せなくなる', 'Too loud: the other can’t get a word out'),
  'bold|hasty': m(-2, '兩個都不讓，動不動就槓上', 'どちらも引かず、すぐぶつかる', 'Neither gives way, over anything'),
  'bold|dreamy': m(0, '聊不太起來，也不討厭', '話は合わないが、嫌いでもない', 'Little to talk about, no hard feelings'),
  'bold|sharp': m(-1, '一個直來直往，一個話裡帶刺', 'まっすぐな人と、とげのある人', 'One’s blunt, the other’s barbed'),
  'sunny|sunny': m(2, '湊在一起就笑個不停', '二人そろうと笑いが止まらない', 'Put together, they never stop laughing'),
  'sunny|gentle': m(1, '一個說笑，一個會接話', '冗談を言う人と、受け止める人', 'One jokes, the other plays along'),
  'sunny|shy': m(1, '會先開口，幫對方解圍', '先に声をかけて、助け舟を出してくれる', 'Speaks up first to help the other out'),
  'sunny|hasty': m(0, '一個在笑，一個在催', '笑っている人と、急かしている人', 'One’s laughing, one’s hurrying'),
  'sunny|dreamy': m(1, '什麼事都能聊成故事', '何でも物語にして盛り上がる', 'Anything turns into a story'),
  'sunny|sharp': m(-1, '剛炒熱的氣氛，一句就冷掉', '温めた空気が、ひと言で冷める', 'One warms the room, one remark cools it'),
  'gentle|gentle': m(1, '互相體貼，有時太客氣', '思いやり合うが、遠慮しすぎることも', 'Kind to each other, if too polite'),
  'gentle|shy': m(2, '願意等對方慢慢說完', 'ゆっくり話し終わるまで待ってくれる', 'Happy to wait for the other’s words'),
  'gentle|hasty': m(1, '一急起來，旁邊就遞上一杯水', 'いらいらすると、そっと水を出してくれる', 'When tempers fray, a glass of water appears'),
  'gentle|dreamy': m(1, '心事說得出口，也聽得進去', '悩みを話せて、ちゃんと聞いてもらえる', 'Troubles told, and truly heard'),
  'gentle|sharp': m(-1, '一句玩笑，會放在心上很久', '冗談のひと言を、いつまでも気にする', 'One joke is taken to heart for days'),
  'shy|shy': m(0, '都在等對方先開口', 'お互い、相手が話すのを待っている', 'Each waits for the other to speak'),
  'shy|hasty': m(-2, '越催，越說不出話', '急かされるほど、言葉が出ない', 'The more hurried, the fewer the words'),
  'shy|dreamy': m(1, '都喜歡安安靜靜想事情', 'どちらも静かに考えるのが好き', 'Both like a quiet think'),
  'shy|sharp': m(-2, '玩笑話當真，躲著對方走', '冗談を真に受けて、避けて歩く', 'Takes every jibe to heart, keeps away'),
  'hasty|hasty': m(-1, '都搶著先，誰也不等誰', 'どちらも先に行きたがり、待たない', 'Both must go first, neither waits'),
  'hasty|dreamy': m(-2, '一個在趕時間，一個在看月亮', '時間に追われる人と、月を見ている人', 'One watches the clock, one the moon'),
  'hasty|sharp': m(1, '罵得快，和好也快', '言い合うのも早いが、仲直りも早い', 'Quick to bicker, quick to make up'),
  'dreamy|dreamy': m(1, '一聊起來就忘了時間', '話し出すと時間を忘れる', 'Once they talk, time flies'),
  'dreamy|sharp': m(-1, '夢話常被一句戳破', '夢の話を、ひと言で壊される', 'Every daydream popped with a word'),
  'sharp|sharp': m(1, '互相吐槽，誰也不生氣', 'ツッコミ合っても、どちらも怒らない', 'Trade jibes all night, nobody minds'),
}
