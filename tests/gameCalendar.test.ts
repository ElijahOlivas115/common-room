
import {
  describe,
  it,
  expect,
} from "vitest";

import {
  getPuzzleDate,
  shiftPuzzleDate,
  getWeekStart,
  getWeekEnd,
  formatPuzzleDate,
  isFuturePuzzleDate,
} from "../src/core/gameCalendar";

describe("Common Room puzzle calendar", () => {
  it("uses Mountain Time in winter", () => {
    const now = new Date(
      "2026-12-27T06:59:00Z"
    );

    expect(getPuzzleDate(now))
      .toBe("2026-12-26");
  });

  it("changes puzzles at Mountain midnight", () => {
    const now = new Date(
      "2026-12-27T07:00:00Z"
    );

    expect(getPuzzleDate(now))
      .toBe("2026-12-27");
  });

  it("accounts for daylight saving time", () => {
    const now = new Date(
      "2026-07-01T06:00:00Z"
    );

    expect(getPuzzleDate(now))
      .toBe("2026-07-01");
  });

  it("navigates backward across months", () => {
    expect(
      shiftPuzzleDate("2026-12-01", -1)
    ).toBe("2026-11-30");
  });

  it("navigates forward across years", () => {
    expect(
      shiftPuzzleDate("2026-12-31", 1)
    ).toBe("2027-01-01");
  });

  it("handles leap years", () => {
    expect(
      shiftPuzzleDate("2028-02-28", 1)
    ).toBe("2028-02-29");
  });

  it("starts weeks on Monday", () => {
    expect(
      getWeekStart("2026-12-26")
    ).toBe("2026-12-21");
  });

  it("handles Sunday correctly", () => {
    expect(
      getWeekStart("2026-12-27")
    ).toBe("2026-12-21");
  });

  it("ends weeks on Sunday", () => {
    expect(
      getWeekEnd("2026-12-26")
    ).toBe("2026-12-27");
  });

  it("handles weeks spanning years", () => {
    expect(
      getWeekStart("2027-01-01")
    ).toBe("2026-12-28");

    expect(
      getWeekEnd("2027-01-01")
    ).toBe("2027-01-03");
  });

  it("formats dates without timezone shifts", () => {
    expect(
      formatPuzzleDate("2026-12-26")
    ).toBe("Saturday, December 26, 2026");
  });

  it("identifies future puzzle dates", () => {
    const now = new Date(
      "2026-12-26T18:00:00Z"
    );

    expect(
      isFuturePuzzleDate("2026-12-27", now)
    ).toBe(true);

    expect(
      isFuturePuzzleDate("2026-12-26", now)
    ).toBe(false);

    expect(
      isFuturePuzzleDate("2026-12-25", now)
    ).toBe(false);
  });

  it("rejects invalid calendar dates", () => {
    expect(() =>
      shiftPuzzleDate("2026-02-30", 1)
    ).toThrow();
  });
});
