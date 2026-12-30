
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";

import { createHash } from "node:crypto";

import {
  validatePuzzle,
  scoreWord,
  isPangram,
  buildHintMatrix,
} from "./engine.mjs";

import { buildTwoLetterHints } from "./hints.mjs";


// ========================================
// CONFIGURATION
// ========================================

const CONFIG = {
  lexiconVersion: "0.3",
  startDate: "2026-12-28",
  puzzleCount: 365,

  minWords: 35,
  maxWords: 100,
  targetWords: 60,

  maxPangrams: 5,
  minAnchorZipf: 3.0,
  maxAnchorLength: 12,

  recentWindow: 7,
};

const DATA_DIR = new URL(
  "./data/",
  import.meta.url
);

const OUTPUT_DIR = new URL(
  "./generated/",
  import.meta.url
);

mkdirSync(
  OUTPUT_DIR,
  { recursive: true }
);


// ========================================
// FILE UTILITIES
// ========================================

function readJson(directory, filename) {
  return JSON.parse(
    readFileSync(
      new URL(filename, directory),
      "utf8"
    )
  );
}

function writeJson(filename, data) {
  writeFileSync(
    new URL(filename, OUTPUT_DIR),
    JSON.stringify(data, null, 2),
    "utf8"
  );
}


// ========================================
// LOAD FINAL LEXICAL DATA
// ========================================

const lexicon = readJson(
  DATA_DIR,
  `curated-lexicon-${CONFIG.lexiconVersion}.json`
);

const metadata = readJson(
  DATA_DIR,
  `lexicon-metadata-${CONFIG.lexiconVersion}.json`
);

const decisions = readJson(
  DATA_DIR,
  `manual-decisions-${CONFIG.lexiconVersion}.json`
);

const profiles = readJson(
  OUTPUT_DIR,
  "adjusted-lexical-profiles.json"
);

const reviewPuzzles = readJson(
  OUTPUT_DIR,
  "review-puzzles.json"
);

const originalBank = readJson(
  DATA_DIR,
  "puzzle-bank.json"
);

const lexiconSet = new Set(lexicon);

const profileLookup = new Map(
  profiles.map(profile => [
    profile.word,
    profile,
  ])
);

const manuallyAccepted = new Set(
  decisions
    .filter(d => d.decision === "accept")
    .map(d => d.word)
);


// ========================================
// VERIFY LEXICON INTEGRITY
// ========================================

const actualHash = createHash("sha256")
  .update([...lexicon].sort().join("\n"))
  .digest("hex");

if (
  actualHash !== metadata.sha256
  || lexicon.length !== metadata.finalWords
  || lexiconSet.size !== lexicon.length
) {
  throw new Error(
    "Curated lexicon integrity check failed."
  );
}

for (const word of lexicon) {
  if (
    !/^[a-z]{4,}$/.test(word)
    || new Set(word).size > 7
    || !profileLookup.has(word)
  ) {
    throw new Error(
      `Invalid curated word: ${word}`
    );
  }
}

for (const decision of decisions) {
  if (
    lexiconSet.has(decision.word)
    !== (decision.decision === "accept")
  ) {
    throw new Error(
      `Manual decision mismatch: ${decision.word}`
    );
  }
}

console.log(
  `Verified lexicon v${CONFIG.lexiconVersion}: `
  + `${lexicon.length.toLocaleString()} words.`
);


// ========================================
// LETTER MASK UTILITIES
// ========================================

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
// INDEX CURATED VOCABULARY
// ========================================

const wordsByMask = new Map();

for (const word of lexicon) {
  const mask = letterMask(word);

  const profile = profileLookup.get(word);

  const entry = {
    word,
    mask,
    length: word.length,
    adjustedZipf: profile.adjustedZipf,
  };

  if (!wordsByMask.has(mask)) {
    wordsByMask.set(mask, []);
  }

  wordsByMask.get(mask).push(entry);
}

const existingMasks = new Set(
  originalBank.map(
    puzzle => letterMask(puzzle.letters)
  )
);


// ========================================
// GENERATE CANDIDATE CONFIGURATIONS
// ========================================

const candidates = [];

