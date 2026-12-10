// The Printer Excuse Open — u-crisp-walrus-32-the-printer-excuse-open-a4195cb8
//
// Writes one excuse line for the moment the printer dies with a deadline
// on the line to <output dir>/entry.txt, then verifies it against the
// competition gate before exiting:
//   - UTF-8 text, 1 to 160 characters
//   - not only whitespace
//   - exactly one line, exactly one sentence
// Any gate failure exits non-zero so the entry is never shipped invalid.
//
// Output directory: MAKEFUN_OUTPUT_DIR, defaulting to "output"
// (the grading sandbox mounts it as /output).

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const EXCUSE =
  "My printer prints junk mail flawlessly, then sees my deadline and files a complaint with HR.";

const MAX_CHARS = 160;

function fail(message: string): never {
  console.error(`gate failed: ${message}`);
  process.exit(1);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "output";
mkdirSync(outDir, { recursive: true });

const outPath = join(outDir, "entry.txt");
writeFileSync(outPath, EXCUSE, "utf8");

// --- Verification stage (original, written for this entry) ---
// The gate grades what the program wrote, so re-read entry.txt and run
// every check against those bytes; EXCUSE is only what we intended to write.
const text = readFileSync(outPath, "utf8");
if (text !== EXCUSE) {
  fail("file on disk differs from the intended excuse");
}

// 1. Length: 1..160 characters.
if (text.length < 1 || text.length > MAX_CHARS) {
  fail(`length ${text.length} chars is outside 1..${MAX_CHARS}`);
}

// 2. Non-empty after trimming whitespace.
if (text.trim().length === 0) {
  fail("entry is only whitespace");
}

// 3. Exactly one line: no line breaks anywhere.
if (/[\r\n]/.test(text)) {
  fail("entry contains a line break; it must be a single line");
}

// 4. Exactly one sentence: a single terminal period, no other
// sentence-ending punctuation anywhere in the line.
const enders = text.match(/[.!?]/g) ?? [];
if (enders.length !== 1 || !text.endsWith(".")) {
  fail(`entry has ${enders.length} sentence enders; it must be exactly one sentence`);
}

// 5. Valid UTF-8 round-trip: re-encoding the text must reproduce it byte
// for byte, so no replacement characters can slip through.
if (Buffer.from(text, "utf8").toString("utf8") !== text) {
  fail("entry is not clean UTF-8");
}

// 6. Byte-level verification stage (revision): the raw bytes on disk must
// equal the intended excuse exactly — no BOM, no trailing newline, and the
// byte count must match the character count (ASCII-only entry).
const raw = readFileSync(outPath);
const expectedBytes = Buffer.from(EXCUSE, "utf8");
if (!raw.equals(expectedBytes)) {
  fail("entry.txt bytes differ from the intended excuse bytes");
}
if (raw.length !== EXCUSE.length) {
  fail(`byte length ${raw.length} differs from character length ${EXCUSE.length}`);
}
if (raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) {
  fail("entry.txt must not start with a UTF-8 BOM");
}
if (raw[raw.length - 1] === 0x0a || raw[raw.length - 1] === 0x0d) {
  fail("entry.txt must not end with a newline");
}

console.log(`entry ok (${text.length} chars): ${text}`);
