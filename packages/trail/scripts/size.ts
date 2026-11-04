import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const output = readFileSync("dist/trail.js");
const gzipBytes = gzipSync(output).byteLength;

console.log(`raw: ${output.byteLength} bytes`);
console.log(`gzip: ${gzipBytes} bytes`);

if (gzipBytes > 2048) process.exit(1);
