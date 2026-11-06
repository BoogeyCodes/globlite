# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- Negation patterns in `isMatch` and `filter`: a pattern beginning with `!` excludes
  paths that match it (e.g. `['**/*.ts', '!**/*.test.ts']`).

## [0.1.0]

### Added
- Glob matcher compiled to RegExp: `*`, `**`, `?`, character classes and `{braces}`.
- `isMatch`, `filter`, `compile`; `dot` and `nocase` options; dual ESM/CJS build.