for (const [mask, pangrams] of wordsByMask) {
  if (countBits(mask) !== 7) {
    continue;
  }

  if (existingMasks.has(mask)) {
    continue;
  }

  if (
    pangrams.length > CONFIG.maxPangrams
  ) {
    continue;
  }

  const eligibleAnchors = pangrams.filter(
    entry =>
      entry.length <= CONFIG.maxAnchorLength
      && (
        entry.adjustedZipf
          >= CONFIG.minAnchorZipf
        || manuallyAccepted.has(entry.word)
      )
  );

  if (eligibleAnchors.length === 0) {
    continue;
  }

  eligibleAnchors.sort(
    (a, b) =>
      b.adjustedZipf - a.adjustedZipf
      || a.length - b.length
      || a.word.localeCompare(b.word)
  );

  const anchor = eligibleAnchors[0];

  const letters = maskToLetters(mask);

  const pool = [];

  for (
    let subset = mask;
    subset > 0;
    subset = (subset - 1) & mask
  ) {
    const entries = wordsByMask.get(subset);

    if (entries) {
      pool.push(...entries);
    }
  }

  for (const center of letters) {
    const centerMask = letterMask(center);

    const answers = pool.filter(
      entry => entry.mask & centerMask
    );

    const totalWords = answers.length;

    if (
      totalWords < CONFIG.minWords
      || totalWords > CONFIG.maxWords
    ) {
      continue;
    }

    const familiarShare = answers.filter(
      entry => entry.adjustedZipf >= 3.0
    ).length / totalWords;

    const meanZipf = answers.reduce(
      (sum, entry) =>
        sum + entry.adjustedZipf,
      0
    ) / totalWords;

    const quality =
      2.0 * familiarShare
      + 0.35 * Math.min(
        anchor.adjustedZipf,
        5.0
      )
      - 0.015 * Math.abs(
        totalWords - CONFIG.targetWords
      );

    candidates.push({
      letters,
      center,
      mask,
      anchor: anchor.word,
      anchorZipf: anchor.adjustedZipf,
      totalWords,
      totalPangrams: pangrams.length,
      familiarShare,
      meanZipf,
      quality,
      answers: answers
        .map(entry => entry.word)
        .sort(),
    });
  }
}

console.log(
  `Generated ${candidates.length.toLocaleString()} `
  + "final candidate configurations."
);

console.log(
  `Distinct letter sets: ${
    new Set(
      candidates.map(p => p.letters)
    ).size.toLocaleString()
  }`
);


// ========================================
// INDEX CANDIDATES
// ========================================

const candidateLookup = new Map(
  candidates.map(puzzle => [
    `${puzzle.letters}:${puzzle.center}`,
    puzzle,
  ])
);

const selected = [];
const usedMasks = new Set(existingMasks);
const rootCounts = new Map();

function selectPuzzle(puzzle, reviewed) {
  if (usedMasks.has(puzzle.mask)) {
    throw new Error(
      "Attempted to repeat a letter set."
    );
  }

  selected.push({
    ...puzzle,
    manuallyReviewed: reviewed,
  });

  usedMasks.add(puzzle.mask);

  rootCounts.set(
    puzzle.center,
    (rootCounts.get(puzzle.center) ?? 0) + 1
  );
}


// ========================================
// PRIORITIZE MANUALLY REVIEWED PUZZLES
// ========================================

let reviewedRetained = 0;

for (const original of reviewPuzzles) {
  const key =
    `${original.letters}:${original.center}`;

  const updated = candidateLookup.get(key);

  if (!updated) {
    console.log(
      `Reviewed configuration no longer eligible: `
      + key
    );

    continue;
  }

  selectPuzzle(updated, true);
  reviewedRetained++;
}

console.log(
  `Retained ${reviewedRetained} of `
  + `${reviewPuzzles.length} reviewed puzzles.`
);


// ========================================
// GREEDY ANNUAL SCHEDULING
// ========================================

// Include the last existing published puzzle
// when evaluating the first new puzzle.

const previousPublished = originalBank[2];

const historicalContext = previousPublished
  ? [{
      mask: letterMask(
        previousPublished.letters
      ),
      center: previousPublished.center,
    }]
  : [];

function schedulingScore(puzzle, recent) {
  let score = puzzle.quality;

  // Penalize repeated roots across the year.
  score -= 0.025 * (
    rootCounts.get(puzzle.center) ?? 0
  );

  // Penalize similarity to recent puzzles.
  for (let i = 0; i < recent.length; i++) {
    const previous = recent[i];

    const overlap = countBits(
      puzzle.mask & previous.mask
    );

    const distance = i + 1;

    score -= (
      0.12 * overlap
      + 0.12 * Math.max(0, overlap - 4)
    ) / distance;

    if (puzzle.center === previous.center) {
      score -= 0.35 / distance;
    }
  }

  return score;
}

