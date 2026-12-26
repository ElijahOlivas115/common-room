
import {
  describe,
  it,
  expect,
} from "vitest";

import {
  shiftDate,
  preparePuzzle,
  buildSchedule,
} from "../tools/spelling-tree/schedule.mjs";

import {
  PUZZLE_BANK,
} from "../tools/spelling-tree/engine.mjs";

describe("Spelling Tree scheduling", () => {
  it("advances dates across years", () => {
    expect(
      shiftDate("2026-12-31", 1)
    ).toBe("2027-01-01");
  });

  it("rejects invalid dates", () => {
    expect(() =>
      shiftDate("2026-02-30", 0)
    ).toThrow();
  });

  it("generates the requested puzzle count", () => {
    expect(
      buildSchedule("2026-12-26", 3)
    ).toHaveLength(3);
  });

  it("assigns consecutive calendar dates", () => {
    const schedule =
      buildSchedule("2026-12-31", 3);

    expect(
      schedule.map(
        (puzzle) => puzzle.puzzleDate
      )
    ).toEqual([
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
  });

  it("assigns unique puzzle keys", () => {
    const schedule =
      buildSchedule("2026-12-26", 14);

    expect(
      new Set(
        schedule.map(
          (puzzle) => puzzle.puzzleKey
        )
      ).size
    ).toBe(14);
  });

  it("does not repeat configurations within a batch", () => {
    const schedule =
      buildSchedule("2026-12-26", 14);

    const signatures = schedule.map(
      (puzzle) =>
        [...puzzle.configuration.letters]
          .sort()
          .join("") +
        ":" +
        puzzle.configuration.center
    );

    expect(
      new Set(signatures).size
    ).toBe(14);
  });

  it("rejects requests beyond the puzzle bank", () => {
    expect(() =>
      buildSchedule("2026-12-26", 15)
    ).toThrow();
  });

  it("supports a starting configuration offset", () => {
    const [puzzle] =
      buildSchedule("2026-12-26", 1, 2);

    expect(
      puzzle.configuration.letters
    ).toBe(PUZZLE_BANK[2].letters);

    expect(
      puzzle.configuration.center
    ).toBe(PUZZLE_BANK[2].center);
  });

  it("keeps answers out of public configuration", () => {
    const puzzle = preparePuzzle(
      PUZZLE_BANK[0],
      "2026-12-26"
    );

    expect(puzzle.configuration)
      .not.toHaveProperty("answers");

    expect(puzzle.configuration)
      .not.toHaveProperty("pangrams");

    expect(puzzle.configuration)
      .not.toHaveProperty("anchor");
  });

  it("matches public and private answer counts", () => {
    const puzzle = preparePuzzle(
      PUZZLE_BANK[0],
      "2026-12-26"
    );

    expect(puzzle.answers.length)
      .toBe(puzzle.configuration.totalWords);
  });

  it("matches public and private maximum scores", () => {
    const puzzle = preparePuzzle(
      PUZZLE_BANK[0],
      "2026-12-26"
    );

    const total = puzzle.answers.reduce(
      (sum, answer) => sum + answer.points,
      0
    );

    expect(total)
      .toBe(puzzle.configuration.maximumScore);
  });

  it("matches public and private pangram counts", () => {
    const puzzle = preparePuzzle(
      PUZZLE_BANK[0],
      "2026-12-26"
    );

    const total = puzzle.answers.filter(
      (answer) => answer.isPangram
    ).length;

    expect(total)
      .toBe(puzzle.configuration.totalPangrams);
  });

  it("produces deterministic schedules", () => {
    expect(
      buildSchedule("2026-12-26", 2)
    ).toEqual(
      buildSchedule("2026-12-26", 2)
    );
  });
});
