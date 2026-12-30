# Fields

[← README](../README.md)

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
