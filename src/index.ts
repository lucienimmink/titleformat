/**
 * foobar2000 title formatting, for naming files: the syntax of foobar2000's
 * File Operations, which fooyin's scripting follows. A pattern that works
 * there gives the same path here.
 */

/** The details of a file, by tag name. Names are matched without case. */
export type Fields = Record<string, string | number | null | undefined>;

/** The default patterns: one for tracks, one for an album in one file. */
export const DEFAULT_SCHEME = {
  tracks:
    '%album artist%/%album artist% - %album%/%album artist% - %album% - $ifgreater(%totaldiscs%,1,%discnumber%.,)$num(%tracknumber%,2) - %title%',
  singleFile: '%album artist%/%album artist% - %album%/%album artist% - %album%',
} as const;

/* ---------------------------------------------------------------------
   Parsing
   --------------------------------------------------------------------- */

type Node =
  | { kind: 'text'; value: string }
  | { kind: 'field'; name: string }
  | { kind: 'section'; body: Node[] }
  | { kind: 'call'; name: string; args: Node[][] };

/** A pattern, parsed once, to format many files. */
export interface Pattern {
  readonly source: string;
  readonly nodes: Node[];
  /** Every problem found: unknown functions and fields, brackets that do not close. */
  readonly problems: string[];
}

/** Functions and how many arguments each takes. */
const FUNCTIONS: Record<string, [min: number, max: number]> = {
  num: [2, 2],
  pad: [2, 3],
  pad_right: [2, 3],
  if: [2, 3],
  if2: [2, 2],
  if3: [2, Infinity],
  ifequal: [4, 4],
  ifgreater: [4, 4],
  greater: [2, 2],
  and: [1, Infinity],
  or: [1, Infinity],
  not: [1, 1],
  left: [2, 2],
  cut: [2, 2],
  right: [2, 2],
  trim: [1, 1],
  replace: [3, Infinity],
  lower: [1, 1],
  upper: [1, 1],
  caps: [1, 1],
  caps2: [1, 1],
  year: [1, 1],
  stripprefix: [1, Infinity],
  swapprefix: [1, Infinity],
  directory: [1, 2],
  ext: [1, 1],
};

/** The fields a naming pattern may use. Others are reported as problems. */
export const KNOWN_FIELDS = [
  'album artist',
  'albumartist',
  'artist',
  'album',
  'title',
  'date',
  'year',
  'genre',
  'composer',
  'performer',
  'comment',
  'tracknumber',
  'totaltracks',
  'discnumber',
  'disc',
  'totaldiscs',
  'codec',
  'bitrate',
  'samplerate',
  'channels',
  'filename',
  'musicbrainz_albumid',
  'musicbrainz_artistid',
  'musicbrainz_albumartistid',
  'musicbrainz_trackid',
  'musicbrainz_releasetrackid',
  'catalognumber',
  'label',
  'isrc',
] as const;

class Parser {
  private index = 0;
  readonly problems: string[] = [];

  private readonly source: string;

  constructor(source: string) {
    this.source = source;
  }

  parse(): Node[] {
    const nodes = this.sequence(new Set());
    if (this.index < this.source.length) {
      // a stray `]`, `,` or `)`: kept as text, as foobar2000 does
      this.problems.push(
        `Unexpected “${this.source[this.index]}” at ${this.index + 1}`,
      );
      return [...nodes, { kind: 'text', value: this.source.slice(this.index) }];
    }
    return nodes;
  }

  private sequence(stop: Set<string>): Node[] {
    const nodes: Node[] = [];
    let text = '';
    const flush = () => {
      if (text) nodes.push({ kind: 'text', value: text });
      text = '';
    };
    while (this.index < this.source.length) {
      const char = this.source[this.index];
      if (stop.has(char)) break;
      if (char === "'") {
        const end = this.source.indexOf("'", this.index + 1);
        if (end === -1) {
          this.problems.push(`A quote at ${this.index + 1} does not close`);
          text += this.source.slice(this.index + 1);
          this.index = this.source.length;
          break;
        }
        // '' is a single quote
        text += end === this.index + 1 ? "'" : this.source.slice(this.index + 1, end);
        this.index = end + 1;
      } else if (char === '%') {
        const end = this.source.indexOf('%', this.index + 1);
        if (end === -1) {
          this.problems.push(`A field at ${this.index + 1} does not close`);
          text += this.source.slice(this.index);
          this.index = this.source.length;
          break;
        }
        flush();
        const name = this.source.slice(this.index + 1, end).toLowerCase();
        if (!(KNOWN_FIELDS as readonly string[]).includes(name)) {
          this.problems.push(`Unknown field %${name}%`);
        }
        nodes.push({ kind: 'field', name });
        this.index = end + 1;
      } else if (char === '[') {
        flush();
        const start = this.index;
        this.index++;
        const body = this.sequence(new Set([']']));
        if (this.source[this.index] !== ']') {
          this.problems.push(`A [ at ${start + 1} does not close`);
        } else {
          this.index++;
        }
        nodes.push({ kind: 'section', body });
      } else if (char === '$') {
        flush();
        nodes.push(this.call());
      } else {
        text += char;
        this.index++;
      }
    }
    flush();
    return nodes;
  }

