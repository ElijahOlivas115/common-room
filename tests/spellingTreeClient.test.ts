
import {
  describe,
  it,
  expect,
} from "vitest";

import {
  normalizeWord,
  validateWordShape,
  shuffleLetters,
  getOuterLetters,
} from "../src/games/spelling-tree/engine/rules";

import {
  getWordFeedback,
} from "../src/games/spelling-tree/engine/feedback";

const letters = "abcdefg";
const center = "a";

describe("Spelling Tree frontend rules", () => {
  it("normalizes uppercase words", () => {
    expect(
      normalizeWord("  ABCD  ")
    ).toBe("abcd");
  });

  it("accepts a legal word shape", () => {
    expect(
      validateWordShape("abcd", letters, center)
    ).toBeNull();
  });

  it("allows repeated letters", () => {
    expect(
      validateWordShape("aabb", letters, center)
    ).toBeNull();
  });

  it("rejects short words", () => {
    expect(
      validateWordShape("abc", letters, center)
    ).toBe("too_short");
  });

  it("requires the root letter", () => {
    expect(
      validateWordShape("bcde", letters, center)
    ).toBe("missing_center");
  });

  it("rejects unavailable letters", () => {
    expect(
      validateWordShape("abcx", letters, center)
    ).toBe("invalid_letters");
  });

  it("rejects invalid characters", () => {
    expect(
      validateWordShape("a123", letters, center)
    ).toBe("invalid_letters");
  });

  it("rejects excessively long input", () => {
    expect(
      validateWordShape(
        "a".repeat(101),
        letters,
        center
      )
    ).toBe("invalid_letters");
  });

  it("separates the six outer letters", () => {
    expect(
      getOuterLetters(letters, center)
    ).toEqual([
      "b", "c", "d", "e", "f", "g",
    ]);
  });

  it("preserves all letters during shuffling", () => {
    const original =
      getOuterLetters(letters, center);

    const shuffled =
      shuffleLetters(original);

    expect(shuffled).toHaveLength(6);

    expect([...shuffled].sort())
      .toEqual([...original].sort());
  });

  it("does not mutate the original array", () => {
    const original =
      getOuterLetters(letters, center);

    const snapshot = [...original];

    const shuffled =
      shuffleLetters(original);

    expect(original).toEqual(snapshot);
    expect(shuffled).not.toBe(original);
  });
});

describe("Spelling Tree feedback", () => {
  it("reports duplicate discoveries", () => {
    expect(
      getWordFeedback({
        status: "duplicate",
      })
    ).toEqual({
      message: "Already found!",
      tone: "neutral",
    });
  });

  it("reports unrecognized words", () => {
    expect(
      getWordFeedback({
        status: "not_in_dictionary",
      })
    ).toEqual({
      message: "Word not in list",
      tone: "neutral",
    });
  });

  it("celebrates accepted words", () => {
    expect(
      getWordFeedback({
        status: "accepted",
        submissionId: "test-id",
        word: "abcde",
        points: 5,
        isPangram: false,
        score: 5,
        wordsFound: 1,
        pangramsFound: 0,
        completed: false,
      })
    ).toEqual({
      message: "Nice! +5 points",
      tone: "success",
    });
  });

  it("celebrates pangrams separately", () => {
    expect(
      getWordFeedback({
        status: "pangram",
        submissionId: "test-id",
        word: "abcdefg",
        points: 14,
        isPangram: true,
        score: 19,
        wordsFound: 2,
        pangramsFound: 1,
        completed: false,
      })
    ).toEqual({
      message: "Pangram! +14 points",
      tone: "pangram",
    });
  });
});
