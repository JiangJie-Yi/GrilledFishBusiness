// What's said by those watching the shop's TV over the way in (item 1800, the owner's 「當一樓電視打開時會有機率使客人看及店員閒下來時也會看」): the
// customers at the bar and on the bench, and the staff with nothing to do, of what's on it (game/world/doorTv's programmes: the ball game with its
// home town's club, 黑潮, the sports news, the news, the weather to come) and of a run come in. Each in Chinese, Japanese and English.
import type { Lang } from './i18n'

type Pool = Record<Lang, readonly string[]>
/** what they've a word for: each programme (the weather by what's coming: `wet`, `typhoon`, `fair`), a run for the home town's club or the
 * others, the game over, won or lost */
export type TvTalk = 'pregame' | 'baseball' | 'sports' | 'news' | 'wet' | 'typhoon' | 'fair' | 'run' | 'rival' | 'won' | 'lost'

export const TV_GUEST: Record<TvTalk, Pool> = {
  pregame: {
    zh: ['等一下就開打了。', '今天先發是誰啊？', '開打前先吃飽。'],
    ja: ['もうすぐプレイボールだ。', '今日の先発、誰だっけ？', '始まる前に腹ごしらえだ。'],
    en: ['First pitch soon.', "Who's starting tonight?", 'Food first, then the game.'],
  },
  baseball: {
    zh: ['現在幾比幾？', '這局有機會喔。', '邊看球邊等，剛剛好。', '今天滿場耶。'],
    ja: ['今、何対何？', 'この回、チャンスだぞ。', '野球を見ながら待つのもいいね。', '今日は満員だな。'],
    en: ["What's the score?", 'They could score this inning.', 'A game to watch while we wait, perfect.', 'Full house tonight.'],
  },
  sports: {
    zh: ['剛剛那球再播一次！', '重播也好看。', '原來最後是這樣。'],
    ja: ['今のプレー、もう一回！', 'ハイライトも面白いね。', 'へえ、そういう結果か。'],
    en: ['Show that play again!', 'Even the highlights are good.', "So that's how it ended."],
  },
  news: {
    zh: ['看看今天有什麼新聞。', '這則好像看過了。', '看個新聞，時間過得好快。'],
    ja: ['今日のニュースは何かな。', 'これ、もう見たやつだ。', 'ニュースを見てると、あっという間だね。'],
    en: ["Let's see what's in the news.", "I've seen this one.", 'Time flies with the news on.'],
  },
  wet: {
    zh: ['會下雨啊，要記得帶傘。', '又要下雨，衣服晾不乾了。'],
    ja: ['雨か、傘を忘れないようにしなきゃ。', 'また雨か、洗濯物が乾かないな。'],
    en: ["Rain, then. Don't forget the umbrella.", 'Rain again: the washing will never dry.'],
  },
  typhoon: {
    zh: ['颱風要來了？會不會放假啊。', '颱風要來，得先去買菜了。'],
    ja: ['台風か、休みになるかな。', '台風か、買い出ししておかないと。'],
    en: ["A typhoon? Maybe we'll get the day off.", 'A typhoon: better stock up on groceries.'],
  },
  fair: {
    zh: ['不會下雨，太好了。', '天氣不錯耶，可以出去走走。'],
    ja: ['雨は降らないのか、よかった。', 'いい天気だ、どこか出かけようかな。'],
    en: ['No rain, good.', 'Nice weather: maybe a day out.'],
  },
  run: {
    zh: ['得分了！好耶！', '進來了進來了！', '黑潮！漂亮！'],
    ja: ['入った！やった！', 'よっしゃー！', '黒潮、ナイス！'],
    en: ['They scored! Yes!', "He's in! He's in!", 'Come on, Currents!'],
  },
  rival: {
    zh: ['啊……被得分了。', '唉唷，守一下啦。', '沒關係，還追得回來。'],
    ja: ['あー、取られた……', 'うわ、守ってくれよ。', 'まだまだ、追いつけるさ。'],
    en: ['Argh, they let one in.', 'Oh, come on, hold them!', "It's fine, plenty of time."],
  },
  won: {
    zh: ['贏了！今天值得多喝一杯。', '贏球了！黑潮萬歲！'],
    ja: ['勝った！今日はもう一杯だ。', '勝ったぞ！黒潮ばんざい！'],
    en: ['They won! That calls for another round.', 'We won! Go Currents!'],
  },
  lost: {
    zh: ['輸了啊……明天再來。', '唉，差一點點。'],
    ja: ['負けたか……また明日だ。', 'あー、あと一歩だった。'],
    en: ['They lost... tomorrow, then.', 'Ah, so close.'],
  },
}

/** the staff's, stood by with nothing to do (only of these: the rest they just watch) */
export const TV_STAFF: Partial<Record<TvTalk, Pool>> = {
  baseball: {
    zh: ['看一下比分就好。', '現在第幾局了？'],
    ja: ['スコアだけ、ちょっとだけ。', '今、何回だろう？'],
    en: ['Just checking the score.', 'What inning is it?'],
  },
  news: {
    zh: ['這則剛剛報過了。'],
    ja: ['このニュース、さっきも見たな。'],
    en: ['They just showed this one.'],
  },
  wet: {
    zh: ['會下雨，傘架要擺好。'],
    ja: ['雨か、傘立てを出しておこう。'],
    en: ["Rain coming: the umbrella stand's needed."],
  },
  run: {
    zh: ['得分了！', '喔！進來了！', '黑潮加油！'],
    ja: ['入った！', 'おっ、点が入った！', '黒潮、いけー！'],
    en: ['They scored!', 'Ooh, a run!', 'Go Currents!'],
  },
  rival: {
    zh: ['啊，被得分了。', '是不是該換投手了……'],
    ja: ['あ、取られた。', 'そろそろ投手交代かな……'],
    en: ['Ah, they let one in.', 'Time to change the pitcher...'],
  },
}
