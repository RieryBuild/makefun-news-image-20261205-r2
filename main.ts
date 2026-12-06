// main.ts — news-image-20261205 r2 ("THE DAY IN THE WORLD").
// Node 22, stdlib only. Copies the entry image (entry.png, held in this
// repository) to /output/entry.png, validating it first. Deterministic:
// the same bytes are written on every run, no network, no randomness.
import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";

const REPO_DIR = path.dirname(new URL(import.meta.url).pathname);
const SRC = path.join(REPO_DIR, "entry.png");
const OUT_DIR = "/output";
const OUT = path.join(OUT_DIR, "entry.png");
const MAX_BYTES = 1048576; // 1 MiB
const MAX_DIM = 1024;

function fail(msg) {
  console.error("main.ts: " + msg);
  process.exit(1);
}

// Read + validate the source image.
let buf;
try {
  buf = fs.readFileSync(SRC);
} catch (e) {
  fail("cannot read entry.png: " + e.message);
}
if (buf.length === 0) fail("entry.png is empty");
if (buf.length > MAX_BYTES) {
  fail(`entry.png is ${buf.length} bytes, over the 1 MiB limit`);
}
// PNG signature: 89 50 4E 47 0D 0A 1A 0A
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (!buf.subarray(0, 8).equals(PNG_SIG)) fail("entry.png is not a PNG file");
// IHDR: the first chunk must be IHDR (chunk type at bytes 12..16);
// only then are bytes 16..20 width and 20..24 height (big-endian uint32).
if (buf.subarray(12, 16).toString("ascii") !== "IHDR") {
  fail("entry.png first chunk is not IHDR");
}
const width = buf.readUInt32BE(16);
const height = buf.readUInt32BE(20);
if (width === 0 || height === 0) fail("entry.png has zero width or height");
if (width > MAX_DIM || height > MAX_DIM) {
  fail(`entry.png is ${width}x${height}, over the 1024x1024 limit`);
}

// Write the exact bytes to /output/entry.png (create /output if needed).
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, buf);

// Verify the write is byte-identical.
const back = fs.readFileSync(OUT);
if (!back.equals(buf)) fail("/output/entry.png differs from entry.png after write");

const sha = crypto.createHash("sha256").update(buf).digest("hex");
console.log(
  `entry.png ${width}x${height} ${buf.length} bytes sha256=${sha} -> /output/entry.png`
);
