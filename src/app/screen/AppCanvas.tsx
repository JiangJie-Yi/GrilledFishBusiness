// (item 1140: out of App.tsx) the 3D view: its layer and the scene in it, and the notices when it is lost or cannot be had
import { NO_WEBGL, DPR_MAX, makeRenderer } from '@/app/renderer'
import { webglReport, QUALITY, stepDown } from '@/scene/render/quality'
import { VIEW_SPOTS } from '@/data/views'
import { Crash } from '@/ui/screens/Crash'
import { Canvas } from '@react-three/fiber'
import { markDrawn } from '@/scene/render/flatGate'
import * as THREE from 'three'
import { RESUME_KEY, GAME_KEY } from '@/app/saved'
import { keptForResume } from '@/game/system/resume'
import { partsNow } from '@/game/system/savePoint'
import { CAMERA_POSITION, CAMERA_FOV } from '@/app/camera'
import { FramePacer } from '@/scene/render/FramePacer'
import { StillWhileMade } from '@/scene/render/FilesIn'
import { DrawnProbe, SfxEar } from '@/app/sceneParts'
import { Prewarm } from '@/scene/render/Prewarm'
import { SteadyLoop } from '@/scene/render/steadyLoop'
import '@/shops/grill/filesAhead'
import { WorldBatch } from '@/scene/render/WorldBatch'
import { DustPuffs } from '@/scene/effects/DustPuffs'
import { NO_SCENE } from '@/scene/render/Later'
import { Spills } from '@/shops/grill/kitchen/Spills'
import { WetFloor } from '@/scene/effects/WetFloor'
import { FpsMeter } from '@/scene/render/FpsMeter'
import { Scene } from '@/app/Scene'
import { CANDIDATES } from '@/game/staff/hiring'
import { DISHES } from '@/data/menu'
import { treasureLuck } from '@/ui/kit/treasureStore'
import { BLESS_MORE } from '@/game/play/blessing'
import type { ChatCore } from '@/app/core/chat'
import type { ViewCore } from '@/app/core/view'
import type { MoneyCore } from '@/app/core/money'
import type { ShopCore } from '@/app/core/shop'
import type { KitchenCore } from '@/app/core/kitchen'
import type { TastingPart } from '@/app/domains/tasting'
import type { PanelsPart } from '@/app/domains/panels'
import type { ShopDayPart } from '@/app/domains/shopDay'
import type { StaffPart } from '@/app/domains/staff'
import type { GuestsPart } from '@/app/domains/guests'
import type { OwnerTillPart } from '@/app/domains/ownerTill'
import type { TreasuresPart } from '@/app/domains/treasures'
import type { SkyPart } from '@/app/domains/sky'
import type { NavigationPart } from '@/app/domains/navigation'
import type { DevicePart } from '@/app/domains/device'
import type { StagePart } from '@/app/domains/stage'
import type { PrepPart } from '@/app/domains/prep'
import type { OrdersPart } from '@/app/domains/orders'
import { Glyph } from '@/ui/art/GameIcons'