  private call(): Node {
    const start = this.index;
    this.index++;
    const name = /^[a-z0-9_]*/i.exec(this.source.slice(this.index))![0].toLowerCase();
    this.index += name.length;
    if (this.source[this.index] !== '(') {
      this.problems.push(`$${name} at ${start + 1} has no (`);
      return { kind: 'text', value: `$${name}` };
    }
    this.index++;
    const args: Node[][] = [];
    for (;;) {
      args.push(this.sequence(new Set([',', ')'])));
      const char = this.source[this.index];
      if (char === ',') {
        this.index++;
        continue;
      }
      if (char === ')') this.index++;
      else this.problems.push(`$${name}( at ${start + 1} does not close`);
      break;
    }
    // $f() has no arguments
    if (args.length === 1 && args[0].length === 0) args.pop();
    const arity = FUNCTIONS[name];
    if (!arity) {
      this.problems.push(`Unknown function $${name}`);
    } else if (args.length < arity[0] || args.length > arity[1]) {
      const [min, max] = arity;
      const wanted =
        min === max ? `${min}` : max === Infinity ? `${min} or more` : `${min} to ${max}`;
      this.problems.push(`$${name} takes ${wanted} arguments, not ${args.length}`);
    }
    return { kind: 'call', name, args };
  }
}

/** Parses a pattern. Its problems say what a user should fix. */
export const parse = (source: string): Pattern => {
  const parser = new Parser(source);
  const nodes = parser.parse();
  return { source, nodes, problems: parser.problems };
};

/* ---------------------------------------------------------------------
   Formatting
   --------------------------------------------------------------------- */

interface Value {
  text: string;
  /** foobar2000's truth value: whether a field in it was found. */
  truth: boolean;
}

const NONE: Value = { text: '', truth: false };

/** foobar2000 reads a number from the start of a text: `3/12` is 3. */
const toNumber = (text: string) => {
  const match = /^\s*-?\d+/.exec(text);
  return match ? Number(match[0]) : 0;
};

const value = (fields: Fields, name: string): string | undefined => {
  const wanted = name.toLowerCase();
  for (const [key, raw] of Object.entries(fields)) {
    if (key.toLowerCase() !== wanted) continue;
    if (raw === undefined || raw === null) return undefined;
    const text = String(raw);
    return text === '' ? undefined : text;
  }
  return undefined;
};

const first = (fields: Fields, ...names: string[]) => {
  for (const name of names) {
    const found = value(fields, name);
    if (found !== undefined) return found;
  }
  return undefined;
};

/** A field, with foobar2000's fallbacks. */
const field = (fields: Fields, name: string): string | undefined => {
  switch (name) {
    case 'album artist':
    case 'albumartist':
      return first(fields, 'album artist', 'albumartist', 'artist', 'composer', 'performer');
    case 'artist':
      return first(fields, 'artist', 'album artist', 'albumartist', 'composer', 'performer');
    case 'tracknumber': {
      const found = first(fields, 'tracknumber', 'track');
      return found === undefined ? undefined : String(toNumber(found)).padStart(2, '0');
    }
    case 'discnumber':
    case 'disc': {
      const found = first(fields, 'discnumber', 'disc');
      return found === undefined ? undefined : String(toNumber(found));
    }
    case 'totaltracks': {
      const found = first(fields, 'totaltracks', 'tracktotal');
      if (found !== undefined) return String(toNumber(found));
      // TRCK and TPOS as `3/12`
      const track = /\/(\d+)/.exec(first(fields, 'tracknumber', 'track') ?? '');
      return track?.[1];
    }
    case 'totaldiscs': {
      const found = first(fields, 'totaldiscs', 'disctotal');
      if (found !== undefined) return String(toNumber(found));
      const disc = /\/(\d+)/.exec(first(fields, 'discnumber', 'disc') ?? '');
      return disc?.[1];
    }
    case 'date':
    case 'year':
      return first(fields, 'date', 'year');
    case 'title':
      return first(fields, 'title', 'filename');
    default:
      return value(fields, name);
  }
};

