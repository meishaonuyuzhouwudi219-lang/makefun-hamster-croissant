import {
  appendFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";

const INPUT_DIR = "/input";
const OUTPUT_DIR = "/output";

let fatalDecoder = null;

function isValidObject(buf, lo, hi) {
  try {
    const str = buf.toString("utf8", lo, hi);
    if (str.indexOf("\uFFFD") !== -1) {
      fatalDecoder ??= new TextDecoder("utf-8", {
        fatal: true,
        ignoreBOM: true,
      });
      fatalDecoder.decode(buf.subarray(lo, hi));
    }
    const value = JSON.parse(str);
    return typeof value === "object" && value !== null && !Array.isArray(value);
  } catch {
    return false;
  }
}

function main() {
  const entries = readdirSync(INPUT_DIR, { withFileTypes: true }).filter(
    (entry) => !entry.isDirectory(),
  );
  const inputEntry =
    entries.find((entry) => entry.name.endsWith(".in")) ?? entries[0];
  if (!inputEntry) {
    throw new Error("No input file found in /input");
  }

  const inputName = inputEntry.name;
  const id = inputName.endsWith(".in") ? inputName.slice(0, -3) : inputName;
  const buf = readFileSync(`${INPUT_DIR}/${inputName}`);
  const len = buf.length;

  mkdirSync(OUTPUT_DIR, { recursive: true });
  const outputPath = `${OUTPUT_DIR}/${id}.out`;

  // Compact kept LF-terminated runs in place within `buf` (`outPos <= runStart` always holds).
  let outPos = 0;
  let runStart = -1;
  let runEnd = 0;
  let needFinalLf = false;

  let start = 0;
  while (start < len) {
    const nl = buf.indexOf(0x0a, start);
    const end = nl === -1 ? len : nl;

    let lo = start;
    while (lo < end) {
      const b = buf[lo];
      if (b > 0x20 || (b !== 0x20 && b !== 0x09 && b !== 0x0d)) break;
      lo++;
    }

    let hi = end;
    while (hi > lo) {
      const b = buf[hi - 1];
      if (b > 0x20 || (b !== 0x20 && b !== 0x09 && b !== 0x0d)) break;
      hi--;
    }

    const kept =
      hi - lo >= 2 &&
      buf[lo] === 0x7b &&
      buf[hi - 1] === 0x7d &&
      isValidObject(buf, lo, hi);

    if (kept) {
      if (nl !== -1) {
        if (runStart === -1) runStart = start;
        runEnd = nl + 1;
      } else {
        const from = runStart === -1 ? start : runStart;
        if (outPos !== from) buf.copyWithin(outPos, from, len);
        outPos += len - from;
        runStart = -1;
        if (outPos < len) {
          buf[outPos++] = 0x0a;
        } else {
          needFinalLf = true;
        }
      }
    } else if (runStart !== -1) {
      if (outPos !== runStart) buf.copyWithin(outPos, runStart, runEnd);
      outPos += runEnd - runStart;
      runStart = -1;
    }

    start = nl === -1 ? len : nl + 1;
  }

  if (runStart !== -1) {
    if (outPos !== runStart) buf.copyWithin(outPos, runStart, runEnd);
    outPos += runEnd - runStart;
  }

  if (needFinalLf) {
    writeFileSync(outputPath, buf);
    appendFileSync(outputPath, "\n");
  } else {
    writeFileSync(outputPath, buf.subarray(0, outPos));
  }
}

main();
