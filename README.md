# globlite

[![CI](https://github.com/BoogeyCodes/globlite/actions/workflows/ci.yml/badge.svg)](https://github.com/BoogeyCodes/globlite/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-success)
![ESM + CJS](https://img.shields.io/badge/module-ESM%20%2B%20CJS-blue)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

A tiny, zero-dependency glob matcher for TypeScript — and an interactive **playground** to see it work.

## Playground

The playground is a single-page app that makes glob matching tangible. Type a pattern, and every path
in the list lights up green when it matches and dims when it does not, live as you type. It also shows
the **RegExp the pattern compiles to** and the **brace expansion** of any `{…}` group, so you can see
exactly what globlite is doing.

![globlite playground](docs/dashboard.png)

What it gives you:

- A **pattern box** (one pattern per line, or comma-separated) and an editable **paths list** seeded
  with a realistic file tree — matches update on every keystroke.
- Multiple patterns and **`!` negation** with the library's own semantics, plus a live
  "N of M paths match" count.
- The **compiled `RegExp`** for each pattern and its **brace expansion**.
- Option toggles for **`nocase`** (case-insensitive) and **`dot`** (match dotfiles) that re-run matching live.
- A dark, teal-accented, phone-friendly UI, with the pattern encoded in the URL (`?p=`) so a configured
  view is shareable.

### Run it

```bash
npm install
npm run dev          # Vite dev server
# or
npm run build:web    # static bundle → dist-web/
npm run preview      # serve the built bundle
```

The matching logic lives in a DOM-free module (`web/model.ts`) that is unit-tested without a browser, so
the playground's verdicts are exactly the library's.

## Library

globlite compiles a glob pattern to a regular expression and matches paths against it — `*`, `**`, `?`,
character classes, brace expansion and `!` negation — in a few hundred lines with no dependencies. It is
not a file-system walker; it matches strings, so it slots in wherever you already have a list of paths.

```ts
import { isMatch, filter } from 'globlite'

isMatch('src/app.ts', 'src/**/*.ts')           // true
isMatch('src/app.test.ts', 'src/**/*.test.ts')  // true
filter(files, '**/*.{js,ts}')                   // keep the JS and TS files
filter(files, ['**/*.ts', '!**/*.test.ts'])     // TS files, excluding tests (! = negate)
```

### Pattern syntax

| Token | Matches |
| --- | --- |
| `*` | any run of characters **within one path segment** (not `/`) |
| `**` | any number of whole path segments, including none (`a/**/b` matches `a/b`) |
| `?` | a single character, except `/` |
| `[abc]`, `[a-z]` | one character from the set or range |
| `[!abc]` | one character **not** in the set |
| `{a,b,c}` | alternation; nested and multiple groups expand as a product |
| `\x` | the literal character `x` |

By default `*`, `?` and `**` do not match a leading dot in a segment, so `*` does not match `.env`;
pass `{ dot: true }` to change that. Pass `{ nocase: true }` for case-insensitive matching.

### API

```ts
import { isMatch, filter, compile, expandBraces } from 'globlite'

// test a single path (pattern may be a string or an array of strings)
isMatch('a.js', '*.js')                       // true
isMatch('a.css', ['*.js', '*.css'])           // true

// keep matching paths (honours ! negation)
filter(['a.ts', 'a.js', 'b.ts'], '*.ts')      // ['a.ts', 'b.ts']
filter(['a.ts', 'a.test.ts'], ['*.ts', '!*.test.ts']) // ['a.ts']

// compile once, test many times — the RegExp is right there
const matcher = compile('src/**/*.ts', { nocase: true })
matcher.test('src/App.TS')                    // true
matcher.regex.source                          // the underlying RegExp source

// expand brace alternations into concrete patterns
expandBraces('a.{js,ts}')                     // ['a.js', 'a.ts']
```

- `compile(pattern, options?)` → `{ regex: RegExp; test(path): boolean }`
- `isMatch(path, pattern | patterns, options?)` → `boolean`
- `filter(paths, pattern | patterns, options?)` → `string[]`
- `expandBraces(pattern)` → `string[]`
- Options: `{ dot?: boolean; nocase?: boolean }`

A pattern beginning with `!` is a negation: a path matching any negation is excluded, even if it also
matches a positive pattern. With only negations, everything not excluded matches.

### How it works

A pattern is first **brace-expanded** (`a.{js,ts}` → `a.js`, `a.ts`), and each result is translated to a
regular-expression source: `*` becomes `[^/]*`, `?` becomes `[^/]`, `**/` becomes `(?:[^/]*\/)*` so it can
span or skip segments, character classes map straight across, and every other character is escaped so it
matches literally. The alternatives are joined into one anchored `RegExp`. Because the output is a plain
regex, matching is fast and the behaviour is inspectable — which is exactly what the playground shows.

## Scripts

```bash
npm test             # vitest — brace expansion, matching, and the playground model
npm run build        # library: ESM + CJS + .d.ts via tsup
npm run build:web    # playground: static bundle via Vite
npm run typecheck    # type-check the library and tests
npm run typecheck:web # type-check the playground
```

CI runs on Linux and Windows across Node 18/20/22: typecheck (lib + web), tests, and both builds.

### Docker

The playground ships with a multi-stage `Dockerfile` (Node build → nginx):

```bash
docker build -t globlite-playground .
docker run -p 8080:80 globlite-playground
```

## Ideas for later

- `extglob` patterns (`+(a|b)`, `!(a)`).
- A `\\`-separator mode for Windows paths.
- Returning match captures.

## License

MIT
