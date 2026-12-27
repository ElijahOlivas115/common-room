
import {
  mkdirSync,
  writeFileSync,
} from "node:fs";

import {
  ACTIVE_LEXICON,
  PUZZLE_BANK,
} from "./engine.mjs";

const CRITERIA = {
  minWords: 35,
  maxWords: 100,
  minPangrams: 1,
  maxPangrams: 5,
  maxAnchorLength: 12,
};

function letterMask(word) {
  let mask = 0;

  for (const letter of word) {
    mask |= 1 << (
      letter.charCodeAt(0) - 97
    );
  }

  return mask;
}

function countBits(mask) {
  let count = 0;

  while (mask !== 0) {
    mask &= mask - 1;
    count++;
  }

  return count;
}

function maskToLetters(mask) {
  let letters = "";

  for (let i = 0; i < 26; i++) {
    if (mask & (1 << i)) {
      letters += String.fromCharCode(
        97 + i
      );
    }
  }

  return letters;
}

// ========================================
// INDEX THE ACTIVE LEXICON
// ========================================

const wordsByMask = new Map();

for (const word of ACTIVE_LEXICON) {
  if (!/^[a-z]{4,}$/.test(word)) {
    continue;
  }

  const mask = letterMask(word);

  if (countBits(mask) > 7) {
    continue;
  }

  if (!wordsByMask.has(mask)) {
    wordsByMask.set(mask, []);
  }

  wordsByMask.get(mask).push(word);
}

console.log(
  `Indexed ${wordsByMask.size} letter groups.`
);

// ========================================
// IDENTIFY SEVEN-LETTER ANCHOR GROUPS
// ========================================

const anchorGroups = [
  ...wordsByMask.entries(),
].filter(([mask, words]) => {
  return (
    countBits(mask) === 7 &&
    words.length >= CRITERIA.minPangrams &&
    words.length <= CRITERIA.maxPangrams &&
    words.some(
      (word) =>
        word.length <=
        CRITERIA.maxAnchorLength
    )
  );
});

console.log(
  `Found ${anchorGroups.length} potential anchor groups.`
);

// ========================================
// AVOID EXISTING LETTER SETS
// ========================================

const existingMasks = new Set(
  PUZZLE_BANK.map(
    (puzzle) => letterMask(puzzle.letters)
  )
);

// ========================================
// GENERATE AND EVALUATE CONFIGURATIONS
// ========================================

const candidates = [];

for (const [mask, pangrams] of anchorGroups) {
  if (existingMasks.has(mask)) {
    continue;
  }

  const letters = maskToLetters(mask);

  const pool = [];

  // Enumerate every nonempty subset
  // of the seven-letter mask.

  for (
    let subset = mask;
    subset > 0;
    subset = (subset - 1) & mask
  ) {
    const words = wordsByMask.get(subset);

    if (words) {
      for (const word of words) {
        pool.push({
          word,
          mask: subset,
        });
      }
    }
  }

  const anchor = [...pangrams].sort(
    (a, b) =>
      a.length - b.length ||
      a.localeCompare(b)
  )[0];

  for (const center of letters) {
    const centerMask = letterMask(center);

    const answers = pool.filter(
      (entry) => entry.mask & centerMask
    );

    if (
      answers.length < CRITERIA.minWords ||
      answers.length > CRITERIA.maxWords
    ) {
      continue;
    }

    const maximumScore = answers.reduce(
      (total, entry) => {
        const base =
          entry.word.length === 4
            ? 1
            : entry.word.length;

        const bonus =
          entry.mask === mask ? 7 : 0;

        return total + base + bonus;
      },
      0
    );

    candidates.push({
      letters,
      center,
      anchor,
      pangrams: [...pangrams].sort(),
      totalWords: answers.length,
      totalPangrams: pangrams.length,
      maximumScore,
      averageWordLength:
        Number(
          (
            answers.reduce(
              (sum, entry) =>
                sum + entry.word.length,
              0
            ) / answers.length
          ).toFixed(2)
        ),
    });
  }
}

// ========================================
// PRELIMINARY SORTING
// ========================================

candidates.sort(
  (a, b) =>
    Math.abs(a.totalWords - 65) -
      Math.abs(b.totalWords - 65) ||
    a.anchor.length - b.anchor.length ||
    a.letters.localeCompare(b.letters) ||
    a.center.localeCompare(b.center)
);

// ========================================
// EXPORT RESULTS
// ========================================

const outputDirectory = new URL(
  "./generated/",
  import.meta.url
);

mkdirSync(outputDirectory, {
  recursive: true,
});

writeFileSync(
  new URL(
    "puzzle-candidates.json",
    outputDirectory
  ),
  JSON.stringify(candidates, null, 2),
  "utf8"
);

const csvHeader = [
  "letters",
  "center",
  "anchor",
  "pangrams",
  "totalWords",
  "totalPangrams",
  "maximumScore",
  "averageWordLength",
].join(",");

const csvRows = candidates.map(
  (candidate) => [
    candidate.letters,
    candidate.center,
    candidate.anchor,
    candidate.pangrams.join("; "),
    candidate.totalWords,
    candidate.totalPangrams,
    candidate.maximumScore,
    candidate.averageWordLength,
  ].join(",")
);

writeFileSync(
  new URL(
    "puzzle-candidates.csv",
    outputDirectory
  ),
  [csvHeader, ...csvRows].join("\n"),
  "utf8"
);

console.log(
  `Generated ${candidates.length} candidate puzzles.`
);

console.log(
  `Distinct new letter sets: ${
    new Set(
      candidates.map((p) => p.letters)
    ).size
  }`
);

console.table(
  candidates.slice(0, 20).map(
    ({
      letters,
      center,
      anchor,
      totalWords,
      totalPangrams,
      maximumScore,
    }) => ({
      letters,
      center,
      anchor,
      totalWords,
      totalPangrams,
      maximumScore,
    })
  )
);

console.log(
  "Candidate JSON and CSV files saved."
);
