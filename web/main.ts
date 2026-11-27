import type { GlobOptions } from '../src/index.js'
import { buildViewModel, parsePaths, parsePatterns, type ViewModel } from './model.js'

const DEFAULT_PATTERN = 'src/**/*.{ts,tsx}'

const DEFAULT_PATHS = [
  'src/index.ts',
  'src/app.tsx',
  'src/components/Button.tsx',
  'src/components/Button.test.tsx',
  'src/util/log.ts',
  'src/util/log.test.ts',
  'src/styles/app.css',
  'src/.eslintrc.json',
  'public/favicon.ico',
  'public/robots.txt',
  'tests/e2e/login.spec.ts',
  'docs/guide.md',
  'README.md',
  'package.json',
  '.github/workflows/ci.yml',
  'dist/index.js',
  'dist/index.d.ts',
].join('\n')

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing #${id}`)
  return el as T
}

const patternEl = $<HTMLTextAreaElement>('pattern')
const pathsEl = $<HTMLTextAreaElement>('paths')
const nocaseEl = $<HTMLInputElement>('opt-nocase')
const dotEl = $<HTMLInputElement>('opt-dot')
const resultsEl = $<HTMLUListElement>('results')
const compiledEl = $<HTMLDivElement>('compiled')
const summaryEl = $<HTMLElement>('summary')

/** Read the initial state from the URL (`?p=`, `?paths=`, `?nocase=`, `?dot=`). */
function readInitialState(): void {
  const params = new URLSearchParams(location.search)
  patternEl.value = params.get('p') ?? DEFAULT_PATTERN
  patternEl.value = patternEl.value.replace(/\|/g, '\n') // allow | as a pattern separator in the URL
  const paths = params.get('paths')
  pathsEl.value = paths ? paths.replace(/\|/g, '\n') : DEFAULT_PATHS
  nocaseEl.checked = params.get('nocase') === '1'
  dotEl.checked = params.get('dot') === '1'
}

/** Reflect the current pattern and options into the URL so a view is shareable. */
function syncUrl(): void {
  const params = new URLSearchParams()
  const pattern = patternEl.value.trim()
  if (pattern) params.set('p', pattern.replace(/\n/g, '|'))
  if (nocaseEl.checked) params.set('nocase', '1')
  if (dotEl.checked) params.set('dot', '1')
  const query = params.toString()
  history.replaceState(null, '', query ? `?${query}` : location.pathname)
}

function currentOptions(): GlobOptions {
  return { nocase: nocaseEl.checked, dot: dotEl.checked }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string)
}

function renderResults(vm: ViewModel): void {
  if (vm.results.length === 0) {
    resultsEl.innerHTML = '<li class="empty">Add some paths above to see matches.</li>'
    return
  }
  resultsEl.innerHTML = vm.results
    .map((r) => {
      const cls = r.matched ? 'matched' : 'unmatched'
      const mark = r.matched ? '&#10003;' : ''
      return `<li class="result ${cls}"><span class="mark" aria-hidden="true">${mark}</span><span class="path">${escapeHtml(
        r.path,
      )}</span></li>`
    })
    .join('')
}

function renderCompiled(vm: ViewModel): void {
  if (vm.compiled.length === 0) {
    compiledEl.innerHTML = '<p class="empty">Type a pattern to see the RegExp it compiles to.</p>'
    return
  }
  compiledEl.innerHTML = vm.compiled
    .map((c) => {
      const badge = c.negated ? '<span class="badge neg">negate</span>' : ''
      const regex =
        c.source !== null
          ? `<div class="regex">/${escapeHtml(c.source)}/${currentOptions().nocase ? 'i' : ''}</div>`
          : `<div class="regex error">${escapeHtml(c.error ?? 'could not compile')}</div>`
      const expansions =
        c.expansions.length > 0
          ? `<div class="pc-label">Brace expansion (${c.expansions.length})</div><div class="expansions">${c.expansions
              .map((e) => `<span class="chip">${escapeHtml(e)}</span>`)
              .join('')}</div>`
          : ''
      return `<div class="pattern-card">
        <div class="pc-head">${badge}<span class="pc-name">${escapeHtml(c.pattern)}</span></div>
        <div class="pc-label">Compiled RegExp</div>
        ${regex}
        ${expansions}
      </div>`
    })
    .join('')
}

function render(): void {
  const patterns = parsePatterns(patternEl.value)
  const paths = parsePaths(pathsEl.value)
  const vm = buildViewModel(patterns, paths, currentOptions())

  summaryEl.innerHTML = `<strong>${vm.matchCount}</strong> of ${vm.total} path${vm.total === 1 ? '' : 's'} match`
  renderResults(vm)
  renderCompiled(vm)
}

function update(): void {
  syncUrl()
  render()
}

readInitialState()
render()

for (const el of [patternEl, pathsEl]) {
  el.addEventListener('input', update)
}
for (const el of [nocaseEl, dotEl]) {
  el.addEventListener('change', update)
}
