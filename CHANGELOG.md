# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.2.0]

### Added
- Interactive **playground** app (`web/`, built with Vite): type a glob and watch a list of paths
  match or dim live, with the compiled `RegExp`, the brace expansion, a "N of M match" count, and
  `nocase`/`dot` toggles. The pattern is encoded in the URL (`?p=`) for shareable views.
- DOM-free view model (`web/model.ts`) with its own unit tests, so the playground's verdicts are the
  library's.
- `build:web`, `dev`, `preview` and `typecheck:web` scripts; a multi-stage nginx `Dockerfile`.
- CI now also type-checks and builds the playground on every leg.
- Negation patterns in `isMatch` and `filter`: a pattern beginning with `!` excludes paths that match
  it (e.g. `['**/*.ts', '!**/*.test.ts']`).

## [0.1.0]

### Added
- Glob matcher compiled to RegExp: `*`, `**`, `?`, character classes and `{braces}`.
- `isMatch`, `filter`, `compile`; `dot` and `nocase` options; dual ESM/CJS build.
