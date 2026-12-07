import { memo, type RefObject, type UIEvent } from 'react'
import { UI, tl, type Lang } from '@/data/i18n'
import type { AskLink } from '@/ui/kit/officeFocus'

/** the most lines the log keeps (a day's worth, the oldest written over past it) */
export const LOG_MAX = 300
type LogLine = { id: number; who: 'chef' | 'guest' | 'stock' | 'order' | 'staff' | 'owner'; text: string; link?: AskLink }
/** the day's log, as an online game's chat window: drawn again only when a line's added or the language changes (item 374). In the page
 * itself it was drawn again each time the page was, a few times a second while the shop's open, every line of it, up to LOG_MAX by the
 * night's end: the longer the night, the more of it each time */
// (item 1224, the owner's 「當員工有提出問題時，應出現button可直接link」: a staff member's request, a button after it to where it's answered in
// the office (`onLink`); answered (`open` false), it says so, greyed)
export const ChatLog = memo(function ChatLog({ chat, lang, listRef, onScroll, onLink, open }: { chat: LogLine[]; lang: Lang; listRef: RefObject<HTMLUListElement | null>
  onScroll: (e: UIEvent<HTMLUListElement>) => void; onLink?: (l: AskLink) => void; open?: (l: AskLink) => boolean }) {
  return (
    <ul ref={listRef} className="ai-chat" aria-live="polite" onScroll={onScroll}>
      {chat.map((m) => (
        <li key={m.id} className={`ai-line ai-${m.who}`}>
          <span className="ai-who">{m.who === 'chef' ? UI[lang].chef : m.who === 'stock' ? UI[lang].stock : m.who === 'order' ? (tl(lang, '點單', '注文', 'Orders'))
            : m.who === 'staff' ? tl(lang, '員工', 'スタッフ', 'Staff') : m.who === 'owner' ? tl(lang, '老闆', '店主', 'Owner') : UI[lang].guest}</span>{m.text}
          {m.link && onLink && (() => {
            const l = m.link, waiting = open ? open(l) : true
            return (
              <button type="button" className="ai-link" disabled={!waiting} onClick={() => onLink(l)}
                title={waiting ? (l.ask === 'stay' ? tl(lang, '打開辦公室的「關係」回答', '事務所の「関係」で答える', "Answer in the office's Relations")
                  : l.ask === 'mood' ? tl(lang, '打開辦公室這位員工的卡片：稱讚、排休、員工聚餐', '事務所のスタッフカード：褒める、休ませる、食事会', 'Open their card in the office: praise, a rest, a staff dinner')
                  : tl(lang, '打開辦公室這位員工的卡片，准或不准', '事務所のスタッフカードで決める', 'Open their card in the office: yes or no'))
                  : tl(lang, '已經回覆了', '返事済み', 'Already answered')}>
                {waiting ? (l.ask === 'mood' ? tl(lang, '去看看', '様子を見る', 'See them') : tl(lang, '去回覆', '返事する', 'Answer'))
                  : tl(lang, '已回覆', '返事済み', 'Answered')}</button>
            )
          })()}
        </li>
      ))}
    </ul>
  )
})
