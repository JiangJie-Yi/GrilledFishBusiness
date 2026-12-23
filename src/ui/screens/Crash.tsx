import { Component, type ErrorInfo, type ReactNode } from 'react'
import { webglReport } from '@/scene/render/quality'
import { Glyph } from '@/ui/art/GameIcons'

/**
 * Catches an error anywhere below it so a crash on some phone doesn't wipe the whole page blank: it shows what
 * went wrong (so it can be reported) and a button to reload. `inline` is for the 3D view, so the menu and the
 * rest of the page stay usable if only the 3D part fails. `onCaught` is told of the error, and null as what broke is taken down
 * (a hot update puts it in afresh): the loading veil lies over this card, and says it itself (item 1845).
 */
export class Crash extends Component<{ children: ReactNode; inline?: boolean; onCaught?: (error: Error | null) => void }, { error: Error | null; where: string }> {
  state = { error: null as Error | null, where: '' }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.setState({ where: (info.componentStack ?? '').split('\n').filter(Boolean).slice(0, 4).join(' < ') })
    console.error(error)
    this.props.onCaught?.(error)
  }

  componentWillUnmount() {
    if (this.state.error) this.props.onCaught?.(null)
  }

  render() {
    const { error, where } = this.state
    if (!error) return this.props.children
    // the browser wouldn't give a 3D context: say what to do, not a stack trace
    if (/WebGL/i.test(String(error.message))) {
      return (
        <div className={`crash${this.props.inline ? ' is-inline' : ''}`} role="alert">
          <b>這個瀏覽器現在打不開 3D 畫面</b>
          <p>多半是先前記憶體不足、3D 當掉過幾次，瀏覽器就暫時停用了這個網站的 3D（重新整理沒有用）。請把瀏覽器完全結束再打開：電腦按 ⌘Q（Mac）或關掉所有 Chrome 視窗，手機把 App 完全滑掉；還是不行就確認瀏覽器設定裡的「使用圖形加速」有開，或重開機。菜單一樣可以點。</p>
          <code>{webglReport()}</code>
          <button type="button" onClick={() => window.location.replace(window.location.pathname + '?v=' + Date.now())}><Glyph id="refresh" size={14} className="is-lead" />重新載入</button>
        </div>
      )
    }
    return (
      <div className={`crash${this.props.inline ? ' is-inline' : ''}`} role="alert">
        <b>{this.props.inline ? '3D 畫面出錯了' : '畫面出錯了'}</b>
        <p>請把這段截圖傳給開發者：</p>
        <code>{String(error.message || error)}</code>
        {where && <code className="crash-where">{where}</code>}
        <small>{navigator.userAgent}</small>
        <button type="button" onClick={() => window.location.replace(window.location.pathname + '?v=' + Date.now())}>
          <Glyph id="refresh" size={14} className="is-lead" />重新載入
        </button>
      </div>
    )
  }
}
