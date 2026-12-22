import { Fragment, type ReactElement, type ReactNode } from 'react'

/** the SVG attributes React writes in one word and SVG with hyphens (the rest are the same in both: viewBox, gradientUnits) */
const HYPHENED = new Set(['clipPath', 'clipRule', 'fillOpacity', 'fillRule', 'floodColor', 'floodOpacity', 'fontFamily', 'fontSize', 'fontStyle', 'fontWeight', 'letterSpacing',
  'stopColor', 'stopOpacity', 'strokeDasharray', 'strokeDashoffset', 'strokeLinecap', 'strokeLinejoin', 'strokeMiterlimit', 'strokeOpacity', 'strokeWidth', 'textAnchor'])
const esc = (v: unknown) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** a drawing's own SVG text, from its React elements: shapes, groups, and components that only return more of them (no hooks, no styles). What
 * `renderToStaticMarkup` writes, without bringing react-dom's server to the page */
export function svgText(n: ReactNode): string {
  if (n === null || n === undefined || typeof n === 'boolean') return ''
  if (typeof n === 'string' || typeof n === 'number') return esc(n)
  if (Array.isArray(n)) return n.map(svgText).join('')
  const { type, props } = n as ReactElement<Record<string, unknown> & { children?: ReactNode }>
  if (type === Fragment) return svgText(props.children)
  if (typeof type === 'function') return svgText((type as (p: object) => ReactNode)(props))
  if (typeof type !== 'string') throw new Error('svgText: not a plain drawing')
  let s = `<${type}`
  for (const [k, v] of Object.entries(props)) {
    if (k === 'children' || v === null || v === undefined || typeof v === 'boolean') continue
    if (typeof v === 'object' || typeof v === 'function') throw new Error(`svgText: ${k} on <${type}>`)
    s += ` ${HYPHENED.has(k) ? k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`) : k}="${esc(v)}"`
  }
  return `${s}>${svgText(props.children)}</${type}>`
}
