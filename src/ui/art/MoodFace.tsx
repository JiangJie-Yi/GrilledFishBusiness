import { memo } from 'react'
import type { Face } from '@/game/guests/guestFace'

/**
 * How a customer's visit is going, as a face over their head (item 1560, the owner's: 「客人不開心時，也會有生氣的臉，如果有點不開心臉是平的。」;
 * game/guests/guestFace says which): pleased, a smile, its eyes dots and its mouth turned up, warm yellow; loved it, the eyes squeezed shut
 * with joy, a wide grin and rosy cheeks (item 209's hearts and stars burst out of it); a bit put out, a flat face, its eyes and its mouth
 * straight lines, the yellow gone pale; cross with the wait, a frown and a small pout, orange. Drawn whole inside its own group,
 * which pops as a new face comes (the owner's: a little bounce; the label gives each face its own copy, so its pop plays as it changes).
 *
 * Item 1901 (the owner's 「表情icon應有個哭臉來對應，然後情緒掌握應該拿捏好，除非很嚴重才有大怒或是大哭」): let down, pale blue, its brows up in the middle, big wet
 * eyes and one tear; in tears, a stronger blue, its eyes squeezed shut, two streams down its cheeks, its mouth open. Beside themselves with the wait, red,
 * shouting, with the anger mark: the four curled strokes a cartoon draws (no symbols of the font's). Each to be told from the next at its 22 px.
 */
const INK = '#3b2a20'
export const MoodFace = memo(function MoodFace({ face }: { face: Face }) {
  const fill = { love: '#ffd23f', smile: '#ffdc6a', flat: '#e9ddb4', cross: '#f6ae62', rage: '#ee6148', sad: '#c3dcee', cry: '#93c1e6' }[face]
  const label = { love: '超滿意', smile: '滿意', flat: '有點不開心', cross: '不耐煩', rage: '大怒', sad: '難過', cry: '大哭' }[face]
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
        ) : face === 'cross' ? (
          // (the brows slanted down to the middle, the eyes under them, a small pout)
          <>
            <path d="M9.5 12.2l6 2.6M26.5 12.2l-6 2.6M14 25.6q4-3.4 8 0" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
            <circle cx="13.5" cy="17.7" r="1.6" fill={INK} />
            <circle cx="22.5" cy="17.7" r="1.6" fill={INK} />
          </>
        ) : face === 'sad' ? (
          // (the brows up in the middle, big wet eyes with the light in them, the mouth's corners down, one tear)
          <>
            <path d="M9 13.4l5.6-2.8M27 13.4l-5.6-2.8M14 26.4q4-3.6 8 0" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
            <circle cx="13" cy="17.8" r="2.7" fill={INK} />
            <circle cx="23" cy="17.8" r="2.7" fill={INK} />
            <circle cx="12.2" cy="16.9" r="1" fill="#fff" />
            <circle cx="22.2" cy="16.9" r="1" fill="#fff" />
            <path d="M27.2 19.2c1.9 2.6 2.6 3.8 2.6 5a2.6 2.6 0 0 1-5.2 0c0-1.2.7-2.4 2.6-5z" fill="#4aa8ee" stroke="#fff" strokeWidth="0.9" />
          </>
        ) : face === 'cry' ? (
          // (the eyes squeezed shut, two streams from them down off its chin, the mouth open)
          <>
            <path d="M10.2 18.2h4.6v11.2q-2.3 2.4-4.6 0zM21.2 18.2h4.6v11.2q-2.3 2.4-4.6 0z" fill="#eefaff" stroke="#2f7fc4" strokeWidth="1" strokeLinejoin="round" />
            <path d="M8.8 12.6l6-2.6M27.2 12.6l-6-2.6" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
            <path d="M9 16.4q3.5 3.4 7 0M20 16.4q3.5 3.4 7 0" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <path d="M15.4 28.6q0-6.2 2.6-6.2t2.6 6.2z" fill="#a8432f" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          </>
        ) : (
          <>
            {/* (steep brows down on the eyes, the mouth wide open on its teeth) */}
            <path d="M8.2 11.2l7.4 4.2M27.8 11.2l-7.4 4.2" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
            <circle cx="13" cy="18.4" r="1.6" fill={INK} />
            <circle cx="23" cy="18.4" r="1.6" fill={INK} />
            <path d="M11 22.6h14l-1.8 6.4q-5.2 2-10.4 0z" fill="#7c1f16" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M12.2 23.4h11.6l-.5 2h-10.6z" fill="#fff6e8" />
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
