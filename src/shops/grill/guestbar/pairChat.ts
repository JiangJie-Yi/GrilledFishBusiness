import { isChild } from '@/data/guests'
import { MATE_TALK } from '@/data/guestTalk'
import type { Lang } from '@/data/i18n'
import { LINES } from '@/data/lines'
import { PAIR_MORE, type PairMore } from '@/data/talkLines'
import { forBoth } from '@/game/guests/ownTalk'
import { fits, FRESH_MIN, heard, talkCtx, talkMinute, TALK_RECENT } from '@/game/guests/talkPick'
import { getClock } from '@/ui/kit/clockStore'
import { newPairChat, opener, pairDue, pairOpened, pairReply, pickPair, type PairChat } from '@/game/guests/pairTalk'
import { GUEST_SAYING, echoAfter, guestBreath, guestPace } from '@/game/world/speechPace'
import { askMotion } from '@/game/guests/motion'
import { nodsAlong } from '@/game/guests/motionCues'
import { BLESS } from '@/game/world/shopState'
import type { GuestView } from '@/game/types'

/** (the shown customer's part this needs: who, and what they're doing) */
type Sat = { id: number; phase: string }

/** (item 1526) whether `id` is saying something just now (a line over them) */
const saying = (id: number, nowMs: number) => (GUEST_SAYING.get(id)?.until ?? 0) > nowMs
/** (item 1723) what two who came together may say: data/lines' pairTalk and data/talkLines' PAIR_MORE (item 1946: and data/guestTalk's) (kept, a language's once) */
const PAIRS = new Map<Lang, readonly PairMore[]>()
export const pairLines = (lang: Lang): readonly PairMore[] => PAIRS.get(lang) ?? PAIRS.set(lang, [...LINES[lang].pairTalk, ...PAIR_MORE[lang], ...MATE_TALK[lang]]).get(lang)!
const find = <T extends { id: number }>(l: readonly T[], id: number) => { for (let i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return undefined }

/**
 * (item 1526, the owner's 「客人的互動要更真實一點」) each pair who came in together, this frame (game/guests/pairTalk): sat side by side, one
 * of them opens an exchange when it's due, neither saying anything else; the other answers once it's been said and heard, if they're still
 * sat. `chats` keeps each pair's, by the lower of their ids, let go as they leave. `clockS` the shop's game seconds, `nowMs` performance.now()
 */
export function pairChatFrame(chats: Map<number, PairChat>, shown: readonly Sat[], guests: readonly GuestView[], lines: readonly PairMore[],
  clockS: number, nowMs: number, say: (id: number, text: string) => void) {
  for (let i = 0; i < guests.length; i++) {
    const g = guests[i]
    if (g.partner === undefined || g.id > g.partner) continue
    const o = find(guests, g.partner), a = find(shown, g.id), b = find(shown, g.partner)
    const bothSat = !!o && a?.phase === 'sit' && b?.phase === 'sit'
    let c = chats.get(g.id)
    if (!c) {
      if (!bothSat) continue
      c = newPairChat(clockS, Math.random())
      chats.set(g.id, c)
    }
    // (the answer: once it's been said and heard, from them still sat and saying nothing else; let go if it can't be said for a while)
    if (c.reply) {
      const by = c.reply.id === g.id ? a : b, other = c.reply.id === g.id ? g.partner : g.id
      // (one about waiting for their food let go once it's come: 「再等一下就來了」 had come as the child said 開動了; nor said over the other's
      // next word, 開動了 or a word to the staff)
      const stale = lines[c.last]?.eat === false && (g.state === 'eating' || o?.state === 'eating')
      const turn = stale ? 'drop' : pairReply(c, nowMs, by?.phase === 'sit' && !saying(c.reply.id, nowMs) && !saying(other, nowMs))
      if (turn === 'say') {
        say(c.reply.id, c.reply.text)
        // (item 1529: as the answer's been said and heard, a laugh at a funny one (data/lines' pairTalk `laugh`: who), else now and then a nod
        // along from the one who said the first)
        const l = lines[c.last], heard = nowMs + echoAfter(c.reply.text, guestPace(c.reply.id), guestBreath(c.reply.id))
        if (l?.laugh) {
          if (l.laugh !== 'b') askMotion(other, 'laugh', heard, 1500)
          if (l.laugh !== 'a') askMotion(c.reply.id, 'laugh', heard + 150, 1500)
        } else if (BLESS.on && c.count % 2) askMotion(other, 'laugh', heard, 1500)
        else if (nodsAlong(other, c.count)) askMotion(other, 'nod', heard - 400, 1200)
      }
      // (item 1723: a three-way one: the one who began has a last word once the answer's been heard)
      const third = turn === 'say' ? lines[c.last]?.c : undefined
      if (third && !c.step) {
        c.step = 1
        c.reply = { id: other, text: third, at: nowMs + echoAfter(c.reply.text, guestPace(c.reply.id), guestBreath(c.reply.id)) + 250 }
      } else if (turn === 'say' || turn === 'drop') c.reply = undefined
      continue
    }
    if (!bothSat || !o || !pairDue(c, clockS, BLESS.on) || saying(g.id, nowMs) || saying(o.id, nowMs)) continue
    if (g.state === 'angry' || o.state === 'angry' || g.state === 'done' || o.state === 'done') continue
    // (about their food once either has had theirs come; a child's the kind 'kid')
    const eat = g.state === 'eating' || o.state === 'eating'
    // (item 1723: those for the moment (the rain, the deep night, a day of regulars) and none said lately by another pair; all said lately,
    // any for the moment; item 1946: nor a word of a drink, one of them sold none)
    const clk = getClock(), ctx = talkCtx(clk.day, clk.minute), now = talkMinute(clk.day, clk.minute)
    const moment = (l: PairMore) => fits(l.when, ctx) && forBoth(l, g.id, o.id)
    const fresh = (l: PairMore) => moment(l) && !(now - (TALK_RECENT.get(l.a) ?? -1e9) < FRESH_MIN)
    const who = g.family || o.family ? 'family' : g.mates || o.mates ? 'mates' : 'couple'
    let k = pickPair(lines, who, eat, c.last, Math.random(), fresh)
    if (k < 0) k = pickPair(lines, who, eat, c.last, Math.random(), moment)
    if (k < 0) continue
    const l = lines[k]
    const by = opener(l.by, g.id, o.id, isChild(g.id), isChild(o.id), Math.random()), other = by === g.id ? o.id : g.id
    say(by, l.a)
    heard(TALK_RECENT, l.a, now)
    pairOpened(c, k, l.a, other, l.b, clockS, nowMs, Math.random(), guestPace(by), guestBreath(by))
  }
  // (pairs gone from the bar: theirs let go)
  if (chats.size) for (const id of chats.keys()) if (!find(shown, id)) chats.delete(id)
}
