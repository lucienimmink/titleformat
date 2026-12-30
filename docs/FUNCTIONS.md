# Functions

[← README](../README.md)

- [Text](#text)
- [Numbers and dates](#numbers-and-dates)
- [Conditions](#conditions)
- [Paths](#paths)

The examples use the field values from the [table of fields](FIELDS.md), with `The Beatles` as
the artist where a prefix is needed. Arguments in `[ ]` are optional; `…` means
more may follow.

## Text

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

## Numbers and dates

| Function | Gives | Example | Result |
| --- | --- | --- | --- |
| `$num(number,n)` | the number with zeros in front, to `n` digits | `$num(%tracknumber%,3)` | `006` |
| `$pad(text,n[,char])` | the text filled up at the end to `n` characters, with spaces or `char` | `$pad(%codec%,6,-)` | `FLAC--` |
| `$pad_right(text,n[,char])` | the same, filled up at the start | `$pad_right(%codec%,6,-)` | `--FLAC` |
| `$year(date)` | the year of a date | `$year(%date%)` | `1979` |

## Conditions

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

## Paths

These work on a path in a field, here `%filename%` with the value
`Music/Pink Floyd/06.flac`.

| Function | Gives | Example | Result |
| --- | --- | --- | --- |
| `$directory(path[,n])` | the folder the file is in, or the one `n` levels up | `$directory(%filename%)` | `Pink Floyd` |
| `$ext(path)` | the extension | `$ext(%filename%)` | `flac` |

With `formatPath`, slashes in a value become `_` before a function sees them,
so `$directory` is only useful with `format`.
