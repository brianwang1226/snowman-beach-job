// Snowman on his first beach job: the melting ice cream seller.
// The picture ships beside this file as entry.png (1024x1024, under the
// 1 MiB gate). This program verifies the shipped bytes really are a
// whole square PNG inside the gate, then places them in the output
// directory unchanged, so every run produces identical bytes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const picture = readFileSync(join(here, "entry.png"));

const MAX_BYTES = 1_048_576;
const SIDE = 1024;

function refuse(why: string): never {
  throw new Error(`entry.png refused: ${why}`);
}

if (picture.length === 0 || picture.length > MAX_BYTES) {
  refuse(`${picture.length} bytes is outside 1..${MAX_BYTES}`);
}
// PNG signature, then the IHDR chunk must come first and carry the size.
const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
for (let i = 0; i < signature.length; i++) {
  if (picture[i] !== signature[i]) refuse("missing PNG signature");
}
if (picture.toString("ascii", 12, 16) !== "IHDR") {
  refuse("first chunk is not IHDR");
}
const width = picture.readUInt32BE(16);
const height = picture.readUInt32BE(20);
if (width !== SIDE || height !== SIDE) {
  refuse(`is ${width}x${height}, not ${SIDE}x${SIDE}`);
}
// The file must end with a complete IEND chunk: length 0, type IEND,
// and its fixed CRC, with nothing trailing after it.
const tail = picture.subarray(picture.length - 12);
const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
if (!tail.equals(iend)) refuse("does not end with a whole IEND chunk");

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), picture);
