import { describe, it, expect } from "vitest";

import {
  buildTwoLetterHints,
} from "../tools/spelling-tree/hints.mjs";

describe("Spelling Tree two-letter hints", () => {
  it("counts words sharing a prefix", () => {
    expect(
      buildTwoLetterHints([
        "apple",
        "apply",
        "aptly",
        "alley",
        "alloy",
      ])
    ).toEqual({
      al: 2,
      ap: 3,
    });
  });

  it("normalizes uppercase letters", () => {
    expect(
      buildTwoLetterHints([
        "Apple",
        "APPLE",
        "apply",
      ])
    ).toEqual({
      ap: 3,
    });
  });

  it("returns prefixes in alphabetical order", () => {
    const hints = buildTwoLetterHints([
      "zebra",
      "banana",
      "apple",
    ]);

    expect(Object.keys(hints)).toEqual([
      "ap",
      "ba",
      "ze",
    ]);
  });

  it("accounts for every supplied word", () => {
    const words = [
      "apple",
      "apply",
      "banana",
      "bandana",
      "candy",
      "candle",
    ];

    const hints = buildTwoLetterHints(words);

    const total = Object.values(hints).reduce(
      (sum, count) => sum + count,
      0
    );

    expect(total).toBe(words.length);
  });

  it("handles an empty answer list", () => {
    expect(buildTwoLetterHints([])).toEqual({});
  });
});