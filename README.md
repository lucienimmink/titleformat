# @addasoft/titleformat

foobar2000 title formatting, for naming music files. A pattern that works in
foobar2000's _File Operations_ gives the same path here.

```ts
import { DEFAULT_SCHEME, formatPath, parse } from '@addasoft/titleformat';

parse('$nope(%title%)').problems; // ['Unknown function $nope']

formatPath(DEFAULT_SCHEME.tracks, {
  'album artist': 'Pink Floyd',
  album: 'The Wall',
  discnumber: 2,
  totaldiscs: 2,
  tracknumber: 6,
  title: 'Comfortably Numb',
}, 'flac');
// { path: 'Pink Floyd/Pink Floyd - The Wall/Pink Floyd - The Wall - 2.06 - Comfortably Numb.flac', missing: [] }
```

## What it does

- `%field%`, `[ … ]` (left out when a field in it is empty), `'literal'`
  text, and these functions: `$num` `$pad` `$pad_right` `$if` `$if2` `$if3`
  `$ifequal` `$ifgreater` `$greater` `$and` `$or` `$not` `$left` `$cut`
  `$right` `$trim` `$replace` `$lower` `$upper` `$caps` `$caps2` `$year`
  `$stripprefix` `$swapprefix` `$directory` `$ext`.
- As in foobar2000, `%album artist%` falls back to the artist, an empty field
  gives `?`, and `%tracknumber%` has two digits.
- `formatPath` makes a safe relative path: a `/` in the pattern makes a
  folder, a slash in a value does not. Characters Windows does not allow
  become `_`, and each part is at most 255 bytes. `missing` lists the fields
  that were empty.
- `parse` lists every problem of a pattern, to show them while it is typed.

## Development

```sh
pnpm install
pnpm run validate   # typecheck, tests and build
```

The package ships the compiled `dist/`, so Node can load it from
`node_modules`.
