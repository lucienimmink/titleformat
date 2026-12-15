import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_SCHEME,
  format,
  formatPath,
  numbered,
  parse,
  safeName,
} from '../src/index.ts';

/** Fixtures: pattern, fields, and what foobar2000 gives. */
const deliverance = {
  'album artist': 'Opeth',
  artist: 'Opeth',
  album: 'Deliverance',
  title: "Master's Apprentices",
  tracknumber: '3',
  discnumber: '2',
  totaldiscs: '2',
  date: '2002-11-12',
};

describe('the default scheme', () => {
  it('adds the disc only for an album with more discs', () => {
    assert.equal(
      formatPath(DEFAULT_SCHEME.tracks, deliverance, 'flac').path,
      "Opeth/Opeth - Deliverance/Opeth - Deliverance - 2.03 - Master's Apprentices.flac",
    );
    assert.equal(
      formatPath(
        DEFAULT_SCHEME.tracks,
        { artist: 'Opeth', album: 'Blackwater Park', title: 'Bleak', tracknumber: 3, discnumber: 1 },
        '.FLAC',
      ).path,
      'Opeth/Opeth - Blackwater Park/Opeth - Blackwater Park - 03 - Bleak.flac',
    );
  });

  it('reads the disc count of TPOS as 1/2', () => {
    assert.equal(
      format('$ifgreater(%totaldiscs%,1,%discnumber%.,)%tracknumber%', {
        discnumber: '1/2',
        tracknumber: '7/12',
      }),
      '1.07',
    );
  });

  it('names an album in one file without track fields', () => {
    assert.equal(
      formatPath(DEFAULT_SCHEME.singleFile, deliverance, 'cue').path,
      'Opeth/Opeth - Deliverance/Opeth - Deliverance.cue',
    );
  });
});

describe('fields', () => {
  it('fall back as foobar2000 does', () => {
    assert.equal(format('%album artist%', { artist: 'Ulver' }), 'Ulver');
    assert.equal(format('%album artist%', { composer: 'Bach' }), 'Bach');
    assert.equal(format('%ALBUM ARTIST%', { albumartist: 'Various' }), 'Various');
    assert.equal(format('%artist%', { 'album artist': 'Ulver' }), 'Ulver');
    assert.equal(format('%tracknumber%', { tracknumber: 4 }), '04');
    assert.equal(format('%disc%', { discnumber: '02' }), '2');
    assert.equal(format('%title%', { filename: 'untitled' }), 'untitled');
  });

  it('are ? when missing, also in a function, but not in [ … ]', () => {
    assert.equal(format('%album% - %title%', { title: 'Bleak' }), '? - Bleak');
    assert.equal(format('$upper(%album%)', {}), '?');
    assert.equal(format('[%album% - ]%title%', { title: 'Bleak' }), 'Bleak');
    assert.equal(format('[%disc%.]%title%', { disc: 1, title: 'A' }), '1.A');
  });
});

describe('sections', () => {
  it('show when a field in them was found', () => {
    assert.equal(format('[%album% (%date%)]', { album: 'A' }), 'A ()');
    assert.equal(format('[(%date%)]', {}), '');
    assert.equal(format("['('%date%')']", { date: '2001' }), '(2001)');
  });
});

