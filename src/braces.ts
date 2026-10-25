/**
 * Brace expansion: turn `a.{js,ts}` into `['a.js', 'a.ts']`. Handles multiple and nested groups by
 * expanding the first top-level group and recursing. A group with no top-level comma (e.g. `{a}`) is
 * left as a literal, matching shell behaviour.
 */
export function expandBraces(pattern: string): string[] {
  const group = findFirstGroup(pattern)
  if (!group) return [pattern]

  const { start, end, body } = group
  const options = splitTopLevel(body)
  if (options.length < 2) {
    // Not a real alternation; keep the braces literal and look past them.
    const rest = expandBraces(pattern.slice(end + 1))
    return rest.map((r) => pattern.slice(0, end + 1) + r)
  }

  const prefix = pattern.slice(0, start)
  const suffix = pattern.slice(end + 1)
  const results: string[] = []
  for (const option of options) {
    for (const expanded of expandBraces(prefix + option + suffix)) {
      results.push(expanded)
    }
  }
  return results
}

interface Group {
  start: number
  end: number
  body: string
}

function findFirstGroup(pattern: string): Group | null {
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '\\') {
      i++
      continue
    }
    if (pattern[i] === '{') {
      const end = matchingBrace(pattern, i)
      if (end !== -1) return { start: i, end, body: pattern.slice(i + 1, end) }
    }
  }
  return null
}

function matchingBrace(pattern: string, open: number): number {
  let depth = 0
  for (let i = open; i < pattern.length; i++) {
    if (pattern[i] === '\\') {
      i++
      continue
    }
    if (pattern[i] === '{') depth++
    else if (pattern[i] === '}' && --depth === 0) return i
  }
  return -1
}

function splitTopLevel(body: string): string[] {
  const parts: string[] = []
  let depth = 0
  let current = ''
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]
    if (ch === '\\') {
      current += ch + (body[i + 1] ?? '')
      i++
      continue
    }
    if (ch === '{') depth++
    if (ch === '}') depth--
    if (ch === ',' && depth === 0) {
      parts.push(current)
      current = ''
    } else {
      current += ch
    }
  }
  parts.push(current)
  return parts
}