const PREFIXES = ['A', 'The'];

const prefixOf = (text: string, prefixes: string[]) =>
  (prefixes.length ? prefixes : PREFIXES).find(prefix =>
    text.toLowerCase().startsWith(`${prefix.toLowerCase()} `),
  );

const caps = (text: string, lowerRest: boolean) =>
  text.replace(/\S+/g, word => {
    const rest = word.slice(1);
    return word[0].toUpperCase() + (lowerRest ? rest.toLowerCase() : rest);
  });

const pad = (text: string, length: number, char: string, left: boolean) => {
  const filler = (char || ' ')[0];
  return left ? text.padStart(length, filler) : text.padEnd(length, filler);
};

type Evaluate = (nodes: Node[]) => Value;

const call = (name: string, args: Node[][], run: Evaluate): Value => {
  const arg = (index: number) => (args[index] ? run(args[index]) : NONE);
  const text = (index: number) => arg(index).text;
  const number = (index: number) => toNumber(text(index));
  const keep = (result: string, from = arg(0)): Value => ({
    text: result,
    truth: from.truth,
  });
  const truth = (result: boolean): Value => ({ text: result ? '1' : '', truth: result });
  switch (name) {
    case 'num': {
      const from = arg(0);
      const n = toNumber(from.text);
      const digits = String(Math.abs(n)).padStart(number(1), '0');
      return keep(n < 0 ? `-${digits}` : digits, from);
    }
    case 'pad':
      return keep(pad(text(0), number(1), text(2), false));
    case 'pad_right':
      return keep(pad(text(0), number(1), text(2), true));
    case 'if':
      return arg(0).truth ? arg(1) : arg(2);
    case 'if2': {
      const found = arg(0);
      return found.truth ? found : arg(1);
    }
    case 'if3': {
      for (let index = 0; index < args.length - 1; index++) {
        const found = arg(index);
        if (found.truth) return found;
      }
      return arg(args.length - 1);
    }
    case 'ifequal':
      return number(0) === number(1) ? arg(2) : arg(3);
    case 'ifgreater':
      return number(0) > number(1) ? arg(2) : arg(3);
    case 'greater':
      return truth(number(0) > number(1));
    case 'and':
      return truth(args.every((_, index) => arg(index).truth));
    case 'or':
      return truth(args.some((_, index) => arg(index).truth));
    case 'not':
      return truth(!arg(0).truth);
    case 'left':
    case 'cut':
      return keep([...text(0)].slice(0, Math.max(0, number(1))).join(''));
    case 'right': {
      const chars = [...text(0)];
      return keep(chars.slice(Math.max(0, chars.length - number(1))).join(''));
    }
    case 'trim':
      return keep(text(0).trim());
    case 'replace': {
      let result = text(0);
      for (let index = 1; index + 1 < args.length; index += 2) {
        const from = text(index);
        if (from) result = result.split(from).join(text(index + 1));
      }
      return keep(result);
    }
    case 'lower':
      return keep(text(0).toLowerCase());
    case 'upper':
      return keep(text(0).toUpperCase());
    case 'caps':
      return keep(caps(text(0), true));
    case 'caps2':
      return keep(caps(text(0), false));
    case 'year':
      return keep(/\d{4}/.exec(text(0))?.[0] ?? '');
    case 'stripprefix': {
      const from = text(0);
      const prefix = prefixOf(from, args.slice(1).map((_, index) => text(index + 1)));
      return keep(prefix ? from.slice(prefix.length + 1) : from);
    }
    case 'swapprefix': {
      const from = text(0);
      const prefix = prefixOf(from, args.slice(1).map((_, index) => text(index + 1)));
      return keep(
        prefix ? `${from.slice(prefix.length + 1)}, ${from.slice(0, prefix.length)}` : from,
      );
    }
    case 'directory': {
      const parts = text(0).split(/[\\/]/);
      const level = args.length > 1 ? Math.max(1, number(1)) : 1;
      return keep(parts[parts.length - 1 - level] ?? '');
    }
    case 'ext': {
      const name = text(0).split(/[\\/]/).pop() ?? '';
      const dot = name.lastIndexOf('.');
      return keep(dot > 0 ? name.slice(dot + 1) : '');
    }
    default:
      return { text: '', truth: false };
  }
};

