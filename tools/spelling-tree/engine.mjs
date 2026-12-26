
import { readFileSync } from "node:fs";

function readJson(filename) {
  return JSON.parse(
    readFileSync(
      new URL(`./data/${filename}`, import.meta.url),
      "utf8"
    )
  );
}

// ========================================
// ORIGINAL DICTIONARY AND PUZZLE BANK
// ========================================

export const LEXICON_VERSION = "0.2";

export const LEXICON = readJson("lexicon.json");

export const EXCLUSIONS = new Set(
  readJson("exclusions.json")
);

export const PUZZLE_BANK = readJson(
  "puzzle-bank.json"
);

export const ACTIVE_LEXICON = new Set(
  LEXICON.filter(
    (word) => !EXCLUSIONS.has(word)
  )
);

// ========================================
// ORIGINAL GAMEPLAY RULES
// ========================================

export function normalizeWord(word) {
  return word.trim().toLowerCase();
}

export function isPangram(word, letters) {
  return [...letters].every(
    (letter) => word.includes(letter)
  );
}

export function isLegalShape(
  word,
  letters,
  center
) {
  return (
    word.length >= 4 &&
    word.includes(center) &&
    [...word].every(
      (letter) => letters.includes(letter)
    )
  );
}

export function scoreWord(word, letters) {
  const basePoints =
    word.length === 4 ? 1 : word.length;

  const bonus =
    isPangram(word, letters) ? 7 : 0;

  return basePoints + bonus;
}

// ========================================
// PUZZLE VALIDATION
// ========================================

export function validatePuzzle(puzzle) {
  const { letters, center } = puzzle;

  if (
    typeof letters !== "string" ||
    !/^[a-z]{7}$/.test(letters) ||
    new Set(letters).size !== 7
  ) {
    throw new Error(
      "A puzzle requires seven distinct letters."
    );
  }

  if (
    typeof center !== "string" ||
    center.length !== 1 ||
    !letters.includes(center)
  ) {
    throw new Error(
      "The root must be one of the seven letters."
    );
  }

  return true;
}

// ========================================
// ANSWER GENERATION
// ========================================

export function buildAnswers(puzzle) {
  validatePuzzle(puzzle);

  return [...ACTIVE_LEXICON]
    .filter((word) =>
      isLegalShape(
        word,
        puzzle.letters,
        puzzle.center
      )
    )
    .sort();
}

// ========================================
// HINT MATRIX
// ========================================

export function buildHintMatrix(answers) {
  const matrix = {};

  for (const word of answers) {
    const initial = word[0];
    const length = word.length;

    matrix[initial] ??= {};

    matrix[initial][length] =
      (matrix[initial][length] ?? 0) + 1;
  }

  return matrix;
}

// ========================================
// COMPLETE PUZZLE ANALYSIS
// ========================================

export function analyzePuzzle(puzzle) {
  const answers = buildAnswers(puzzle);

  const pangrams = answers.filter(
    (word) => isPangram(word, puzzle.letters)
  );

  const maximumScore = answers.reduce(
    (total, word) =>
      total + scoreWord(word, puzzle.letters),
    0
  );

  return {
    answers,
    pangrams,
    totalWords: answers.length,
    totalPangrams: pangrams.length,
    maximumScore,
    geniusScore: Math.ceil(maximumScore * 0.7),
    hintMatrix: buildHintMatrix(answers),
  };
}

// ========================================
// ORIGINAL SEEDED PUZZLE SELECTION
// ========================================

export function getPuzzleFromSeed(seed) {
  const normalizedSeed = Math.max(
    1,
    Math.floor(Number(seed) || 1)
  );

  return PUZZLE_BANK[
    (normalizedSeed - 1) % PUZZLE_BANK.length
  ];
}