export function AppCanvas({ chatCore, viewCore, moneyCore, shopCore, kitchenCore, tastingPart, panelsPart, shopDayPart, staffPart, guestsPart, ownerTillPart, treasuresPart, skyPart, navigationPart, devicePart, stagePart, prepPart, ordersPart }: { chatCore: ChatCore; viewCore: ViewCore; moneyCore: MoneyCore; shopCore: ShopCore; kitchenCore: KitchenCore; tastingPart: TastingPart; panelsPart: PanelsPart; shopDayPart: ShopDayPart; staffPart: StaffPart; guestsPart: GuestsPart; ownerTillPart: OwnerTillPart; treasuresPart: TreasuresPart; skyPart: SkyPart; navigationPart: NavigationPart; devicePart: DevicePart; stagePart: StagePart; prepPart: PrepPart; ordersPart: OrdersPart }) {
  const { lang, talk } = chatCore
  const { dorm, goView, resetView, view, viewMenu } = viewCore
  const { entriesOf } = moneyCore
  const { ai, hired, staffOf } = shopCore
  const { active, dish, orders, ordersBy } = kitchenCore
  const { notes, onEat } = tastingPart
  const { editOn, hand, research } = panelsPart
  const { blessed, omikiProp } = shopDayPart
  const { chefOf } = staffPart
  const { guestsBy, setShopGuests } = guestsPart
  const { opened, spotOn } = ownerTillPart
  const { menuFolded, sky, theme } = skyPart
  const { onDormDrawn } = navigationPart
  const { glLost, lostTimer, phone, reducedMotion, resumeRef, setGlBroke, setGlLost } = devicePart
  const { addCharcoal, fire, flatGrill, frame, heat, onBattery, pacedDpr, sceneNotice, sceneOffFire, sceneOrder } = stagePart
  const { crewNow, prep } = prepPart
  const { onDrink, onOrderEntry, refund } = ordersPart
  return (
    <>
{/* the 3D view fills the whole window behind the stage and the menu, so nothing is cut off at the menu's
          edge; the camera is offset so the dish still sits in the middle of the stage */}
      {glLost && (
        <div className="crash is-inline" role="alert">
          <b>3D 畫面中斷了</b>
          {/* (the browser's asked to give it back (the lost event's default prevented): most often it does in a moment, and the view comes back by
              itself, the game going on; else a reload brings it back, the shop's money, stock and staff as they were) */}
          <p>{phone ? '手機的顯示記憶體不足，瀏覽器把 3D 畫面關掉了。' : '顯示卡記憶體不足或驅動程式重設，瀏覽器暫停了 3D 畫面。'}正在自動恢復……幾秒內沒有回來就會自動重新載入，接著現在的進度（錢、庫存、員工、菜單都會保留）。</p>
          <button type="button" onClick={() => window.location.replace(window.location.pathname + '?v=' + Date.now())}><Glyph id="refresh" size={14} className="is-lead" />重新載入</button>
        </div>
      )}
      {NO_WEBGL && (
        <div className="crash is-inline" role="alert">
          <b>這個瀏覽器現在打不開 3D 畫面</b>
          <p>多半是先前記憶體不足、3D 當掉過幾次，瀏覽器就暫時停用了這個網站的 3D（重新整理沒有用）。請把瀏覽器完全結束再打開：電腦按 ⌘Q（Mac）或關掉所有 Chrome 視窗，手機把 App 完全滑掉；還是不行就確認瀏覽器設定裡的「使用圖形加速」有開，或重開機。菜單一樣可以點。</p>
          <code>{webglReport()}</code>
          <button type="button" onClick={() => window.location.replace(window.location.pathname + '?v=' + Date.now())}><Glyph id="refresh" size={14} className="is-lead" />重新載入</button>
        </div>
      )}
      <div className="canvas-layer" style={glLost || NO_WEBGL ? { visibility: 'hidden' } : undefined}
>
        {/* (every fixed view, as through a lens focused on what it's on: what's round it soft and darker (researching at the grill, focused on
            the fire); not the free view or the owner's own eyes, nor in the editor; in the canvas's own layer, under everything drawn over the
            view) */}
        {!!dish.roast && !editOn && !phone && view !== 'free' && !VIEW_SPOTS.find((v) => v.id === view)?.follow && (
          <div className={`grill-focus${research ? '' : ' is-centered'}`} aria-hidden="true"><i /><b /></div>
        )}
        <Crash inline onCaught={setGlBroke}>
        {/* (a phone: no 3D view at all, a card in its place (PhoneClosed)) */}
        {!NO_WEBGL && !flatGrill && <StillWhileMade><Canvas
          shadows={QUALITY.shadows ? 'percentage' : false}
          // phones get a lighter canvas (their screens are sharp enough, and the GPU memory is tight)
          // (a screen at its plain resolution (devicePixelRatio 1, as most desktops) is drawn a little finer than it shows, then scaled down:
          // with the antialiasing that keeps edges from stepping; the frame pacer drops it to 1 if the frames can't keep up)
          dpr={pacedDpr ?? (typeof window === 'undefined' ? 1 : onBattery ? Math.min(window.devicePixelRatio || 1, 1) : Math.min(QUALITY.dpr, DPR_MAX, window.devicePixelRatio || 1))}
          onPointerMissed={() => window.dispatchEvent(new Event('scene-blank-click'))}
          onCreated={({ gl, camera, scene, get }) => {
            // (the pictures held back on a phone at the start fetched now: the window's grown to a computer's (scene/flatGate's shopPicture))
            markDrawn()
            // (in development, the renderer's counts are to hand for checking how heavy a view is; and the canvas's state (its frame
            // callbacks), for timing them)
            if (import.meta.env.DEV) Object.assign(window, { __gl: gl, __cam: camera, __scene: scene, __THREE: THREE, __r3f: get })
            // if the phone runs out of GPU memory the browser drops the 3D view and it would stay blank:
            // reload once to bring it back
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              // (a canvas no longer in the page was let go on purpose, not lost: the window narrowed to a phone's width takes the 3D down, and
              // the renderer's teardown drops its context (item 580: taken for the GPU giving up, each time the next start a level lower, and
              // the page brought back 4 s on))
              if (!gl.domElement.isConnected) return
              e.preventDefault()
              stepDown()                 // (and start lighter next time)
              setGlLost(true)
              // (the game as it is now, kept: if the browser doesn't give the view back in a few seconds the page is brought back, and goes on
              // from here (game/resume); item 1671: with every other part of the progress as it is this moment (the drinks, the reviews, the
              // day sheets...), this tab's only: what's kept between visits is still the last save point's, the two never mixed)
              try { sessionStorage.setItem(RESUME_KEY, keptForResume({ ...resumeRef.current(), parts: partsNow('close', GAME_KEY) }, Date.now())) } catch { /* (not kept) */ }
              window.clearTimeout(lostTimer.current)
              lostTimer.current = window.setTimeout(() => window.location.replace(window.location.pathname + '?v=' + Date.now()), 4000)
            })
            // (given back: the page brought back all the same, the game going on from where it was (the owner's Mac: carried on, three uploaded
            // its pictures again from canvases the GPU's reset had emptied, and the floor, the lamps and the window came up black))
            gl.domElement.addEventListener('webglcontextrestored', () => {
              if (!gl.domElement.isConnected) return
              window.clearTimeout(lostTimer.current)
              window.location.replace(window.location.pathname + '?v=' + Date.now())
            })
          }}
          camera={{ position: CAMERA_POSITION, fov: CAMERA_FOV }}
          gl={makeRenderer}
        >
          {/* (item 1990: one of these going wrong in a frame, and the rest of them going on) */}
          <SteadyLoop>
          <FramePacer />
          <DrawnProbe />
          <SfxEar />
          <Prewarm />
          {/* (the room's batches merged across it: a mesh a material for the whole room (item 367)) */}
          <WorldBatch />
          <DustPuffs />
          {/* (glass broken on the floor, its drink spilt round it, till it's swept up: in the scene's own frame) */}
          {!NO_SCENE && <Spills />}
          {/* (item 1710: the boards wet where the mop's been, drying) */}
          {!NO_SCENE && <WetFloor />}
          <FpsMeter />
          {!NO_SCENE && <Scene active={active} orders={orders} theme={theme} sky={sky} reducedMotion={reducedMotion}
            fire={fire} heat={heat} frame={frame} menuFolded={menuFolded} onOffFire={sceneOffFire}
            onEat={onEat} onNotice={sceneNotice}
            resetView={resetView} pins={viewMenu} view={view} onView={(v) => goView(v)} dorm={dorm} onDormDrawn={onDormDrawn} ai={ai} prep={prep} research={research} hand={hand} onOrder={sceneOrder} onAddCharcoal={addCharcoal} onSay={talk}
            lang={lang} notes={notes} spotOn={spotOn && !opened[dish.id]} chefOf={chefOf} crowdOf={(id) => (staffOf(id, 'cashier').length || staffOf(id, 'manager').length ? 1 : 1.8) / (blessed ? BLESS_MORE : 1) / treasureLuck()} blessed={blessed}
            omiki={omikiProp} onDrink={onDrink} onWalkOut={refund} onVisit={treasuresPart.onVisit} entriesOf={entriesOf} onOrderEntry={onOrderEntry}
            guestsBy={guestsBy}
            crewOf={(id) => (id === dish.id ? crewNow : [])} onGuests={setShopGuests}
            livingOf={(id) => (CANDIDATES[id] ?? []).filter((w) => hired[id]?.[w.id]?.lives).map((w) => ({ id: w.id, role: w.role, look: w.look }))}
            othersOf={(id) => (CANDIDATES[id] ?? []).filter((w) => hired[id]?.[w.id] && !hired[id][w.id].lives).map((w) => ({ id: w.id, role: w.role, look: w.look, bond: hired[id][w.id].bond ?? 50 }))}
            phone={phone} inUse={DISHES.map((d) => d.id).filter((id) => [ordersBy.closed[id], ordersBy.open[id]].some((o) => Object.values(o ?? {}).some((n) => n > 0)))} />}
          </SteadyLoop>
        </Canvas></StillWhileMade>}
        </Crash>
      </div>
    </>
  )
}
