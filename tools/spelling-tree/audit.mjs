
import {
  LEXICON,
  EXCLUSIONS,
  ACTIVE_LEXICON,
  PUZZLE_BANK,
  analyzePuzzle,
} from "./engine.mjs";

console.log("\nSPELLING TREE — LEXICON AUDIT\n");

console.log("Original words:", LEXICON.length);

console.log(
  "Unique original words:",
  new Set(LEXICON).size
);

console.log(
  "Exclusion entries:",
  EXCLUSIONS.size
);

console.log(
  "Active dictionary:",
  ACTIVE_LEXICON.size
);

console.log(
  "Puzzle configurations:",
  PUZZLE_BANK.length
);

console.log(
  "Unique anchors:",
  new Set(
    PUZZLE_BANK.map(
      (puzzle) => puzzle.anchor
    )
  ).size
);

console.log("\nPUZZLE BANK AUDIT\n");

const results = PUZZLE_BANK.map(
  (puzzle, index) => {
    const analysis = analyzePuzzle(puzzle);

    return {
      puzzle: index + 1,
      words: analysis.totalWords,
      pangrams: analysis.totalPangrams,
      maxScore: analysis.maximumScore,
      genius: analysis.geniusScore,
      valid: analysis.totalPangrams > 0,
    };
  }
);

console.table(results);

if (results.some((result) => !result.valid)) {
  throw new Error(
    "At least one puzzle has no valid pangram."
  );
}

console.log("\nAll puzzle configurations passed.\n");
