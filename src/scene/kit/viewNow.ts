import type { Object3D } from 'three'

/** the camera's view just now (App keeps it: the views' ids, data/views' VIEW_SPOTS, 'free', 'top'...), for what in the scene acts on which
 * view the player's in (item 748: the owner walked with the keys through his own eyes, the 'boss' view) */
export const VIEW_NOW = { id: '' }
/** (item 1386, the owner's 「剛剛老闆去喝飲料的時候，我再切老闆視角發現有BUG!」) a following view's stand-in: while the one it follows is drawn
 * by another figure of theirs (the owner out on the floor's jobs: GuestBar3D's figure of him walking them, his own hidden at his place), that
 * figure (its front its +z, as his own): the view (app/Scene's) goes with it. Through his own eyes, he went for a drink and the view stayed
 * at his fire, turned now and then with his hidden figure, he himself across the room at the fridge */
export const FOLLOW_STAND_IN: { obj: Object3D | null } = { obj: null }
/** (item 1950, the owner's 「老闆的鏡頭改成第三人稱，上到二樓也得有視野。」) the owner's view just now (app/bossView, each frame): `eyes`, through his own
 * eyes (the wheel pushed in past its nearest), else from behind him; `off`, how far his head's off the camera (world; 0: not seen from there);
 * `near`, it's drawn in against his head; `yaw`, the way the camera looks
 * round (the world's, 0 along +z toward +x), which his keys walk him by. And what of his doings it goes by (staff/Boss, each frame): `phase`, his
 * trip's (to bed, the bath, the safe: Boss's BedTrip); `stair`, which way he's on the stair behind the staff's door on it (null: not by it);
 * `keys`, walked by the player's keys */
export const OWNER_VIEW = { eyes: false, off: 0, near: false, yaw: 0, phase: 'off', stair: null as 'up' | 'down' | null, keys: false }
/** whether what's on the screen is seen through the owner's own eyes (nothing of him before the camera: his words not shown, his moods not acted) */
export const ownEyes = () => VIEW_NOW.id === 'boss' && OWNER_VIEW.eyes
/** and whether his head's folded away: then, and with the camera inside it */
export const headAway = () => VIEW_NOW.id === 'boss' && (OWNER_VIEW.eyes || OWNER_VIEW.near)
/** the owner's figures in the room upstairs (rooms/DormRoom's groups, one of them shown while he's up there) */
export const OWNER_UPSTAIRS = ['owner-safe', 'owner-visit', 'owner-bath', 'owner-upstairs', 'owner-alone-upstairs'] as const
