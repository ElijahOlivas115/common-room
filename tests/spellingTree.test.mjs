
import {
  describe,
  it,
  expect,
} from "vitest";

import {
  LEXICON,
  EXCLUSIONS,
  ACTIVE_LEXICON,
  PUZZLE_BANK,
  normalizeWord,
  isPangram,
  isLegalShape,
  scoreWord,
  validatePuzzle,
  analyzePuzzle,
  getPuzzleFromSeed,
  buildHintMatrix,
} from "../tools/spelling-tree/engine.mjs";

// Synthetic letters used for rule testing.
// These are not published puzzle configurations.

const letters = "abcdefg";
const center = "a";

describe("Spelling Tree dictionary", () => {
  it("preserves the original dictionary", () => {
    expect(LEXICON.length).toBe(89844);
  });

  it("preserves the original exclusions", () => {
    expect(EXCLUSIONS.size).toBe(71);
  });

  it("reproduces the active dictionary", () => {
    expect(ACTIVE_LEXICON.size).toBe(89794);
  });

  it("removes every explicitly excluded word", () => {
    for (const word of EXCLUSIONS) {
      expect(ACTIVE_LEXICON.has(word))
        .toBe(false);
    }
  });
});

describe("Spelling Tree gameplay rules", () => {
  it("normalizes submitted words", () => {
    expect(normalizeWord("  ABCD  "))
      .toBe("abcd");
  });

  it("rejects words shorter than four letters", () => {
    expect(
      isLegalShape("abc", letters, center)
    ).toBe(false);
  });

  it("requires the root letter", () => {
    expect(
      isLegalShape("bcde", letters, center)
    ).toBe(false);
  });

  it("rejects unavailable letters", () => {
    expect(
      isLegalShape("abcx", letters, center)
    ).toBe(false);
  });

  it("allows repeated letters", () => {
    expect(
      isLegalShape("aabb", letters, center)
    ).toBe(true);
  });

  it("awards one point for four letters", () => {
    expect(scoreWord("abcd", letters))
      .toBe(1);
  });

  it("awards one point per letter above four", () => {
    expect(scoreWord("abcde", letters))
      .toBe(5);
  });

  it("recognizes pangrams", () => {
    expect(
      isPangram("abcdefg", letters)
    ).toBe(true);
  });

  it("awards seven bonus points for pangrams", () => {
    expect(
      scoreWord("abcdefg", letters)
    ).toBe(14);
  });

  it("allows pangrams with repeated letters", () => {
    expect(
      scoreWord("aabcdefg", letters)
    ).toBe(15);
  });
});

describe("Spelling Tree puzzle bank", () => {
  it("preserves all fourteen configurations", () => {
    expect(PUZZLE_BANK.length).toBe(14);
  });

  it("rejects duplicate puzzle letters", () => {
    expect(() =>
      validatePuzzle({
        letters: "aabcdef",
        center: "a",
      })
    ).toThrow();
  });

  it("rejects unavailable root letters", () => {
    expect(() =>
      validatePuzzle({
        letters,
        center: "x",
      })
    ).toThrow();
  });

  it("preserves deterministic seed selection", () => {
    expect(getPuzzleFromSeed(1))
      .toEqual(getPuzzleFromSeed(15));
  });

  it("provides a valid pangram for every puzzle", () => {
    for (const puzzle of PUZZLE_BANK) {
      expect(
        analyzePuzzle(puzzle).totalPangrams
      ).toBeGreaterThan(0);
    }
  });

  it("reproduces original answer counts", () => {
    const expected = [
      75, 62, 76, 80, 82, 90, 74,
      14, 60, 51, 76, 63, 76, 85,
    ];

    const actual = PUZZLE_BANK.map(
      (puzzle) =>
        analyzePuzzle(puzzle).totalWords
    );

    expect(actual).toEqual(expected);
  });

  it("reproduces original maximum scores", () => {
    const expected = [
      373, 235, 367, 286, 342, 401, 272,
      85, 248, 188, 325, 246, 310, 366,
    ];

    const actual = PUZZLE_BANK.map(
      (puzzle) =>
        analyzePuzzle(puzzle).maximumScore
    );

    expect(actual).toEqual(expected);
  });

  it("constructs the hint matrix correctly", () => {
    expect(
      buildHintMatrix([
        "abcd",
        "abcde",
        "abccd",
        "bcde",
      ])
    ).toEqual({
      a: { 4: 1, 5: 2 },
      b: { 4: 1 },
    });
  });
});
