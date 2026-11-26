import { describe, expect, it } from 'vitest'
import {
  buildViewModel,
  buildViewModelFromText,
  parsePaths,
  parsePatterns,
} from '../web/model.js'

const SAMPLE = [
  'src/index.ts',
  'src/app.test.ts',
  'src/util/log.ts',
  'README.md',
  'dist/index.js',
]

describe('parsePatterns', () => {
  it('splits on newlines and commas and trims blanks', () => {
    expect(parsePatterns('*.ts, *.js\n  **/*.md ')).toEqual(['*.ts', '*.js', '**/*.md'])
    expect(parsePatterns('   \n , ')).toEqual([])
  })

  it('does not split on a comma inside a brace group', () => {
    expect(parsePatterns('src/**/*.{ts,tsx}')).toEqual(['src/**/*.{ts,tsx}'])
    expect(parsePatterns('src/**/*.{ts,tsx}, *.md')).toEqual(['src/**/*.{ts,tsx}', '*.md'])
    expect(parsePatterns('{a,b}/{1,2}\n!*.spec.{ts,js}')).toEqual(['{a,b}/{1,2}', '!*.spec.{ts,js}'])
  })
})

describe('parsePaths', () => {
  it('splits on newlines only', () => {
    expect(parsePaths('a/b.ts\n c.ts \n\n')).toEqual(['a/b.ts', 'c.ts'])
  })
})

describe('buildViewModel', () => {
  it('marks each path matched or not and counts the matches', () => {
    const vm = buildViewModel(['src/**/*.ts'], SAMPLE)
    const matched = vm.results.filter((r) => r.matched).map((r) => r.path)
    expect(matched).toEqual(['src/index.ts', 'src/app.test.ts', 'src/util/log.ts'])
    expect(vm.matchCount).toBe(3)
    expect(vm.total).toBe(5)
  })

  it('matches nothing when no pattern is given', () => {
    const vm = buildViewModel([], SAMPLE)
    expect(vm.matchCount).toBe(0)
    expect(vm.results.every((r) => !r.matched)).toBe(true)
  })

  it('honours multiple patterns (union)', () => {
    const vm = buildViewModel(['**/*.md', '**/*.js'], SAMPLE)
    expect(vm.results.filter((r) => r.matched).map((r) => r.path)).toEqual([
      'README.md',
      'dist/index.js',
    ])
    expect(vm.matchCount).toBe(2)
  })

  it('honours ! negation together with a positive pattern', () => {
    const vm = buildViewModel(['src/**/*.ts', '!**/*.test.ts'], SAMPLE)
    expect(vm.results.filter((r) => r.matched).map((r) => r.path)).toEqual([
      'src/index.ts',
      'src/util/log.ts',
    ])
    expect(vm.matchCount).toBe(2)
  })

  it('exposes the compiled RegExp source for each pattern', () => {
    const vm = buildViewModel(['*.ts'], SAMPLE)
    expect(vm.compiled).toHaveLength(1)
    expect(vm.compiled[0].negated).toBe(false)
    expect(vm.compiled[0].error).toBeNull()
    expect(typeof vm.compiled[0].source).toBe('string')
    // The source should be a usable RegExp.
    expect(() => new RegExp(vm.compiled[0].source as string)).not.toThrow()
  })

  it('flags a negated pattern in the compiled view', () => {
    const vm = buildViewModel(['!**/*.test.ts'], SAMPLE)
    expect(vm.compiled[0].negated).toBe(true)
  })

  it('reports brace expansions for a pattern containing a group', () => {
    const vm = buildViewModel(['src/**/*.{ts,tsx}'], SAMPLE)
    expect(vm.compiled[0].expansions).toEqual(['src/**/*.ts', 'src/**/*.tsx'])
  })

  it('leaves expansions empty for a brace-free pattern', () => {
    const vm = buildViewModel(['*.ts'], SAMPLE)
    expect(vm.compiled[0].expansions).toEqual([])
  })

  it('strips the leading ! before expanding braces', () => {
    const vm = buildViewModel(['!*.{test,spec}.ts'], SAMPLE)
    expect(vm.compiled[0].negated).toBe(true)
    expect(vm.compiled[0].expansions).toEqual(['*.test.ts', '*.spec.ts'])
  })

  it('applies the nocase option', () => {
    const paths = ['README.MD', 'notes.md']
    expect(buildViewModel(['*.md'], paths).matchCount).toBe(1)
    expect(buildViewModel(['*.md'], paths, { nocase: true }).matchCount).toBe(2)
  })

  it('applies the dot option', () => {
    const paths = ['.env', 'config.ts']
    expect(buildViewModel(['*'], paths).matchCount).toBe(1)
    expect(buildViewModel(['*'], paths, { dot: true }).matchCount).toBe(2)
  })
})

describe('buildViewModelFromText', () => {
  it('parses raw text for patterns and paths', () => {
    const vm = buildViewModelFromText('*.ts, *.md', 'a.ts\nb.md\nc.js')
    expect(vm.total).toBe(3)
    expect(vm.matchCount).toBe(2)
    expect(vm.patterns).toEqual(['*.ts', '*.md'])
  })
})
