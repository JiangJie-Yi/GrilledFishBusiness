// (item 1084, the owner's 「客人如要爆滿需要各種增益Buff條件達成才會有可能」) How many customers the shop takes in at once, under the day's target
// while the shop's open: a pill, those in against the cap (the bar's stools under it; past them, the bench); clicked, the list of the buffs
// that bring more in, those not on first, each with how it's got and how much it brings (the day's own luck, 天時, less). Its numbers are the
// grill's (ui/kit/crowdStore), the rules game/guests/crowdCap's.
import { memo, useState } from 'react'
import { tl, type Lang } from '@/data/i18n'
import { CROWD_BASE_PCT, CROWD_BUFFS, capRange, crowdHas, crowdPct } from '@/game/guests/crowdCap'
import { CHARM_WORD } from '@/data/charmLines'
import { CHARM_DISH, charmMore } from '@/game/staff/charm'
import { SPEAKERS } from '@/game/world/shopState'
import { Glyph } from '@/ui/art/GameIcons'
import { usePanelSound } from '@/ui/kit/uiSound'
import { useEsc } from '@/ui/kit/useEsc'
import { useCrowdNow } from '@/ui/kit/crowdStore'
// (each buff's name and how it's got: in ./crowdWords since item 1775, the cards stamped for a buff saying its name as this does)
import { blessDoes, WORDS } from './crowdWords'

function CrowdChipImpl({ lang }: { lang: Lang }) {
  const { n, cap, mask, seats, her, him, herBy, himBy } = useCrowdNow()
  const [open, setOpen] = useState(false)
  usePanelSound(open)
  useEsc(open, () => setOpen(false))
  const t = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const w = (x: [string, string, string]) => tl(lang, x[0], x[1], x[2])
  if (!seats) return null
  const full = cap >= seats
  // (the places it comes to: 6.4 is six, and a seventh now and then (four in ten that come to the door with six in))
  const [lo, hi] = capRange(cap)
  const range = lo === hi ? `${lo}` : `${lo}～${hi}`, rangeEn = lo === hi ? `${lo}` : `${lo}–${hi}`
  // (those not on first: what's still to be got; then those on)
  const rows = [...CROWD_BUFFS].sort((a, b) => Number(crowdHas(mask, a.id)) - Number(crowdHas(mask, b.id)))
  // (item 1945: whoever's on the floor or at the till that the customers come for, each how much likelier one of those drawn has a dish more; and how much oftener they come in for them
  // all, by itself: it's no part of how many the shop takes in at once. Under a couple of per cent, nobody)
  const stars = [{ by: herBy, pull: her / 100, women: true }, { by: himBy, pull: him / 100, women: false }].filter((s) => s.by && s.pull * CHARM_DISH >= 0.02).sort((a, b) => b.pull - a.pull)
  const oftener = Math.round((charmMore({ her: her / 100, him: him / 100, herBy, himBy }) - 1) * 100)
  return (
    <div className={`crowd-chip${full ? ' is-full' : ''}${open ? ' is-open' : ''}`}>
      <button type="button" className="crowd-chip-pill" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        title={t('點開看哪些增益讓客人變多', 'タップでお客を増やすご利益の一覧', 'Click for what brings more customers in')}>
        <Glyph id="people" size="13px" className="crowd-chip-icon" />
        <span className="crowd-chip-label">{t('人潮', '客入り', 'Crowd')}</span>
        <span className="crowd-chip-sum">{`${n} / ${lang === 'en' ? rangeEn : range}`}</span>
        <span className="crowd-chip-pct">{`${crowdPct(mask)}%`}</span>
      </button>
      {open && (
        <div className="crowd-list" role="dialog" aria-label={t('人潮的增益', '客入りのご利益', 'What brings customers in')}>
          <div className="crowd-list-head is-range">
            {t(`約可坐 ${range} 位（吧台 ${seats} 席）`, `約 ${range} 名まで（カウンター ${seats} 席）`, `About ${rangeEn} at once (${seats} stools)`)}
          </div>
          <div className="crowd-list-head">
            {t(`基本 ${CROWD_BASE_PCT}%，每個增益再加`, `基本 ${CROWD_BASE_PCT}%、ご利益ごとに加算`, `${CROWD_BASE_PCT}% to begin with, more for each`)}
          </div>
          {rows.map((b) => {
            const on = crowdHas(mask, b.id)
            return (
              <div key={b.id} className={`crowd-row${on ? ' is-on' : ''}`}>
                <Glyph id={on ? 'check' : 'close'} size="12px" className="crowd-row-mark" />
                <span className="crowd-row-name">{w(WORDS[b.id].name)}</span>
                <span className="crowd-row-pct">{`+${b.pct}%`}</span>
                <span className="crowd-row-how">{w(WORDS[b.id].how)}</span>
                {/* (item 2027: more coming in is only one of the four things the shrine's brings) */}
                {b.id === 'blessed' && <span className="crowd-row-does">{blessDoes(lang).map((d) => <i key={d}>{d}</i>)}</span>}
              </div>
            )
          })}
          <div className="crowd-list-head is-charm">
            {`${CHARM_WORD[lang]}${lang === 'en' ? ': ' : '：'}`}{stars.length ? t(`客人來得更勤 +${oftener}%`, `お客の来店が増える +${oftener}%`, `customers come in ${oftener}% oftener`)
              : t('讓魅力高的人站外場或收銀，客人會變多', '魅力の高い人をホールかレジに出すとお客が増える', 'put a charming one on the floor or the till')}
          </div>
          {stars.map((s) => (
            <div key={s.by} className="crowd-row is-on">
              <Glyph id="spark" size="12px" className="crowd-row-mark" />
              <span className="crowd-row-name">{SPEAKERS.get(s.by) ?? ''}</span>
              <span className="crowd-row-pct">{`+${Math.round(s.pull * CHARM_DISH * 100)}%`}</span>
              <span className="crowd-row-how">{s.women ? t('女客多點一樣的機會；女客也比較多', '女性客がもう一品頼む率・女性客も増える', 'chance a woman orders one more; more women come')
                : t('男客多點一樣的機會；男客也比較多', '男性客がもう一品頼む率・男性客も増える', 'chance a man orders one more; more men come')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
export const CrowdChip = memo(CrowdChipImpl)
