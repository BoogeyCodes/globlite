import { describe, expect, it } from 'vitest'
import { expandBraces } from '../src/braces.js'

describe('expandBraces', () => {
  it('expands a simple group', () => {
    expect(expandBraces('a.{js,ts}')).toEqual(['a.js', 'a.ts'])
  })

  it('expands multiple groups as a cartesian product', () => {
    expect(expandBraces('{a,b}/{1,2}')).toEqual(['a/1', 'a/2', 'b/1', 'b/2'])
  })

  it('expands nested groups', () => {
    expect(expandBraces('{a,b{c,d}}')).toEqual(['a', 'bc', 'bd'])
  })

  it('leaves a single-option group literal', () => {
    expect(expandBraces('a{b}c')).toEqual(['a{b}c'])
  })

  it('returns the input unchanged when there are no braces', () => {
    expect(expandBraces('src/**/*.ts')).toEqual(['src/**/*.ts'])
  })
})
