// (item 1777) What's said about the water dispenser's bottle (game/service/waterJug, the owner's 「記得他有容升數，是會用完」): a customer at it
// with the bottle and its tank run dry, the taps giving nothing (GuestBar3D's 'water' errand), before they put the cup back and go back to
// their seat; the stock keeper setting out to change it, and finding there's no spare bottle to put on (it's bought in the stock's supplies)
import type { Lang } from './i18n'

type Lines = Record<Lang, readonly string[]>
export type SayLines = Lines
/** a customer at the dispenser, nothing coming out of its tap */
export const WATER_DRY: Lines = {
  zh: ['咦，沒水了？', '飲水機沒水了耶。', '按了半天，一滴都沒有…', '水好像用完了，等一下再來。'],
  ja: ['あれ、水が出ない？', 'ウォーターサーバー、空っぽだ。', '押しても一滴も出ないな…', '水切れか。あとでまた来よう。'],
  en: ["Huh, no water?", "The water dispenser's empty.", 'Not a drop comes out...', "It's run dry. I'll come back later."],
}
/** (item 1814) the stock keeper asked at the drinks' panel to fill the fridges (game/stock/drinkAsk) */
export const DRINKS_GO: Lines = {
  zh: ['收到，我從後場搬過來補。', '飲料交給我，一趟一趟補滿。', '好，我這就去補冰箱。'],
  ja: ['了解、バックから運んで補充します。', '飲み物は任せてください、いっぱいにしておきます。', 'はい、すぐ冷蔵庫を補充します。'],
  en: ["Got it, I'll bring them from the back.", "Leave the drinks to me, I'll fill them up.", "Right, I'll go and fill the fridge."],
}
/** the stock keeper setting out with a full bottle, the dispenser's run dry */
export const JUG_GO: Lines = {
  zh: ['飲水機的水沒了，我去換一桶。', '桶裝水喝完了，我搬一桶新的過去。'],
  ja: ['ウォーターサーバーが空だ。ボトルを替えてくる。', '水のボトルが空いた。新しいのを運んでくる。'],
  en: ["The water dispenser's dry. I'll change the bottle.", "The water bottle's empty. I'll bring a new one over."],
}
/** the stock keeper, the dispenser's run dry and no spare bottle in the stock room */
export const JUG_NO_SPARE: Lines = {
  zh: ['飲水機的水沒了，倉庫也沒有備用的桶裝水。記得到庫存補貨。', '桶裝水用完了，沒有新的可以換。補了貨我再去換。'],
  ja: ['ウォーターサーバーが空なのに、予備のボトルがない。在庫から補充しておいてくれ。', '水のボトルを切らしてる。補充したら替えに行く。'],
  en: ["The water dispenser's dry and there's no spare bottle. Restock some from the stock.", "We're out of water bottles. I'll change it once there are some."],
}

// (item 1792) And its paper cups (game/service/paperCups): a customer finding the tube on the wall empty; the stock keeper setting out to feed
// it a sleeve, finding there's no spare sleeve, and setting out to take the full bin's bag to the stock room's recycling
/** a customer at the tube, nothing at its foot to pull */
export const NO_CUPS: Lines = {
  zh: ['咦，紙杯沒了？', '杯子用完了耶。', '沒有杯子可以拿…', '紙杯沒了，等一下再來。'],
  ja: ['あれ、紙コップがない？', 'コップが切れてる。', '取れるコップがないな…', 'コップ切れか。あとでまた来よう。'],
  en: ['Huh, no cups?', "The cups have run out.", "There's no cup to take...", "Out of cups. I'll come back later."],
}
/** the stock keeper setting out with a sleeve, the tube nearly empty */
export const CUPS_GO: Lines = {
  zh: ['紙杯快沒了，我去補一條。', '飲水機旁的紙杯要補了。'],
  ja: ['紙コップが少ない。一本補充してくる。', 'サーバーの横のコップを補充しないと。'],
  en: ["The paper cups are low. I'll put a sleeve in.", 'The cups by the dispenser need topping up.'],
}
/** the stock keeper, the tube nearly empty and no spare sleeve in the stock room */
export const CUPS_NO_SPARE: Lines = {
  zh: ['紙杯快沒了，倉庫也沒有備用的。記得到庫存補貨。', '紙杯用完了，沒有新的可以補。補了貨我再去。'],
  ja: ['紙コップが少ないのに、予備がない。在庫から補充しておいてくれ。', 'コップを切らしてる。補充したら入れに行く。'],
  en: ["The cups are low and there's no spare sleeve. Restock some from the stock.", "We're out of paper cups. I'll fill it once there are some."],
}
/** the stock keeper setting out to empty the paper cups' bin */
export const CUP_BIN_GO: Lines = {
  zh: ['紙杯回收桶滿了，我去收。', '回收的紙杯拿去倉庫。'],
  ja: ['紙コップの回収箱がいっぱいだ。片付けてくる。', '使ったコップを倉庫に持っていく。'],
  en: ["The cup bin's full. I'll take it out.", 'Taking the used cups to the stock room.'],
}

