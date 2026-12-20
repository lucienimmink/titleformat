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
  text, and [functions](#functions) such as `$num` and `$if`. The
  [fields](#fields) and functions are listed below.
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

## Functions

The examples use the field values from the table above, with `The Beatles` as
the artist where a prefix is needed. Arguments in `[ ]` are optional; `…` means
more may follow.

### Text

| Function | Gives | Example | Result |
| --- | --- | --- | --- |
| `$left(text,n)`, `$cut(text,n)` | the first `n` characters | `$left(%album%,3)` | `The` |
| `$right(text,n)` | the last `n` characters | `$right(%album%,4)` | `Wall` |
| `$trim(text)` | the text without spaces around it | `$trim( %album% )` | `The Wall` |
| `$replace(text,from,to,…)` | the text with each `from` replaced by its `to` | `$replace(%album%,The,A)` | `A Wall` |
| `$lower(text)` | lower case | `$lower(%album%)` | `the wall` |
| `$upper(text)` | upper case | `$upper(%album%)` | `THE WALL` |
| `$caps(text)` | a capital for each word, the rest in lower case | `$caps(%codec% file)` | `Flac File` |
| `$caps2(text)` | a capital for each word, the rest unchanged | `$caps2(%codec% file)` | `FLAC File` |
| `$stripprefix(text[,prefix,…])` | the text without its prefix, by default `A` or `The` | `$stripprefix(%artist%)` | `Beatles` |
| `$swapprefix(text[,prefix,…])` | the text with its prefix at the end | `$swapprefix(%artist%)` | `Beatles, The` |

### Numbers and dates

| Function | Gives | Example | Result |
| --- | --- | --- | --- |
| `$num(number,n)` | the number with zeros in front, to `n` digits | `$num(%tracknumber%,3)` | `006` |
| `$pad(text,n[,char])` | the text filled up at the end to `n` characters, with spaces or `char` | `$pad(%codec%,6,-)` | `FLAC--` |
| `$pad_right(text,n[,char])` | the same, filled up at the start | `$pad_right(%codec%,6,-)` | `--FLAC` |
| `$year(date)` | the year of a date | `$year(%date%)` | `1979` |

### Conditions

A condition is true when a field in it has a value. Plain text alone is false.

| Function | Gives | Example | Result |
| --- | --- | --- | --- |
| `$if(condition,then[,else])` | `then` when the condition is true, otherwise `else` | `$if(%date%,dated,undated)` | `dated` |
| `$if2(a,else)` | `a` when it is true, otherwise `else` | `$if2(%genre%,Unknown)` | `Progressive Rock` |
| `$if3(a,b,…,else)` | the first that is true, otherwise the last | `$if3(%label%,%isrc%,None)` | `Harvest` |
| `$ifequal(a,b,then,else)` | `then` when the numbers are equal, otherwise `else` | `$ifequal(%discnumber%,1,first,later)` | `later` |
| `$ifgreater(a,b,then,else)` | `then` when number `a` is greater than `b`, otherwise `else` | `$ifgreater(%totaldiscs%,1,multi,single)` | `multi` |
| `$greater(a,b)` | true when number `a` is greater than `b` | `$if($greater(%totaldiscs%,1),multi,single)` | `multi` |
| `$and(a,…)` | true when all are true | `$if($and(%artist%,%album%),both,no)` | `both` |
| `$or(a,…)` | true when at least one is true | `$if($or(%label%,%isrc%),some,none)` | `some` |
| `$not(a)` | true when `a` is false | `$if($not(%label%),none,%label%)` | `Harvest` |

### Paths

These work on a path in a field, here `%filename%` with the value
`Music/Pink Floyd/06.flac`.

| Function | Gives | Example | Result |
| --- | --- | --- | --- |
| `$directory(path[,n])` | the folder the file is in, or the one `n` levels up | `$directory(%filename%)` | `Pink Floyd` |
| `$ext(path)` | the extension | `$ext(%filename%)` | `flac` |

With `formatPath`, slashes in a value become `_` before a function sees them,
so `$directory` is only useful with `format`.

## Development

```sh
pnpm install
pnpm run validate   # typecheck, tests and build
```

The package ships the compiled `dist/`, so Node can load it from
`node_modules`.
