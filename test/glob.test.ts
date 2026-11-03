import { describe, expect, it } from 'vitest'
import { compile, filter, isMatch } from '../src/glob.js'

describe('isMatch', () => {
  it('matches * within a single path segment only', () => {
    expect(isMatch('a.js', '*.js')).toBe(true)
    expect(isMatch('a.ts', '*.js')).toBe(false)
    expect(isMatch('src/a.js', '*.js')).toBe(false) // * does not cross '/'
    expect(isMatch('src/a.js', 'src/*.js')).toBe(true)
  })

  it('matches ? as a single character', () => {
    expect(isMatch('a.js', '?.js')).toBe(true)
    expect(isMatch('ab.js', '?.js')).toBe(false)
    expect(isMatch('a/js', '?/js')).toBe(true)
  })

  it('matches ** across segments, including none', () => {
    expect(isMatch('a.js', '**/*.js')).toBe(true) // zero segments
    expect(isMatch('src/a.js', '**/*.js')).toBe(true)
    expect(isMatch('src/x/y/a.js', '**/*.js')).toBe(true)
    expect(isMatch('src/a.test.ts', 'src/**/*.test.ts')).toBe(true)
    expect(isMatch('src/x/y/a.test.ts', 'src/**/*.test.ts')).toBe(true)
    expect(isMatch('src/a.ts', 'src/**/*.test.ts')).toBe(false)
  })

  it('supports character classes and negation', () => {
    expect(isMatch('cat', '[cb]at')).toBe(true)
    expect(isMatch('bat', '[cb]at')).toBe(true)
    expect(isMatch('rat', '[cb]at')).toBe(false)
    expect(isMatch('cat', '[a-z]at')).toBe(true)
    expect(isMatch('rat', '[!cb]at')).toBe(true)
    expect(isMatch('cat', '[!cb]at')).toBe(false)
  })

  it('supports brace alternation', () => {
    expect(isMatch('a.js', '*.{js,ts}')).toBe(true)
    expect(isMatch('a.ts', '*.{js,ts}')).toBe(true)
    expect(isMatch('a.md', '*.{js,ts}')).toBe(false)
  })

  it('does not match dotfiles unless dot is set', () => {
    expect(isMatch('.env', '*')).toBe(false)
    expect(isMatch('.env', '*', { dot: true })).toBe(true)
    expect(isMatch('src/.hidden', 'src/*')).toBe(false)
    expect(isMatch('.env', '.env')).toBe(true) // explicit leading dot always matches
  })

  it('treats literal special characters literally', () => {
    expect(isMatch('a.b.c', 'a.b.c')).toBe(true)
    expect(isMatch('axbxc', 'a.b.c')).toBe(false) // '.' is literal, not regex any-char
  })

  it('can be case-insensitive', () => {
    expect(isMatch('README.MD', '*.md')).toBe(false)
    expect(isMatch('README.MD', '*.md', { nocase: true })).toBe(true)
  })

  it('accepts an array of patterns', () => {
    expect(isMatch('a.css', ['*.js', '*.css'])).toBe(true)
    expect(isMatch('a.html', ['*.js', '*.css'])).toBe(false)
  })
})

describe('filter', () => {
  it('keeps matching paths', () => {
    const files = ['src/index.ts', 'src/util.ts', 'src/index.test.ts', 'README.md', 'dist/index.js']
    expect(filter(files, 'src/**/*.ts')).toEqual(['src/index.ts', 'src/util.ts', 'src/index.test.ts'])
    expect(filter(files, ['**/*.md', '**/*.js'])).toEqual(['README.md', 'dist/index.js'])
  })
})

describe('compile', () => {
  it('exposes a reusable regex', () => {
    const matcher = compile('src/**/*.ts')
    expect(matcher.test('src/a.ts')).toBe(true)
    expect(matcher.regex).toBeInstanceOf(RegExp)
  })
})

describe('negation patterns', () => {
  it('excludes paths matching a ! pattern', () => {
    const files = ['a.js', 'b.ts', 'c.test.ts', 'd.ts']
    expect(filter(files, ['**/*.ts', '!**/*.test.ts'])).toEqual(['b.ts', 'd.ts'])
  })

  it('with only a negation, keeps everything not excluded', () => {
    expect(filter(['keep.js', 'skip.ts'], '!*.ts')).toEqual(['keep.js'])
  })

  it('isMatch honours negation', () => {
    expect(isMatch('c.test.ts', ['**/*.ts', '!**/*.test.ts'])).toBe(false)
    expect(isMatch('b.ts', ['**/*.ts', '!**/*.test.ts'])).toBe(true)
  })
})