// (item 1807, the owner's 「我要能夠互動觸發」) A cup filled by the owner at the dispenser (game/service/waterServe): why a tap gives none just
// now (the pointer's tag: Chinese here, data/tipText has it in the others), the one on the bench it's brought to, and the owner drinking it
export type ServeTap = 'hot' | 'warm' | 'cold'
export const SERVE_WHY = {
  busy: '正在幫客人裝水',
  swap: '倉儲正在換桶',
  dry: '沒水了：先點上面的水桶換一桶',
  dryNone: '沒水了，也沒有備用桶：到庫存補貨',
} as const
/** a customer waiting on the bench, handed a cup: the night's best one for them, or any */
export const SERVE_THANKS: { best: Record<ServeTap, Lines>; any: Lines } = {
  best: {
    hot: {
      zh: ['好暖，謝謝老闆！', '天這麼冷，熱水最好了。', '手都暖起來了，謝謝。'],
      ja: ['あったかい。大将、ありがとう！', 'この寒さにはお湯が一番だね。', '手まで温まるよ。ありがとう。'],
      en: ['So warm. Thanks, boss!', 'Hot water, just the thing on a night like this.', "My hands are warm again. Thank you."],
    },
    warm: {
      zh: ['溫溫的剛剛好，謝謝老闆。', '謝謝，喝起來真舒服。'],
      ja: ['ちょうどいい温かさ。大将、ありがとう。', 'ありがとう。飲みやすいね。'],
      en: ['Just the right warmth. Thanks, boss.', 'Thank you, that goes down easy.'],
    },
    cold: {
      zh: ['冰冰的，活過來了！', '熱死了，謝謝老闆！', '哇，好涼，謝謝。'],
      ja: ['冷たい！生き返るよ！', '暑かったんだ。大将、ありがとう！', 'うわ、冷たくておいしい。ありがとう。'],
      en: ["Ice cold. I'm alive again!", 'It was so hot out. Thanks, boss!', "Ooh, that's cool. Thank you."],
    },
  },
  any: {
    zh: ['謝謝老闆，那我再等一下。', '還有水喝，真周到。', '謝謝，剛好口渴。'],
    ja: ['大将、ありがとう。もう少し待つよ。', '水まで出してくれるとは。気が利くね。', 'ありがとう。ちょうど喉が渇いてた。'],
    en: ["Thanks, boss. I'll wait a bit longer.", 'Even a cup of water. How thoughtful.', 'Thank you, I was just getting thirsty.'],
  },
}
/** (item 1877) a customer at the bar given a cup of water at their place */
export const CUP_SEAT_THANKS: Lines = {
  zh: ['謝謝老闆，剛好想喝水。', '還幫我倒水，太貼心了。', '謝謝，解解膩。'],
  ja: ['大将、ありがとう。ちょうど水が欲しかった。', 'お水まで。うれしいな。', 'ありがとう。口がさっぱりするよ。'],
  en: ['Thanks, boss. Just what I wanted.', 'You poured me water? How kind.', 'Thank you, that clears the palate.'],
}
/** (item 1877) a paper cup lying on the floor, taken up: the owner's grumble, the staff's mutter to themselves */
export const CUP_MUTTERS: { owner: Lines; staff: Lines } = {
  owner: {
    zh: ['誰把紙杯丟地上的……', '回收桶就在旁邊啊……', '一個杯子也是錢。'],
    ja: ['誰だ、紙コップを床に捨てたのは……', '回収箱はすぐそこだろ……', 'コップ一つだってタダじゃないぞ。'],
    en: ['Who dropped a cup on my floor...', 'The bin is right there...', "Cups aren't free, you know."],
  },
  staff: {
    zh: ['紙杯怎麼在地上……', '撿起來、撿起來……', '踩到會滑倒的。'],
    ja: ['なんで紙コップが床に……', 'はいはい、拾いますよ……', '踏んだら滑るって。'],
    en: ["What's a cup doing down here...", 'Up you come...', 'Someone could slip on that.'],
  },
}
/** the owner, nobody waiting: his own cup */
export const OWNER_SIP: Record<ServeTap, Lines> = {
  hot: {
    zh: ['呼…燙燙燙。', '喝口熱的，再上。'],
    ja: ['ふう…あちち。', '熱いのを一口。さて、もうひと頑張り。'],
    en: ['Phew... hot, hot, hot.', 'A sip of something hot, then back to it.'],
  },
  warm: {
    zh: ['嗯，潤潤喉。', '喝口水，再上。'],
    ja: ['うん、喉が潤う。', '水を一口。さて、もうひと頑張り。'],
    en: ["Mm, that's better.", 'A sip of water, then back to it.'],
  },
  cold: {
    zh: ['哈…冰得剛剛好！', '站了一天爐子，這杯最對味。'],
    ja: ['はぁ…冷たくて最高！', '一日炉の前だと、この一杯がたまらない。'],
    en: ['Ahh... nice and cold!', 'A day by the grill, and nothing beats this.'],
  },
}
