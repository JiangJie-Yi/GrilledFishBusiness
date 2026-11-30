// (item 1084, the owner's 「客人如要爆滿需要各種增益Buff條件達成才會有可能」) How many customers the shop takes in at once, under the day's target
// while the shop's open: a pill, those in against the cap (the bar's stools under it; past them, the bench); clicked, the list of the buffs
// that bring more in, those not on first, each with how it's got and how much it brings (the day's own luck, 天時, less). Its numbers are the
// grill's (ui/kit/crowdStore), the rules game/guests/crowdCap's.
import { memo, useState } from 'react'
import { tl, type Lang } from '@/data/i18n'
import { CROWD_BASE_PCT, CROWD_BUFFS, MENU_FOR, STARS_FOR, capRange, crowdHas, crowdPct, type CrowdBuff } from '@/game/guests/crowdCap'
import { Glyph } from '@/ui/art/GameIcons'
import { usePanelSound } from '@/ui/kit/uiSound'
import { useCrowdNow } from '@/ui/kit/crowdStore'

/** each buff's name and how it's got, in the three languages */
const WORDS: Record<CrowdBuff, { name: [string, string, string]; how: [string, string, string] }> = {
  stars: { name: ['口碑', '評判', 'Word of mouth'], how: [`開店時評價 ${STARS_FOR} 星以上`, `開店時の評価が星 ${STARS_FOR} つ以上`, `Rated ${STARS_FOR} stars or more as the shop opened`] },
  streak: { name: ['連續達標', '連続達成', 'Target streak'], how: ['前一個營業日達成今日目標', '前の営業日に今日の目標を達成', "Met the last day's target"] },
  blessed: { name: ['神明保佑', 'ご加護', 'Blessing'], how: ['在神龕供一杯御神酒（三分鐘）', '神棚にお神酒をお供え（三分間）', 'Offer sake at the shrine (3 min)'] },
  music: { name: ['店內音樂', '店内の音楽', 'Music'], how: ['打開喇叭的音樂', 'スピーカーの音楽をつける', "Turn the speaker's music on"] },
  crew: { name: ['人手齊全', '人手が揃う', 'Full crew'], how: ['每個職位今天都有人上班', 'どの持ち場にも今日の出勤者がいる', 'Someone on today in every job'] },
  menu: { name: ['菜單豐富', '品書きが豊富', 'Full menu'], how: [`菜單上架 ${MENU_FOR} 道以上`, `品書きに ${MENU_FOR} 品以上`, `${MENU_FOR} or more dishes on the menu`] },
  peak: { name: ['尖峰時段', '書き入れ時', 'Busy hours'], how: ['晚上七點到九點、午夜前後（天時）', '19〜21 時と深夜 0 時前後（天の時）', '7 to 9 pm and around midnight (luck of the day)'] },
  dry: { name: ['天氣好', '晴れ', 'Fine weather'], how: ['沒有下雨（天時）', '雨が降っていない（天の時）', 'No rain (luck of the day)'] },
  busyDay: { name: ['熱鬧日子', '賑わいの日', 'Busy day'], how: ['今天是祭典、觀光團或下班人潮（天時）', '今日は祭り、観光ツアー、帰宅ラッシュ（天の時）', 'A festival, a tour bus or the evening rush today (luck of the day)'] },
}

function CrowdChipImpl({ lang }: { lang: Lang }) {
  const { n, cap, mask, seats } = useCrowdNow()
  const [open, setOpen] = useState(false)
  usePanelSound(open)
  const t = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const w = (x: [string, string, string]) => tl(lang, x[0], x[1], x[2])
  if (!seats) return null
  const full = cap >= seats
  // (the places it comes to: 6.4 is six, and a seventh now and then (four in ten that come to the door with six in))
  const [lo, hi] = capRange(cap)
  const range = lo === hi ? `${lo}` : `${lo}～${hi}`, rangeEn = lo === hi ? `${lo}` : `${lo}–${hi}`
  // (those not on first: what's still to be got; then those on)
  const rows = [...CROWD_BUFFS].sort((a, b) => Number(crowdHas(mask, a.id)) - Number(crowdHas(mask, b.id)))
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
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
export const CrowdChip = memo(CrowdChipImpl)
