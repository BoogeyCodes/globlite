import { expandBraces } from './braces.js'

export interface GlobOptions {
  /** Let `*`, `?` and `**` match a leading dot in a path segment. Default: false. */
  dot?: boolean
  /** Case-insensitive matching. Default: false. */
  nocase?: boolean
}

export interface CompiledGlob {
  /** The underlying regular expression. */
  regex: RegExp
  /** Test a path against the pattern. */
  test(path: string): boolean
}

const REGEX_SPECIAL = new Set('.+^$()|'.split(''))

function escape(ch: string): string {
  return REGEX_SPECIAL.has(ch) ? `\\${ch}` : ch
}

/** Translate a single (brace-free) glob into a regular-expression source anchored with ^…$. */
function translate(glob: string, dot: boolean): string {
  let re = '^'
  let i = 0
  let atSegmentStart = true // start of string, or just after a '/'

  const dotGuard = () => (!dot && atSegmentStart ? '(?!\\.)' : '')

  while (i < glob.length) {
    const ch = glob[i]

    if (ch === '\\') {
      re += escape(glob[i + 1] ?? '')
      i += 2
      atSegmentStart = false
      continue
    }

    if (ch === '/') {
      re += '/'
      i++
      atSegmentStart = true
      continue
    }

    if (ch === '*') {
      const doubled = glob[i + 1] === '*'
      if (doubled) {
        const after = glob[i + 2]
        if (atSegmentStart && after === '/') {
          // `**/` — match any number of whole segments, including none.
          re += '(?:[^/]*\\/)*'
          i += 3
          atSegmentStart = true
          continue
        }
        if (atSegmentStart && after === undefined) {
          // trailing `**` — match the rest, crossing separators.
          re += '.*'
          i += 2
          atSegmentStart = false
          continue
        }
        // `**` that is not a standalone segment collapses to a single-segment match.
        re += dotGuard() + '[^/]*'
        i += 2
        atSegmentStart = false
        continue
      }
      re += dotGuard() + '[^/]*'
      i++
      atSegmentStart = false
      continue
    }

    if (ch === '?') {
      re += dotGuard() + '[^/]'
      i++
      atSegmentStart = false
      continue
    }

    if (ch === '[') {
      const cls = readClass(glob, i)
      if (cls) {
        re += cls.source
        i = cls.next
        atSegmentStart = false
        continue
      }
      // Unterminated '[' is a literal bracket.
      re += '\\['
      i++
      atSegmentStart = false
      continue
    }

    re += escape(ch)
    i++
    atSegmentStart = false
  }

  return re + '$'
}

function readClass(glob: string, open: number): { source: string; next: number } | null {
  let j = open + 1
  let negate = false
  if (glob[j] === '!' || glob[j] === '^') {
    negate = true
    j++
  }
  let body = ''
  if (glob[j] === ']') {
    body += '\\]' // a ']' right after '[' is a literal
    j++
  }
  while (j < glob.length && glob[j] !== ']') {
    if (glob[j] === '\\') {
      body += '\\' + (glob[j + 1] ?? '')
      j += 2
    } else {
      body += glob[j]
      j++
    }
  }
  if (j >= glob.length) return null // unterminated
  return { source: `[${negate ? '^' : ''}${body}]`, next: j + 1 }
}

/** Compile a glob pattern (brace expansion included) into a reusable matcher. */
export function compile(pattern: string, options: GlobOptions = {}): CompiledGlob {
  const sources = expandBraces(pattern).map((p) => `(?:${translate(p, options.dot ?? false)})`)
  const regex = new RegExp(sources.join('|'), options.nocase ? 'i' : '')
  return { regex, test: (path: string) => regex.test(path) }
}

function splitPatterns(patterns: readonly string[]): { positive: string[]; negative: string[] } {
  const positive: string[] = []
  const negative: string[] = []
  for (const p of patterns) {
    if (p.startsWith('!')) negative.push(p.slice(1))
    else positive.push(p)
  }
  return { positive, negative }
}

/**
 * Whether `path` matches `pattern` (or any pattern, if an array is given).
 *
 * A pattern beginning with `!` is a negation: a path that matches any negation is excluded,
 * even if it also matches a positive pattern. With only negations, everything not excluded matches.
 */
export function isMatch(path: string, pattern: string | string[], options: GlobOptions = {}): boolean {
  const { positive, negative } = splitPatterns(Array.isArray(pattern) ? pattern : [pattern])
  if (negative.some((p) => compile(p, options).test(path))) return false
  return positive.length === 0 || positive.some((p) => compile(p, options).test(path))
}

/** Keep the paths that match the pattern(s), honouring `!` negations. */
export function filter(paths: readonly string[], pattern: string | string[], options: GlobOptions = {}): string[] {
  const { positive, negative } = splitPatterns(Array.isArray(pattern) ? pattern : [pattern])
  const pos = positive.map((p) => compile(p, options))
  const neg = negative.map((p) => compile(p, options))
  return paths.filter((path) => {
    if (neg.some((c) => c.test(path))) return false
    return pos.length === 0 || pos.some((c) => c.test(path))
  })
}
