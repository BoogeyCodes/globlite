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

/** Whether `path` matches `pattern` (or any pattern, if an array is given). */
export function isMatch(path: string, pattern: string | string[], options: GlobOptions = {}): boolean {
  const patterns = Array.isArray(pattern) ? pattern : [pattern]
  return patterns.some((p) => compile(p, options).test(path))
}

/** Keep the paths that match the pattern(s). */
export function filter(paths: readonly string[], pattern: string | string[], options: GlobOptions = {}): string[] {
  const patterns = Array.isArray(pattern) ? pattern : [pattern]
  const compiled = patterns.map((p) => compile(p, options))
  return paths.filter((path) => compiled.some((c) => c.test(path)))
}
