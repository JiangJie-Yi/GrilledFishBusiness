// (item 2026, the owner's 「一些細節動作可以加入到編輯器內，不會只有表情也含動作，這樣方便後續動作製作與調整」) The motions of whoever's on the character viewer's stage, beside
// their expressions: found by a word of any of the three languages or by what they're for, one picked played on the stage and its curves opened along the foot
// of the screen (MotionEditor). Those that have been changed are marked.
import { useEffect, useReducer, useRef, useState } from 'react'
import { tl, type Lang } from '@/data/i18n'
import { Glyph } from '@/ui/art/GameIcons'
import { FitLine } from '@/ui/kit/FitLine'
import { playMotion, usePlayed } from './motionPlayer'
import type { Rig } from './motionRigs'

type Said = { zh: string; ja: string; en: string }
const plain = (s: string) => s.toLocaleLowerCase().replace(/\s+/g, '')

export function MotionList({ lang, rig }: { lang: Lang; rig: Rig }) {
  const [, again] = useReducer((n: number) => n + 1, 0)
  useEffect(() => rig.on(again), [rig])
  const [word, setWord] = useState('')
  /** which kind (its English name), or all of them */
  const [kind, setKind] = useState<string | null>(null)
  const id = usePlayed(rig), list = useRef<HTMLDivElement>(null)
  const name = (x: Said) => tl(lang, x.zh, x.ja, x.en)
  const asked = plain(word), has = (x: Said) => [x.zh, x.ja, x.en].some((s) => plain(s).includes(asked))
  // (a word looked for: in all of them, by their own names or their kind's)
  const shown = rig.groups.filter((g) => asked || !kind || g.en === kind).map((g) => ({ g, of: g.motions.filter((x) => !asked || has(x) || has(g)) })).filter((x) => x.of.length)
  const now = rig.groups.flatMap((g) => g.motions).find((x) => x.id === id)
  // (the one it's on in sight, as the list's opened)
  useEffect(() => { list.current?.querySelector('.is-on')?.scrollIntoView({ block: 'nearest' }) }, [rig])
  return (
    <>
      <h4>{tl(lang, '動作', '動き', 'Motion')}<span>{now && name(now)}</span></h4>
      <label className="mo-find"><Glyph id="search" size={13} />
        <input type="text" value={word} spellCheck={false} placeholder={tl(lang, '找動作', '動きを探す', 'Find a motion')} aria-label={tl(lang, '找動作', '動きを探す', 'Find a motion')} onChange={(e) => setWord(e.target.value)}
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') setWord(''); if (e.key === 'Enter' && shown[0]) playMotion(rig, shown[0].of[0].id) }} />
        {word && <button type="button" onClick={() => setWord('')} aria-label={tl(lang, '清掉', '消す', 'Clear')}><Glyph id="close" size={11} /></button>}
      </label>
      <div className="mo-kinds">
        <button type="button" className={!kind && !asked ? 'is-on' : ''} aria-pressed={!kind} onClick={() => { setKind(null); setWord('') }}>{tl(lang, '全部', 'すべて', 'All')}</button>
        {rig.groups.map((g) => <button key={g.en} type="button" className={kind === g.en && !asked ? 'is-on' : ''} aria-pressed={kind === g.en} onClick={() => { setKind(g.en); setWord('') }}>{name(g)}</button>)}
      </div>
      <div className="mo-moves" ref={list}>
        {shown.map(({ g, of }) => (
          <div key={g.en}>
            {(!kind || asked) && <h5>{name(g)}</h5>}
            {of.map((x) => (
              <button key={x.id} type="button" data-motion={x.id} className={`${x.id === id ? 'is-on' : ''}${rig.changed(x.id) ? ' is-changed' : rig.old(x.id) ? ' has-old' : ''}`} aria-pressed={x.id === id} onClick={() => playMotion(rig, x.id)}
                title={rig.changed(x.id) ? tl(lang, `${x.zh}（改過）`, `${x.ja}（変更あり）`, `${x.en} (changed)`) : rig.old(x.id) ? tl(lang, `${x.zh}（留著舊版的調整）`, `${x.ja}（前の版の調整あり）`, `${x.en} (earlier edit kept)`) : name(x)}><FitLine min={9}>{name(x)}</FitLine></button>
            ))}
          </div>
        ))}
        {!shown.length && <p>{tl(lang, '沒有這個動作', '見つかりません', 'No such motion')}</p>}
      </div>
    </>
  )
}
