// (item 2035) The files the tests open, their names letter for letter, as GitHub's Linux has it: Windows opens kabutoStand.glb for
// `kabutostand.glb` as well, so a test passed on the owner's machine and stopped the site's deploy on GitHub (12-28). A name that's right
// but for its capitals is no file here either, and the error says what it's called. Taken in before every test file (vitest.config.ts).
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

type Open = (at: unknown, ...rest: unknown[]) => unknown
const HERE = process.cwd(), ROOT = fs.realpathSync.native(HERE), real = fs.realpathSync.native, known = new Map<string, string | null>()

/** what the file (or folder) in this project is really called, where that differs from `at` in its capitals only; else null */
const calledOtherwise = (at: unknown): string | null => {
  const full = at instanceof URL ? (at.protocol === 'file:' ? fileURLToPath(at) : '') : typeof at === 'string' ? path.resolve(at) : ''
  const name = full && path.relative(HERE, full)
  if (!name || name.startsWith('..') || path.isAbsolute(name) || name.includes('node_modules')) return null
  let is = known.get(name)
  if (is === undefined) {
    try { is = path.relative(ROOT, real(full)) } catch { is = name /* (not there at all: the call itself says so) */ }
    if (is === name || is.toLowerCase() !== name.toLowerCase()) is = null
    known.set(name, is)
  }
  return is
}
const missing = (at: unknown, is: string) => Object.assign(new Error(`ENOENT: ${String(at)}: on the disk it's called ${is.replaceAll('\\', '/')} (GitHub's Linux tells capitals apart)`), { code: 'ENOENT' })

const calls = fs as unknown as Record<string, Open>, later = fs.promises as unknown as Record<string, Open>
for (const k of ['readFileSync', 'readdirSync', 'statSync', 'openSync']) {
  const own = calls[k]
  calls[k] = Object.assign((at: unknown, ...rest: unknown[]) => { const is = calledOtherwise(at); if (is) throw missing(at, is); return own(at, ...rest) }, own)
}
const there = calls.existsSync
calls.existsSync = (at) => !calledOtherwise(at) && there(at)
const read = later.readFile
later.readFile = async (at, ...rest) => { const is = calledOtherwise(at); if (is) throw missing(at, is); return read(at, ...rest) }
syncBuiltinESMExports()
