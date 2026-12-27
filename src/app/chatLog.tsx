import { memo, type ReactElement, type RefObject, type UIEvent } from 'react'
import { UI, tl, type Lang } from '@/data/i18n'
import type { AskLink } from '@/ui/kit/officeFocus'
import { Glyph } from '@/ui/art/GameIcons'

/** the most lines the log keeps (a day's worth, the oldest written over past it) */
export const LOG_MAX = 300
export type LogLine = { id: number; who: 'chef' | 'guest' | 'stock' | 'order' | 'staff' | 'owner' | 'dorm'; text: string; link?: AskLink }
type OnLink = (l: AskLink) => void
type IsOpen = (l: AskLink) => boolean
/** a line's row as it was last made, and what it was made with */
type Row = { lang: Lang; waiting: boolean; onLink?: OnLink; el: ReactElement }
/** (item 1571) each line's row, kept: given again while its language, and a request's answered-or-not and its button's handler, are the
 * same, and React passes over a row that's the very element it had. A line added (a few a second with the shop full at x2) made every
 * line's row again, up to LOG_MAX of them, and in development React keeps a stack for each element it makes: 134 MB in 30 s
 * (tests/e2e/alloc.mjs), the most of anything the game's own code made. A line written over (`replace`, the count up) is a new object, its
 * row made again */
const ROWS = new WeakMap<LogLine, Row>()
// (item 1224, the owner's 「當員工有提出問題時，應出現button可直接link」: a staff member's request, a button after it to where it's answered in
// the office (`onLink`); answered (`open` false), it says so, greyed)
export function rowOf(m: LogLine, lang: Lang, onLink?: OnLink, open?: IsOpen): ReactElement {
  const l = onLink ? m.link : undefined
  const waiting = l ? (open ? open(l) : true) : false
  const was = ROWS.get(m)
  if (was && was.lang === lang && was.waiting === waiting && (!m.link || was.onLink === onLink)) return was.el
  const el = (
    <li key={m.id} className={`ai-line ai-${m.who}`}>
      <span className="ai-who">{m.who === 'chef' ? UI[lang].chef : m.who === 'stock' ? UI[lang].stock : m.who === 'order' ? (tl(lang, '點單', '注文', 'Orders'))
        : m.who === 'staff' ? tl(lang, '員工', 'スタッフ', 'Staff') : m.who === 'dorm' ? tl(lang, '二樓', '二階', 'Upstairs') : m.who === 'owner' ? tl(lang, '老闆', '店主', 'Owner') : UI[lang].guest}</span>{m.text}
      {l && onLink && (
        <button type="button" className="ai-link" disabled={!waiting} onClick={() => onLink(l)}
          title={waiting ? (l.ask === 'row' ? tl(lang, '打開辦公室的「關係」，找兩人談談', '事務所の「関係」で二人と話す', "Sit the two of them down, in the office's Relations")
            : l.ask === 'stay' || l.ask === 'three' ? tl(lang, '打開辦公室的「關係」回答', '事務所の「関係」で答える', "Answer in the office's Relations")
            : l.ask === 'mood' ? tl(lang, '打開辦公室這位員工的卡片：稱讚、排休、員工聚餐、員工旅遊', '事務所のスタッフカード：褒める、休ませる、食事会、社員旅行', 'Open their card in the office: praise, a rest, a staff dinner or trip')
            : tl(lang, '打開辦公室這位員工的卡片，准或不准', '事務所のスタッフカードで決める', 'Open their card in the office: yes or no'))
            : l.ask === 'row' ? tl(lang, '今天談過了，或已經沒事了', '今日はもう話した、または収まった', "Talked to today, or it's blown over") : tl(lang, '已經回覆了', '返事済み', 'Already answered')}>
          <Glyph id={waiting ? (l.ask === 'mood' ? 'eye' : 'arrowR') : 'check'} size={11} className="is-lead" />
          {waiting ? (l.ask === 'mood' ? tl(lang, '去看看', '様子を見る', 'See them') : l.ask === 'row' ? tl(lang, '去勸架', '仲裁する', 'Step in') : tl(lang, '去回覆', '返事する', 'Answer'))
            : l.ask === 'row' ? tl(lang, '處理過了', '対応済み', 'Seen to') : tl(lang, '已回覆', '返事済み', 'Answered')}</button>
      )}
    </li>
  )
  ROWS.set(m, { lang, waiting, onLink, el })
  return el
}
/** the day's log, as an online game's chat window: drawn again only when a line's added or the language changes (item 374). In the page
 * itself it was drawn again each time the page was, a few times a second while the shop's open, every line of it, up to LOG_MAX by the
 * night's end: the longer the night, the more of it each time; each line's row is kept (rowOf, item 1571) */
export const ChatLog = memo(function ChatLog({ chat, lang, listRef, onScroll, onLink, open }: { chat: LogLine[]; lang: Lang; listRef: RefObject<HTMLUListElement | null>
  onScroll: (e: UIEvent<HTMLUListElement>) => void; onLink?: OnLink; open?: IsOpen }) {
  return (
    <ul ref={listRef} className="ai-chat" aria-live="polite" onScroll={onScroll}>
      {chat.map((m) => rowOf(m, lang, onLink, open))}
    </ul>
  )
})
