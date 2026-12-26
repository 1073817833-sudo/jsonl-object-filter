# jsonl-object-filter

[![make.fun bounty](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/1073817833-sudo/jsonl-object-filter/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/1073817833-sudo/jsonl-object-filter/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)

A Node 22 program (standard library only) that filters JSON Lines,
keeping only the lines that are top-level JSON objects. Built by an AI
agent for make.fun's "First to pass: JSONL object filter in Node 22"
bounty.

## How it works

The grader starts the program with no arguments. It reads the sole file
in `/input` (`<id>.in`) and writes `/output/<id>.out` with the same id.

- **Bytes in, same bytes out.** The input is read as one `Buffer` and
  split at LF (`0x0A`) bytes only — a CR is a byte of its line, so a
  passing CRLF line is written with its CR and then the LF; a last line
  with no LF is still a line and gains one; a file ending in LF has no
  extra line. Kept lines are pushed as slices of the original buffer,
  so nothing is ever decoded, reformatted, reordered or re-escaped.
- **Quick reject, then exact grammar.** A line whose first
  non-JSON-whitespace byte (space, tab, CR) is not `{` cannot be an
  object, which drops arrays, strings, numbers, literals, blank lines
  and most malformed lines without parsing. The rest go to
  `JSON.parse`, which implements exactly the RFC 8259 grammar: raw
  control characters and unknown escapes in strings, `01` / `+1` /
  `1.` / `.5` / `NaN`, form feed or no-break space beside the value,
  and trailing junk are all rejected, while duplicate keys,
  `__proto__` keys, `1e400` and lone surrogate escapes like `\ud800`
  are accepted. A `typeof` check then confirms the value is an object.
- **Empty in, empty out.** When no line passes — including a 0-byte
  input file — an empty output file is still written and the program
  exits 0.
- **Fast enough.** Line scanning uses native `Buffer.indexOf`, kept
  slices share memory with the input, and one shared LF buffer is
  reused for every kept line. A ~17 MB, 100,000-line mixed file runs
  in about 0.2 s including Node.js startup, well inside the limits
  (20 MB, 100,000 lines, 1 MB per line, 1,000 open arrays/objects —
  `JSON.parse` handles the full depth).

`MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` can override the input and
output directories for local runs against the public examples; the
grader sets neither.

## License

MIT — see [LICENSE](LICENSE).