describe('functions', () => {
  const cases: [string, Record<string, string>, string][] = [
    ['$num(%tracknumber%,3)', { tracknumber: '7' }, '007'],
    ['$pad(%title%,6,-)', { title: 'ab' }, 'ab----'],
    ['$pad_right(%title%,4)', { title: 'ab' }, '  ab'],
    ['$if(%date%,yes,no)', { date: '2001' }, 'yes'],
    ['$if(%date%,yes,no)', {}, 'no'],
    ['$if2(%album artist%,Various)', {}, 'Various'],
    ['$if3(%a%,%b%,%c%,none)', {}, 'none'],
    ['$ifequal(%disc%,1,one,more)', { disc: '1' }, 'one'],
    ['$if($greater(%totaldiscs%,1),multi,single)', { totaldiscs: '1' }, 'single'],
    ['$if($and(%album%,%title%),both,)', { album: 'a', title: 'b' }, 'both'],
    ['$if($or(%album%,%title%),one,)', { title: 'b' }, 'one'],
    ['$if($not(%album%),none,)', {}, 'none'],
    ['$left(%album%,4)', { album: 'Blackwater' }, 'Blac'],
    ['$cut(%album%,5)', { album: 'Blackwater' }, 'Black'],
    ['$right(%album%,5)', { album: 'Blackwater' }, 'water'],
    ['$trim(%album%)', { album: '  a b  ' }, 'a b'],
    ['$replace(%album%,a,4,e,3)', { album: 'Leaves eyes' }, 'L34v3s 3y3s'],
    ['$lower(%album%)', { album: 'ABC' }, 'abc'],
    ['$upper(%album%)', { album: 'abc' }, 'ABC'],
    ['$caps(%album%)', { album: 'hELLO wORLD' }, 'Hello World'],
    ['$caps2(%album%)', { album: 'hELLO wORLD' }, 'HELLO WORLD'],
    ['$year(%date%)', { date: '2002-11-12' }, '2002'],
    ['$stripprefix(%artist%)', { artist: 'The Gathering' }, 'Gathering'],
    ['$swapprefix(%artist%)', { artist: 'The Gathering' }, 'Gathering, The'],
    ['$swapprefix(%artist%,Die)', { artist: 'Die Toten Hosen' }, 'Toten Hosen, Die'],
    ['$directory(%path%)', { path: 'C:\\Music\\Opeth\\01.flac' }, 'Opeth'],
    ['$directory(%path%,2)', { path: 'C:\\Music\\Opeth\\01.flac' }, 'Music'],
    ['$ext(%path%)', { path: 'a/b.flac' }, 'flac'],
    ["'%'literal'%' '' %title%", { title: 'x' }, "%literal% ' x"],
  ];
  for (const [pattern, fields, expected] of cases) {
    it(`${pattern} gives ${expected}`, () => {
      assert.equal(format(pattern, fields), expected);
    });
  }
});

describe('paths', () => {
  it('make folders only from / and \\ written in the pattern', () => {
    assert.equal(
      formatPath('%artist%\\%album%/%title%', { artist: 'AC/DC', album: 'a\\b', title: 'T' }, 'mp3')
        .path,
      'AC_DC/a_b/T.mp3',
    );
  });

  it('are safe on every file system', () => {
    assert.equal(safeName('What? <Now>: "x" | y*'), 'What_ _Now__ _x_ _ y_');
    assert.equal(safeName('Ends with dots...  '), 'Ends with dots');
    assert.equal(safeName('CON'), 'CON_');
    assert.equal(safeName('nul.txt'), 'nul.txt_');
    assert.equal(safeName('...'), '_');
    assert.equal(new TextEncoder().encode(safeName('é'.repeat(300))).length <= 255, true);
  });

  it('say which missing fields gave _', () => {
    const result = formatPath(DEFAULT_SCHEME.tracks, { artist: 'X', title: 'T', tracknumber: 1 }, 'mp3');
    assert.equal(result.path, 'X/X - _/X - _ - 01 - T.mp3');
    assert.deepEqual(result.missing, ['album']);
  });

  it('number collisions before the extension', () => {
    assert.equal(numbered('a/b.c/d.flac', 2), 'a/b.c/d (2).flac');
    assert.equal(numbered('a/b.c/noext', 3), 'a/b.c/noext (3)');
  });
});

describe('problems', () => {
  it('lists unknown functions and fields, and brackets that do not close', () => {
    assert.deepEqual(parse(DEFAULT_SCHEME.tracks).problems, []);
    assert.deepEqual(parse('$nope(%title%)').problems, ['Unknown function $nope']);
    assert.deepEqual(parse('%titel%').problems, ['Unknown field %titel%']);
    assert.deepEqual(parse('[%title%').problems, ['A [ at 1 does not close']);
    assert.deepEqual(parse('$num(%title%,2').problems, ['$num( at 1 does not close']);
    assert.deepEqual(parse('$num(1)').problems, ['$num takes 2 arguments, not 1']);
    assert.deepEqual(parse("'open").problems, ['A quote at 1 does not close']);
  });
});
