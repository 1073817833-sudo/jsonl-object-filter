// JSONL object filter (Node 22, standard library only).
//
// Reads the sole file in /input (<id>.in) and writes /output/<id>.out.
// A line ends at LF (0x0A) and nowhere else: a CR is a byte of its line,
// a last line without LF is still a line, and a file ending in LF has no
// extra line after it. A line is kept iff it parses per RFC 8259 as a
// single JSON value whose top level is an object; kept lines are written
// byte-for-byte as read, each followed by one LF. Everything else
// (arrays, strings, numbers, booleans, null, malformed JSON, blank or
// whitespace-only lines) is dropped. When nothing passes — including an
// empty input file — an empty output file is still written, exit 0.
//
// MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR override the directories, which
// only exists so the public examples can be run locally; the grader sets
// neither and gets /input and /output.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The grader puts exactly one file in /input: <id>.in. The answer is
// /output/<id>.out with the same <id>.
const inputName = readdirSync(inputDir).find((name) => name.endsWith(".in"));
if (inputName === undefined) {
  throw new Error(`no .in file in ${inputDir}`);
}
const outputName = `${inputName.slice(0, -".in".length)}.out`;

const data: Buffer = readFileSync(join(inputDir, inputName));

const LF = 0x0a;
const TAB = 0x09;
const CR = 0x0d;
const SPACE = 0x20;
const OPEN_BRACE = 0x7b; // '{'

// JSON white space is exactly space, tab, CR and LF (RFC 8259 section 2).
// LF never occurs inside a line here, since LF is what ends the line.
function isJsonWhitespace(byte: number): boolean {
  return byte === SPACE || byte === TAB || byte === CR;
}

// Decide whether the line occupying data[start..end) is a JSON object.
// The first non-whitespace byte must be '{' — that one check drops every
// array, string, number, literal, blank line and most malformed lines
// without parsing. For the rest, JSON.parse implements exactly the
// RFC 8259 grammar: it rejects raw control characters and unknown escapes
// in strings, 01 / +1 / 1. / .5 / NaN / Infinity as numbers, form feed or
// no-break space beside the value, and anything trailing the value; it
// accepts duplicate keys, "__proto__" keys, huge exponents such as 1e400
// and lone surrogate escapes such as \ud800. The typeof test then only
// has to separate objects from the other values that start with '{'
// after white space — of which there are none, but the check states the
// rule directly and costs nothing.
function isObjectLine(start: number, end: number): boolean {
  let i = start;
  while (i < end && isJsonWhitespace(data[i])) i++;
  if (i >= end || data[i] !== OPEN_BRACE) return false;
  let value: unknown;
  try {
    value = JSON.parse(data.toString("utf8", start, end));
  } catch {
    return false;
  }
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Collect the kept lines as slices of the original buffer, so the bytes
// written are the bytes read — no decoding, reformatting or re-escaping
// ever touches them. Slices share memory with `data`, so this is cheap
// even for a 20 MB file of 100,000 lines.
const kept: Buffer[] = [];
const lfBuffer = Buffer.from([LF]); // one shared LF, reused for every line
let lineStart = 0;
// indexOf scans for the next LF in native code instead of walking the
// buffer byte by byte in JS, which matters at 20 MB / 100,000 lines.
for (;;) {
  const lf = data.indexOf(LF, lineStart);
  if (lf === -1) break;
  if (isObjectLine(lineStart, lf)) {
    kept.push(data.subarray(lineStart, lf), lfBuffer);
  }
  lineStart = lf + 1;
}
// A last line with no LF after it is a line like any other. When the
// file ends with LF (or is empty) lineStart === data.length and there
// is no further line.
if (lineStart < data.length && isObjectLine(lineStart, data.length)) {
  kept.push(data.subarray(lineStart), lfBuffer);
}

writeFileSync(join(outputDir, outputName), Buffer.concat(kept));
