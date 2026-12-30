
import {
  PUZZLE_BANK,
  LEXICON_VERSION,
  analyzePuzzle,
  scoreWord,
  isPangram,
} from "./engine.mjs";

import { buildTwoLetterHints } from "./hints.mjs";

// ========================================
// CALENDAR UTILITIES
// ========================================

export function shiftDate(date, days) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(
      "Date must use YYYY-MM-DD format."
    );
  }

  const parsed = new Date(
    `${date}T00:00:00.000Z`
  );

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  ) {
    throw new Error("Invalid calendar date.");
  }

  if (!Number.isInteger(days)) {
    throw new Error("Days must be an integer.");
  }

  parsed.setUTCDate(
    parsed.getUTCDate() + days
  );

  return parsed.toISOString().slice(0, 10);
}

// ========================================
// PREPARE A SINGLE PUZZLE
// ========================================

export function preparePuzzle(puzzle, date) {
  shiftDate(date, 0);

  const analysis = analyzePuzzle(puzzle);

  if (analysis.totalPangrams === 0) {
    throw new Error(
      "Cannot publish a puzzle without a pangram."
    );
  }

  return {
    gameId: "spelling-tree",
    puzzleKey: `daily-${date}`,
    mode: "daily",
    puzzleDate: date,
    schemaVersion: 1,

    configuration: {
      letters: puzzle.letters,
      center: puzzle.center,
      totalWords: analysis.totalWords,
      totalPangrams: analysis.totalPangrams,
      maximumScore: analysis.maximumScore,
      geniusScore: analysis.geniusScore,
      hintMatrix: analysis.hintMatrix,
      twoLetterHints: buildTwoLetterHints(
        analysis.answers
      ),
      lexiconVersion: LEXICON_VERSION,
    },

    answers: analysis.answers.map(
      (word) => ({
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
    ),
  };
}

// ========================================
// PREPARE A PUBLICATION BATCH
// ========================================

export function buildSchedule(
  startDate,
  count,
  startIndex = 0
) {
  shiftDate(startDate, 0);

  if (
    !Number.isInteger(count) ||
    count < 1
  ) {
    throw new Error(
      "Puzzle count must be a positive integer."
    );
  }

  if (
    !Number.isInteger(startIndex) ||
    startIndex < 0
  ) {
    throw new Error(
      "Invalid starting puzzle index."
    );
  }

  if (
    startIndex + count >
    PUZZLE_BANK.length
  ) {
    throw new Error(
      "Not enough unused puzzle configurations."
    );
  }

  return Array.from(
    { length: count },
    (_, index) =>
      preparePuzzle(
        PUZZLE_BANK[startIndex + index],
        shiftDate(startDate, index)
      )
  );
}
