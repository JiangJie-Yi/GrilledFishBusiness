// (item 2045) Said at the top while the same shop's open in another tab of this browser too, which has the save: what's played here isn't kept, till it's taken back here.
import { memo, useEffect } from 'react'
import { UI, type Lang } from '@/data/i18n'
import { joinTabs, takeSaveBack, useSavedElsewhere } from '@/ui/kit/tabStore'

export const TabNotice = memo(function TabNotice({ lang }: { lang: Lang }) {
  const elsewhere = useSavedElsewhere()
  useEffect(() => joinTabs(), [])
  if (!elsewhere) return null
  return (
    <div className="tab-notice" role="status">
      <span>{UI[lang].savedElsewhere}</span>
      <button type="button" onClick={takeSaveBack}>{UI[lang].saveHere}</button>
    </div>
  )
})
