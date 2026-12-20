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

## Fields

The values come from the fields you pass in; nothing is read from the file.
Names are matched without case. The fallbacks are used in the order given.

| Field | Falls back to | Example |
| --- | --- | --- |
| `%album artist%`, `%albumartist%` | each other, `artist`, `composer`, `performer` | `Pink Floyd` |
| `%artist%` | `album artist`, `albumartist`, `composer`, `performer` | `Pink Floyd` |
| `%album%` | | `The Wall` |
| `%title%` | `filename` | `Comfortably Numb` |
| `%date%`, `%year%` | each other, `date` first | `1979-11-30` |
| `%genre%` | | `Progressive Rock` |
| `%composer%` | | `David Gilmour` |
| `%performer%` | | `Pink Floyd` |
| `%comment%` | | `Remastered` |
| `%tracknumber%` | `track` | `06` |
| `%totaltracks%` | `tracktotal`, the `13` of a track number `6/13` | `13` |
| `%discnumber%`, `%disc%` | each other, `discnumber` first | `2` |
| `%totaldiscs%` | `disctotal`, the `2` of a disc number `1/2` | `2` |
| `%codec%` | | `FLAC` |
| `%bitrate%` | | `912` |
| `%samplerate%` | | `44100` |
| `%channels%` | | `stereo` |
| `%filename%` | | `06 Comfortably Numb` |
| `%label%` | | `Harvest` |
| `%catalognumber%` | | `SHDW 411` |
| `%isrc%` | | `GBN9Y1100088` |
| `%musicbrainz_albumid%` | | a MusicBrainz ID (UUID) |
| `%musicbrainz_artistid%` | | a MusicBrainz ID (UUID) |
| `%musicbrainz_albumartistid%` | | a MusicBrainz ID (UUID) |
| `%musicbrainz_trackid%` | | a MusicBrainz ID (UUID) |
| `%musicbrainz_releasetrackid%` | | a MusicBrainz ID (UUID) |

`%year%` gives the whole date; use `$year(%date%)` for only the year.

```ts
import { format } from '@addasoft/titleformat';

format('%artist% - [$year(%date%) - ]%album%[ \'[\'%codec%\']\'] - %tracknumber% - %title%', {
  artist: 'Pink Floyd',
  album: 'The Wall',
  date: '1979-11-30',
  codec: 'FLAC',
  tracknumber: '6/13',
  title: 'Comfortably Numb',
});
// 'Pink Floyd - 1979 - The Wall [FLAC] - 06 - Comfortably Numb'
```

`parse` reports any other field as a problem, but `format` and `formatPath`
still fill it in when you pass a value for it. `KNOWN_FIELDS` exports the list.

## Development

```sh
pnpm install
pnpm run validate   # typecheck, tests and build
```

The package ships the compiled `dist/`, so Node can load it from
`node_modules`.
