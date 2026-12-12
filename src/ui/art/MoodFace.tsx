import { memo } from 'react'
import type { Face } from '@/game/guests/guestFace'

/**
 * How a customer's visit is going, as a face over their head (item 1560, the owner's: 「客人不開心時，也會有生氣的臉，如果有點不開心臉是平的。」;
 * game/guests/guestFace says which): pleased, a smile, its eyes dots and its mouth turned up, warm yellow; loved it, the eyes squeezed shut
 * with joy, a wide grin and rosy cheeks (item 209's hearts and stars burst out of it); a bit put out, a flat face, its eyes and its mouth
 * straight lines, the yellow gone pale; put out, a cross one, red, its brows slanted down to the middle, its mouth turned down and an
 * anger mark beside it, drawn as the four curled strokes a cartoon draws (no symbols of the font's). Drawn whole inside its own group,
 * which pops as a new face comes (the owner's: a little bounce; the label gives each face its own copy, so its pop plays as it changes).
 */
export const MoodFace = memo(function MoodFace({ face }: { face: Face }) {
  const fill = { love: '#ffd23f', smile: '#ffdc6a', flat: '#e9ddb4', cross: '#f08a6c' }[face]
  const label = { love: '超滿意', smile: '滿意', flat: '有點不開心', cross: '不開心' }[face]
  return (
    <svg className={`mood-face is-${face}`} viewBox="0 0 36 36" role="img" aria-label={label}>
      <title>{label}</title>
      <g className="mood-face-pop">
        <circle cx="18" cy="18" r="15" fill={fill} stroke="#3b2a20" strokeWidth="1.6" />
        {face === 'love' ? (
          // (eyes squeezed shut with joy, rosy cheeks, the grin open)
          <>
            <path d="M10.5 15q2.5-3 5 0M20.5 15q2.5-3 5 0" fill="none" stroke="#3b2a20" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="9.5" cy="20" r="2" fill="#f2907a" opacity="0.7" />
            <circle cx="26.5" cy="20" r="2" fill="#f2907a" opacity="0.7" />
            <path d="M12 21q6 7 12 0z" fill="#a8432f" stroke="#3b2a20" strokeWidth="1.6" strokeLinejoin="round" />
          </>
        ) : face === 'smile' ? (
          <>
            <circle cx="13" cy="15.5" r="1.6" fill="#3b2a20" />
            <circle cx="23" cy="15.5" r="1.6" fill="#3b2a20" />
            <path d="M12.5 21q5.5 5 11 0" fill="none" stroke="#3b2a20" strokeWidth="1.6" strokeLinecap="round" />
          </>
        ) : face === 'flat' ? (
          // (the owner's 「臉是平的」: the eyes level lines, the mouth one straight line)
          <path d="M10.5 15.5h5M20.5 15.5h5M12.5 23.5h11" fill="none" stroke="#3b2a20" strokeWidth="1.7" strokeLinecap="round" />
        ) : (
          <>
            {/* (the brows slanted down to the middle, the eyes under them, the mouth's corners down) */}
            <path d="M9.5 11.8l6 2.8M26.5 11.8l-6 2.8M12.5 26q5.5-4.5 11 0" fill="none" stroke="#3b2a20" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="13.5" cy="17.5" r="1.5" fill="#3b2a20" />
            <circle cx="22.5" cy="17.5" r="1.5" fill="#3b2a20" />
            {/* (the anger mark over its right brow: four curled strokes, their corners to the middle, ringed pale to stand off the face) */}
            <path d="M28.6 2.6Q28.6 5.4 25.8 5.4M31 2.6Q31 5.4 33.8 5.4M25.8 7.8Q28.6 7.8 28.6 10.6M33.8 7.8Q31 7.8 31 10.6" fill="none"
              stroke="#fff6e8" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M28.6 2.6Q28.6 5.4 25.8 5.4M31 2.6Q31 5.4 33.8 5.4M25.8 7.8Q28.6 7.8 28.6 10.6M33.8 7.8Q31 7.8 31 10.6" fill="none"
              stroke="#d23a28" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
      </g>
    </svg>
  )
})