while (
  selected.length < CONFIG.puzzleCount
) {
  const recent = [
    ...historicalContext,
    ...selected,
  ]
    .slice(-CONFIG.recentWindow)
    .reverse();

  let best = null;
  let bestScore = -Infinity;

  for (const puzzle of candidates) {
    if (usedMasks.has(puzzle.mask)) {
      continue;
    }

    const score = schedulingScore(
      puzzle,
      recent
    );

    if (
      score > bestScore
      || (
        score === bestScore
        && best !== null
        && `${puzzle.letters}:${puzzle.center}`
          < `${best.letters}:${best.center}`
      )
    ) {
      best = puzzle;
      bestScore = score;
    }
  }

  if (!best) {
    throw new Error(
      "Insufficient eligible letter sets."
    );
  }

  selectPuzzle(best, false);

  if (selected.length % 50 === 0) {
    console.log(
      `Scheduled ${selected.length} / `
      + `${CONFIG.puzzleCount} puzzles.`
    );
  }
}


// ========================================
// CONSTRUCT PUBLIC AND PRIVATE RECORDS
// ========================================

function shiftDate(date, days) {
  const result = new Date(
    `${date}T00:00:00Z`
  );

  result.setUTCDate(
    result.getUTCDate() + days
  );

  return result.toISOString().slice(0, 10);
}

const schedule = selected.map(
  (puzzle, index) => {
    validatePuzzle(puzzle);

    const date = shiftDate(
      CONFIG.startDate,
      index
    );

    const answers = puzzle.answers.map(
      word => ({
        word,
        points: scoreWord(
          word,
          puzzle.letters
        ),
        isPangram: isPangram(
          word,
          puzzle.letters
        ),
      })
    );

    const maximumScore = answers.reduce(
      (sum, answer) =>
        sum + answer.points,
      0
    );

    return {
      gameId: "spelling-tree",
      puzzleKey: `daily-${date}`,
      mode: "daily",
      puzzleDate: date,
      schemaVersion: 1,

      configuration: {
        letters: puzzle.letters,
        center: puzzle.center,

        totalWords: answers.length,

        totalPangrams: answers.filter(
          answer => answer.isPangram
        ).length,

        maximumScore,

        geniusScore: Math.ceil(
          maximumScore * 0.7
        ),

        hintMatrix: buildHintMatrix(
          puzzle.answers
        ),

        twoLetterHints: buildTwoLetterHints(
          puzzle.answers
        ),

        lexiconVersion:
          CONFIG.lexiconVersion,
      },

      answers,

      // Developer-only information.
      // Never published as configuration.
      curation: {
        anchor: puzzle.anchor,
        anchorZipf: puzzle.anchorZipf,
        familiarShare: puzzle.familiarShare,
        meanZipf: puzzle.meanZipf,
        manuallyReviewed:
          puzzle.manuallyReviewed,
      },
    };
  }
);


// ========================================
// CALCULATE SCHEDULE STATISTICS
// ========================================

const answerCounts = schedule.map(
  p => p.configuration.totalWords
);

const totalAnswers = answerCounts.reduce(
  (sum, count) => sum + count,
  0
);

const overlaps = [];

for (let i = 1; i < selected.length; i++) {
  overlaps.push(
    countBits(
      selected[i].mask
      & selected[i - 1].mask
    )
  );
}

const summary = {
  lexiconVersion: CONFIG.lexiconVersion,
  lexiconHash: actualHash,

  candidateConfigurations:
    candidates.length,

  distinctCandidateSets: new Set(
    candidates.map(p => p.letters)
  ).size,

  scheduledPuzzles: schedule.length,

  reviewedPuzzlesRetained:
    reviewedRetained,

  firstDate: schedule[0].puzzleDate,

  lastDate:
    schedule.at(-1).puzzleDate,

  totalPrivateAnswers: totalAnswers,

  minimumAnswers:
    Math.min(...answerCounts),

  maximumAnswers:
    Math.max(...answerCounts),

  meanAnswers:
    totalAnswers / schedule.length,

  meanFamiliarShare:
    selected.reduce(
      (sum, p) => sum + p.familiarShare,
      0
    ) / selected.length,

  distinctRoots: rootCounts.size,

  meanConsecutiveOverlap:
    overlaps.reduce(
      (sum, value) => sum + value,
      0
    ) / overlaps.length,

  maximumConsecutiveOverlap:
    Math.max(...overlaps),

  rootDistribution:
    Object.fromEntries(
      [...rootCounts.entries()].sort()
    ),
};


// ========================================
// EXPORT ANNUAL BANK
// ========================================

writeJson(
  "annual-bank-0.3.json",
  schedule
);

writeJson(
  "annual-bank-summary-0.3.json",
  summary
);

console.log("\nANNUAL BANK SUMMARY");
console.log("=".repeat(55));

console.log(
  JSON.stringify(summary, null, 2)
);

console.log(
  "\nAnnual puzzle bank generated successfully."
);

console.log(
  "No database changes have been made."
);
