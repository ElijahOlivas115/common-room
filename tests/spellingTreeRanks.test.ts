
import {
  describe,
  it,
  expect,
} from "vitest";

import {
  getRank,
  getNextRank,
} from "../src/games/spelling-tree/engine/ranks";

describe("Spelling Tree ranks", () => {
  it("starts at Beginner", () => {
    expect(getRank(0, 300))
      .toBe("Beginner");
  });

  it("handles a zero maximum score", () => {
    expect(getRank(0, 0))
      .toBe("Beginner");
  });

  it("recognizes intermediate ranks", () => {
    expect(getRank(45, 300))
      .toBe("Solid");
  });

  it("does not award Genius prematurely", () => {
    expect(getRank(209, 300))
      .toBe("Amazing");
  });

  it("awards Genius at seventy percent", () => {
    expect(getRank(210, 300))
      .toBe("Genius");
  });

  it("rounds fractional thresholds upward", () => {
    expect(getRank(164, 235))
      .toBe("Amazing");

    expect(getRank(165, 235))
      .toBe("Genius");
  });

  it("awards Master at full score", () => {
    expect(getRank(300, 300))
      .toBe("Master");
  });

  it("calculates points to the next rank", () => {
    expect(getNextRank(42, 300))
      .toEqual({
        name: "Solid",
        threshold: 45,
        pointsRemaining: 3,
      });
  });

  it("returns no next rank after completion", () => {
    expect(getNextRank(300, 300))
      .toBeNull();
  });

  it("handles an unavailable maximum score", () => {
    expect(getNextRank(0, 0))
      .toBeNull();
  });
});
