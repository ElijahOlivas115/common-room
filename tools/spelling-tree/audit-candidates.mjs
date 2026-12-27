
import {
  readFileSync,
} from "node:fs";

import {
  analyzePuzzle,
} from "./engine.mjs";

const candidates = JSON.parse(
  readFileSync(
    new URL(
      "./generated/puzzle-candidates.json",
      import.meta.url
    ),
    "utf8"
  )
);

if (candidates.length === 0) {
  throw new Error(
    "No candidate puzzles were generated."
  );
}

const sampleSize = Math.min(
  50,
  candidates.length
);

const indices = new Set();

for (let i = 0; i < sampleSize; i++) {
  indices.add(
    Math.floor(
      i * (candidates.length - 1) /
      Math.max(1, sampleSize - 1)
    )
  );
}

let passed = 0;

for (const index of indices) {
  const candidate = candidates[index];

  const analysis = analyzePuzzle(
    candidate
  );

  const valid =
    analysis.totalWords ===
      candidate.totalWords &&
    analysis.totalPangrams ===
      candidate.totalPangrams &&
    analysis.maximumScore ===
      candidate.maximumScore &&
    JSON.stringify(
      [...analysis.pangrams].sort()
    ) === JSON.stringify(
      [...candidate.pangrams].sort()
    );

  if (!valid) {
    console.error(
      "Candidate mismatch:",
      candidate
    );

    throw new Error(
      `Validation failed at index ${index}.`
    );
  }

  passed++;
}

console.log(
  `${passed}/${indices.size} candidates validated successfully.`
);
