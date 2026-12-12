/*
 * In development only: the React roots that never drew anything, not kept for good (item 1570, the owner's 「打烊後 Draw calls、Geo、Heap
 * 暴增」). drei's <Html> (every label, bubble and floating word over the scene, through scene/interact/Html) draws what it shows in a React
 * root of its own, made in a layout effect and taken down in its cleanup (drei/web/Html.js); under StrictMode a component's effects are run,
 * taken down and run again as it's first mounted, so each <Html> made two roots on its one element, the first taken down before it had drawn
 * anything. Vite's React Refresh notes every root as it commits (refresh-runtime's helpersByRoot) and forgets one only as it sees it unmounted
 * after it had drawn something: the first, never drawn, it kept for good, and with it the element and the 71 listeners React hangs on it.
 * Measured (tests/e2e/_leak1570.mjs, _leak1570b.mjs, outside git): four minutes of business at x2, 770 of them (54,670 listeners); a day's
 * business to closing, 82,096 listeners where a fresh page has 1,852, the page's nodes 7,167 to 1,819. The site never had it (no StrictMode
 * running effects twice there, no Refresh). Here a commit with nothing in the root before it or after it isn't passed on: there's nothing in
 * it for Refresh (or React's DevTools) to keep, to refresh or to show; a root's mounting and its unmounting are passed on as ever.
 */

type Fiber = { memoizedState?: { element?: unknown } | null; alternate?: Fiber | null }
type OnCommit = (id: number, root: { current?: Fiber | null } | null | undefined, ...rest: unknown[]) => unknown
/** the part of React's DevTools hook (window.__REACT_DEVTOOLS_GLOBAL_HOOK__, Refresh's own or the extension's) this wraps */
export type CommitHook = { onCommitFiberRoot?: OnCommit; [BEFORE]?: OnCommit }
/** the hook's own handler as it was before it was first wrapped here (kept on the hook, so a hot update of this file wraps it once) */
const BEFORE: unique symbol = Symbol.for('jgs-commit-before') as never

/** a hook's commits passed on to it but for those of a root with nothing in it before the commit or after it */
export function skipEmptyCommits(hook: CommitHook | null | undefined): void {
  const was = hook?.[BEFORE] ?? hook?.onCommitFiberRoot
  if (!hook || typeof was !== 'function') return
  hook[BEFORE] = was
  hook.onCommitFiberRoot = function (this: CommitHook, id, root, ...rest) {
    const now = root?.current
    if (now && now.memoizedState?.element == null && now.alternate?.memoizedState?.element == null) return
    return was.call(this, id, root, ...rest)
  }
}

if (import.meta.env.DEV && typeof window !== 'undefined') skipEmptyCommits((window as unknown as { __REACT_DEVTOOLS_GLOBAL_HOOK__?: CommitHook }).__REACT_DEVTOOLS_GLOBAL_HOOK__)