/** A placeholder for `/` and `\` written in the pattern, which make folders. */
const SEPARATOR = '\u0000';

/** Marks a missing field's `?`, so only one that is shown counts as missing. */
const MISSING_START = '\u0001';
const MISSING_END = '\u0002';

const evaluate = (
  nodes: Node[],
  fields: Fields,
  options: { path: boolean; missing: string[] },
): Value => {
  const run = (list: Node[], inSection: boolean): Value => {
    let text = '';
    let truth = false;
    for (const node of list) {
      switch (node.kind) {
        case 'text':
          text += options.path ? node.value.replace(/[\\/]/g, SEPARATOR) : node.value;
          break;
        case 'field': {
          const found = field(fields, node.name);
          if (found === undefined) {
            if (!inSection) text += `${MISSING_START}${node.name}${MISSING_END}`;
          } else {
            // a / in a value never makes a folder
            text += options.path ? found.replace(/[\\/]/g, '_') : found;
            truth = true;
          }
          break;
        }
        case 'section': {
          const inner = run(node.body, true);
          if (inner.truth) {
            text += inner.text;
            truth = true;
          }
          break;
        }
        case 'call': {
          const result = call(node.name, node.args, args => run(args, inSection));
          text += result.text;
          truth ||= result.truth;
          break;
        }
      }
    }
    return { text, truth };
  };
  const result = run(nodes, false);
  const text = result.text
    .replace(/\u0001([^\u0001\u0002]*)\u0002/g, (_, name: string) => {
      const missing = name.toLowerCase();
      if (!options.missing.includes(missing)) options.missing.push(missing);
      return '?';
    })
    // what a function cut in two
    .replace(/[\u0001\u0002]/g, '');
  return { ...result, text };
};

const compiled = (pattern: string | Pattern) =>
  typeof pattern === 'string' ? parse(pattern) : pattern;

/** The text a pattern gives for a file. A missing field outside `[ … ]` is `?`. */
export const format = (pattern: string | Pattern, fields: Fields) =>
  evaluate(compiled(pattern).nodes, fields, { path: false, missing: [] }).text;

/* ---------------------------------------------------------------------
   Paths
   --------------------------------------------------------------------- */

/** Names Windows reserves, with or without an extension. */
const RESERVED = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(\..*)?$/i;
/** The longest name of one file or folder, in UTF-8 bytes. */
const MAX_PART_BYTES = 255;

const bytes = (text: string) => new TextEncoder().encode(text).length;

const shorten = (text: string, max: number) => {
  let result = text;
  while (bytes(result) > max) result = [...result].slice(0, -1).join('');
  return result;
};

/** One file or folder name that every file system takes. */
export const safeName = (name: string, max = MAX_PART_BYTES) => {
  let safe = name
    .normalize('NFC')
    .replace(/[<>:"|?*\\/\u0000-\u001f\u007f]/g, '_')
    .trim();
  safe = shorten(safe, max).replace(/[. ]+$/, '');
  if (!safe) return '_';
  if (RESERVED.test(safe)) safe = `${safe}_`;
  return safe;
};

export interface FormattedPath {
  /** Relative, with `/`: folders, then the file's name with its extension. */
  path: string;
  /** The fields that were missing outside `[ … ]`, which gave `_` in the path. */
  missing: string[];
}

/**
 * The path a pattern gives for a file, safe on every file system. `/` and
 * `\` written in the pattern make folders; in a value they do not. The
 * extension is always added: a pattern cannot change it.
 */
export const formatPath = (
  pattern: string | Pattern,
  fields: Fields,
  extension: string,
): FormattedPath => {
  const missing: string[] = [];
  const { text } = evaluate(compiled(pattern).nodes, fields, { path: true, missing });
  const ext = extension.replace(/^\./, '').toLowerCase();
  const parts = text.split(SEPARATOR).map(part => part.trim()).filter(Boolean);
  if (!parts.length) parts.push('_');
  const folders = parts.slice(0, -1).map(part => safeName(part));
  const suffix = ext ? `.${safeName(ext, 16)}` : '';
  const name = safeName(parts[parts.length - 1], MAX_PART_BYTES - bytes(suffix));
  return { path: [...folders, name + suffix].join('/'), missing };
};

/** The same path with ` (2)`, ` (3)` … before the extension. */
export const numbered = (path: string, count: number) => {
  const slash = path.lastIndexOf('/');
  const dot = path.lastIndexOf('.');
  const at = dot > slash + 1 ? dot : path.length;
  return `${path.slice(0, at)} (${count})${path.slice(at)}`;
};
