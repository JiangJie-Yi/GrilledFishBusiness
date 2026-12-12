import { describe, expect, it } from 'vitest'
import { skipEmptyCommits, type CommitHook } from '@/app/refreshRoots'

// (item 1570) React Refresh keeps every root it's told of until it sees it unmounted after drawing something: a root that never drew
// anything (drei's <Html> makes one under StrictMode, taken down unseen) isn't told of
type Root = { current: { memoizedState: { element: unknown } | null; alternate: { memoizedState: { element: unknown } | null } | null } }
const root = (now: unknown, before: unknown | 'none'): Root => ({
  current: { memoizedState: { element: now }, alternate: before === 'none' ? null : { memoizedState: { element: before } } },
})

function hookNoting() {
  const seen: Root[] = []
  const hook: CommitHook = { onCommitFiberRoot: (_id, r) => { seen.push(r as Root) } }
  return { hook, seen }
}

describe('commits passed on to React Refresh', () => {
  it('a root that drew nothing before or after the commit is not passed on', () => {
    const { hook, seen } = hookNoting()
    skipEmptyCommits(hook)
    hook.onCommitFiberRoot!(1, root(null, null))
    hook.onCommitFiberRoot!(1, root(null, 'none'))
    expect(seen).toHaveLength(0)
  })
  it('a root mounting, updating and unmounting is passed on every time', () => {
    const { hook, seen } = hookNoting()
    skipEmptyCommits(hook)
    const a = { label: 'a' }, b = { label: 'b' }
    hook.onCommitFiberRoot!(1, root(a, null))
    hook.onCommitFiberRoot!(1, root(b, a))
    hook.onCommitFiberRoot!(1, root(null, b))
    expect(seen).toHaveLength(3)
  })
  it('wrapped again (a hot update of the module), each commit is still passed on once', () => {
    const { hook, seen } = hookNoting()
    skipEmptyCommits(hook)
    skipEmptyCommits(hook)
    hook.onCommitFiberRoot!(1, root({}, null))
    expect(seen).toHaveLength(1)
  })
  it('no hook (no development page, no DevTools): nothing done', () => {
    expect(() => skipEmptyCommits(undefined)).not.toThrow()
    expect(() => skipEmptyCommits({})).not.toThrow()
  })
})
