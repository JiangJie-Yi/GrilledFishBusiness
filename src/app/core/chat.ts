// (item 1140: out of App.tsx) what is said: the language, the talk log and its lines, the notice
import { useRef, useState, useCallback } from 'react'
import type { Lang } from '@/data/i18n'
import { holdFor, guestPace, guestBreath } from '@/game/world/speechPace'
import { sayChunks, SAY_EACH } from '@/game/guests/say'
import { sayOver, unsayOver } from '@/ui/kit/speechStore'
import { guestLabel } from '@/data/guests'
import { LOG_MAX } from '@/app/chatLog'
import { saidAgain } from '@/game/kitchen/orderTally'
import { SAVED } from '@/app/saved'
import { LANG_KEY } from '@/app/keys'
import { langAtStart } from '@/game/system/savePoint'
import type { AskLink } from '@/ui/kit/officeFocus'

export function useChatCore() {
  const langRef = useRef<Lang>('zh')
  const phoneRef = useRef(false)
  // (item 1224: `link`, a staff member's request's, to where it's answered in the office: the line's button)
  const [chat, setChat] = useState<{ id: number; who: 'chef' | 'guest' | 'stock' | 'order' | 'staff' | 'owner' | 'dorm'; text: string; link?: AskLink }[]>([])
  const chatPinned = useRef(true)
  // (what each customer's saying just now, over their head: ui/speechStore's, not the page's state)
  const chatId = useRef(0)
  // (a guest's order in the log, each language's way round: 點了 X, Xを注文, ordered X)
  const ordered = (name: string) => (lang === 'ja' ? `${name}を注文` : lang === 'en' ? `ordered ${name}` : `點了 ${name}`)
  /** (the last line written in the log, and when: the same words again at once aren't written twice (item 56)) */
  const lastSaid = useRef<{ text: string; at: number; line: number } | null>(null)
  const talk = useCallback((who: 'chef' | 'guest' | 'stock' | 'order' | 'staff' | 'owner' | 'dorm', raw: string, guest?: number, replace?: number, link?: AskLink): number | undefined => {
    // what a customer says is shown in a bubble over their head, where there's a 3D bar to show it on: whose it is passed with it (their
    // words carry no number now: the bubble's yellow tag says who)
    if (who === 'guest' && guest !== undefined && !phoneRef.current) {
      const gid = guest
      const key = ++chatId.current
      // (long enough for a long line to be read; and (item 1088) for it to be said a character at a time at their pace (their bubble's
      // Typed) and read once it's out; the bubble's told, so it fades out as its time ends. Their pace and breath their own (item 1099))
      const ms = holdFor(raw, Math.max(4500, sayChunks(raw).length * SAY_EACH * 1000 + 1500), guestPace(gid), guestBreath(gid))
      sayOver(gid, { key, text: raw, ms })
      window.setTimeout(() => unsayOver(gid, key), ms)
      return undefined
    }
    // customers are named by how they look (上班族, 老奶奶…), not by number: their name before their words in the log
    const lg = langRef.current
    const text = guest !== undefined ? `${guestLabel(guest, lg)}${lg === 'ja' ? '「' : lg === 'en' ? ': ' : '：'}${raw}${lg === 'ja' ? '」' : ''}` : raw
    // (kept the day's business long (the owner's, as an online game's chat: a day's worth, the oldest written over past LOG_MAX), not gone
    // after six seconds)
    // (one put in place of the line `replace`, while it's still in the log: the same customer's same dish again at once, the count up (item 56))
    if (replace !== undefined) {
      setChat((all) => (all.some((x) => x.id === replace) ? all.map((x) => (x.id === replace ? { ...x, text } : x)) : [...all.slice(-(LOG_MAX - 1)), { id: replace, who, text }]))
      return replace
    }
    // (the same words as the last line, at once (the chef putting two of a dish on the fire together): written once (item 56). Not an order:
    // two customers who look alike (two 中年大叔) ordering the same dish at once are two orders, each its line; one customer's two of a dish
    // are one line with how many (sayOrder))
    const at = performance.now()
    if (who !== 'order' && saidAgain(lastSaid.current, text, at)) return lastSaid.current!.line
    const id = ++chatId.current
    setChat((all) => [...all.slice(-(LOG_MAX - 1)), link ? { id, who, text, link } : { id, who, text }])
    lastSaid.current = { text, at, line: id }
    return id
  }, [])
  // (item 1671: the language a setting, kept the moment it's changed (device's toggleLang), read first; an older game's kept it with the game's)
  const [lang, setLang] = useState<Lang>(() => {
    let kept: string | null = null
    try { kept = localStorage.getItem(LANG_KEY) } catch { /* (storage blocked) */ }
    return langAtStart(kept, SAVED)
  })
  const [notice, setNotice] = useState<string | null>(null)
  const noticeTimer = useRef(0)
  const say = (text: string) => {
    setNotice(text)
    window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), noticeMs(text))
  }
  return { chat, chatId, chatPinned, lang, langRef, notice, ordered, phoneRef, say, setChat, setLang, talk }
}
export type ChatCore = ReturnType<typeof useChatCore>
/** how long (ms) a notice is up (item 1369): long enough to be read, a long one over more lines (the menu too short to open, 95 characters, was gone in the 2.6 s a short one has): about a
 * tenth of a second a character, 10 s at the most */
export const noticeMs = (text: string) => Math.min(10000, Math.max(2600, text.length * 90))
