/**
 * A few lines only one of a nature would say (item 1969): a word to themselves at work, and what they say to the owner's praise. The rest of what they say is the
 * crew's own pools (data/crewLines), whichever of those suits them (game/staff/nature's suited): the pools aren't written over eight times. Good at any hour of the night, whatever the
 * weather, busy or not, with customers in or none; the words to themselves with anyone by or nobody (item 1983's rule: nothing in them to a roomful, or to one who may not be there)
 */
import type { Spoken } from './commuteLines'
import type { Lang } from './i18n'
import type { NatureId } from './natures'

type Pool = Readonly<Record<Lang, readonly string[]>>
export const NATURE_SELF: Readonly<Record<NatureId, Pool>> = {
  cool: { zh: ['先想好順序，再動手。', '不急，一樣一樣來。', '數字不會騙人。'], ja: ['順番を決めてから動こう。', '慌てない、一つずつ。', '数字は嘘をつかない。'],
    en: ['Order first, then hands.', 'No rush. One thing at a time.', 'Numbers don’t lie.'] },
  bold: { zh: ['來！全部交給我！', '這點事，小意思！', '做事就是要痛快！'], ja: ['よし、全部任せて！', 'これくらい、朝飯前！', '仕事は気持ちよくやらなきゃ！'],
    en: ['Right! Leave it all to me!', 'This? Nothing to it!', 'If it’s worth doing, do it with a will!'] },
  sunny: { zh: ['今天也是好日子！', '笑一個，就不累了。', '哼著歌做，比較快～'], ja: ['今日もいい日だね！', '笑えば疲れも飛んでくよ。', '歌いながらだと早いね～'],
    en: ['Another good day!', 'Smile, and you won’t feel tired.', 'Goes faster with a tune~'] },
  gentle: { zh: ['別忘了喝水喔……', '這裡擦一下，才不會滑倒。', '慢慢來，小心手。'], ja: ['お水、忘れずに飲んでね……', 'ここ、拭いておこう。滑るから。', 'ゆっくりでいいよ、手に気をつけて。'],
    en: ['Don’t forget to drink some water...', 'I’ll wipe here, it’s slippery.', 'Take your time. Mind your hands.'] },
  shy: { zh: ['那個……沒事。', '剛剛那樣，可以嗎……', '被人看著，會緊張……'], ja: ['あの……なんでもないです。', 'さっきの、あれでよかったかな……', '見られると、緊張する……'],
    en: ['Um... never mind.', 'Was that all right, just now...', 'I get nervous when people look...'] },
  hasty: { zh: ['快快快，不要停！', '怎麼還沒好？', '我先來，等不了了。'], ja: ['早く早く、止まらない！', 'まだかな、まだかな。', '先にやるよ、待てない。'],
    en: ['Quick, quick, keep moving!', 'Isn’t it ready yet?', 'I’ll go first. Can’t wait.'] },
  dreamy: { zh: ['炭火的顏色，像夕陽。', '木頭的香味，好像小時候的家……', '忽然好想寫一封信。'], ja: ['炭の色、夕焼けみたい。', '木の匂い、子どもの頃の家みたいだな……', 'なんだか手紙を書きたくなった。'],
    en: ['The coals glow like a sunset.', 'The smell of the wood, like home when I was small...', 'I suddenly want to write a letter.'] },
  sharp: { zh: ['算了，我自己來比較快。', '嘖，又是我收尾。', '牆上的鐘走得都比較快。'], ja: ['いいよ、自分でやったほうが早い。', 'ちぇっ、また後始末はこっちか。', '壁の時計のほうが、まだ早いよ。'],
    en: ['Never mind. Quicker to do it myself.', 'Tch. Me finishing it off, as usual.', 'The clock on the wall moves faster.'] },
}

/** to a word of praise from the owner (`to.owner`, with none of the others in to share it with) */
export const NATURE_PRAISED: Readonly<Record<NatureId, Spoken>> = {
  cool: { zh: ['謝謝，我只是照步驟做。', '嗯，我會維持。'], ja: ['ありがとうございます。手順どおりです。', 'はい。この調子を保ちます。'], en: ['Thank you. I just followed the steps.', 'Good. I’ll keep it there.'] },
  bold: { zh: ['哈哈！包在我身上！', '那當然！明天更有勁！'], ja: ['ははっ、任せてください！', '当然です！明日はもっと行きますよ！'], en: ['Ha! Count on me!', 'Of course! Tomorrow, even better!'] },
  sunny: { zh: ['耶！老闆最好了！', '聽到這句，我可以再戰三小時！'], ja: ['やった！店長、最高！', 'その一言で、あと三時間いけます！'], en: ['Yay! You’re the best, boss!', 'That’s good for three more hours!'] },
  gentle: { zh: ['是大家一起幫忙的，謝謝老闆。', '老闆也辛苦了，喝杯茶吧。'], ja: ['みんなのおかげです。ありがとうございます。', '店長もお疲れさまです。お茶でもどうぞ。'],
    en: ['It was everyone, really. Thank you.', 'You’ve worked hard too, boss. Have some tea.'],
    to: { owner: { zh: ['是老闆教得好，謝謝老闆。', '老闆也辛苦了，喝杯茶吧。'], ja: ['店長の教え方がいいんです。ありがとうございます。', '店長もお疲れさまです。お茶でもどうぞ。'],
      en: ['You taught me well, boss. Thank you.', 'You’ve worked hard too, boss. Have some tea.'] } } },
  shy: { zh: ['沒、沒有啦……謝謝……', '……我會更努力的。'], ja: ['そ、そんな……ありがとうございます……', '……もっと頑張ります。'], en: ['Oh, n-no... thank you...', '...I’ll try harder.'] },
  hasty: { zh: ['謝啦！那我先去忙了！', '好，下一件是什麼？'], ja: ['どうも！じゃ、次行きます！', 'はい、次は何しましょう？'], en: ['Thanks! Right, back to it!', 'Great. What’s next?'] },
  dreamy: { zh: ['這句話，我會記很久很久……', '老闆，你這樣說我會哭的。'], ja: ['その言葉、ずっと忘れません……', '店長、そんなこと言われたら泣いちゃいます。'], en: ['I’ll remember that for ages...', 'Boss, you’ll make me cry.'] },
  sharp: { zh: ['現在才發現？太慢了吧。', '哼，誇我也不會比較便宜。'], ja: ['今ごろ気づいたんですか？遅いですよ。', 'ふん、褒めても時給は下がりませんよ。'], en: ['Only just noticed? Took you long enough.', 'Hmph. Flattery won’t lower my wage.'] },
}
