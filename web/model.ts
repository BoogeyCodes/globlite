import { compile, expandBraces, isMatch, type GlobOptions } from '../src/index.js'

/** A single path row with the live match verdict. */
export interface PathResult {
  path: string
  matched: boolean
}

/** One parsed pattern, with its compiled RegExp source and any brace expansion. */
export interface CompiledPattern {
  /** The pattern exactly as typed, including a leading `!`. */
  pattern: string
  /** Whether it is a `!` negation. */
  negated: boolean
  /** The source of the RegExp the library compiled, or null if it failed to compile. */
  source: string | null
  /** A compile error message, if the pattern could not be compiled. */
  error: string | null
  /** Brace expansion of the pattern (only when it contains a `{…}` group, else []). */
  expansions: string[]
}

/** The full, DOM-free view model the UI renders. */
export interface ViewModel {
  /** The individual patterns parsed from the input. */
  patterns: string[]
  /** Every path with its matched verdict, in input order. */
  results: PathResult[]
  /** The compiled view of each pattern. */
  compiled: CompiledPattern[]
  /** How many paths matched. */
  matchCount: number
  /** How many paths there were in total. */
  total: number
}

/**
 * Split a pattern input into individual patterns. Patterns may be given one per line
 * or comma-separated (or a mix). A comma inside a `{…}` brace group is NOT a separator,
 * so `a/{ts,tsx}` stays one pattern. Blank entries are dropped.
 */
export function parsePatterns(input: string): string[] {
  const out: string[] = []
  let current = ''
  let depth = 0
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (ch === '\\') {
      current += ch + (input[i + 1] ?? '')
      i++
      continue
    }
    if (ch === '{') depth++
    else if (ch === '}' && depth > 0) depth--
    if ((ch === ',' && depth === 0) || ch === '\n') {
      out.push(current)
      current = ''
      continue
    }
    current += ch
  }
  out.push(current)
  return out.map((p) => p.trim()).filter((p) => p.length > 0)
}

/** Split a paths textarea into individual paths, one per line. Blank lines are dropped. */
export function parsePaths(input: string): string[] {
  return input
    .split('\n')
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
}

/** Build the compiled view (RegExp source + brace expansion) for one pattern. */
function compilePattern(pattern: string, options: GlobOptions): CompiledPattern {
  const negated = pattern.startsWith('!')
  const body = negated ? pattern.slice(1) : pattern
  const expansions = body.includes('{') ? expandBraces(body) : []
  try {
    const { regex } = compile(body, options)
    return { pattern, negated, source: regex.source, error: null, expansions }
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err)
    return { pattern, negated, source: null, error, expansions }
  }
}

/**
 * Produce the full view model for a set of patterns against a list of paths.
 *
 * Matching uses the library's own `isMatch`, so negation (`!`) and multiple patterns behave
 * exactly as the library does. With no patterns typed, nothing matches.
 */
export function buildViewModel(patterns: string[], paths: string[], options: GlobOptions = {}): ViewModel {
  const compiled = patterns.map((p) => compilePattern(p, options))

  const results: PathResult[] = paths.map((path) => {
    let matched = false
    if (patterns.length > 0) {
      try {
        matched = isMatch(path, patterns, options)
      } catch {
        matched = false
      }
    }
    return { path, matched }
  })

  const matchCount = results.reduce((n, r) => (r.matched ? n + 1 : n), 0)

  return {
    patterns,
    results,
    compiled,
    matchCount,
    total: results.length,
  }
}

/** Convenience: parse raw pattern/paths text and build the view model in one call. */
export function buildViewModelFromText(
  patternInput: string,
  pathsInput: string,
  options: GlobOptions = {},
): ViewModel {
  return buildViewModel(parsePatterns(patternInput), parsePaths(pathsInput), options)
}
