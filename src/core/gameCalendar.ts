
import { APP_CONFIG } from "./config";

// Return a calendar date in the application's
// designated timezone, formatted as YYYY-MM-DD.
export function getPuzzleDate(
  now: Date = new Date()
): string {
  const formatter = new Intl.DateTimeFormat(
    "en-US",
    {
      timeZone: APP_CONFIG.timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }
  );

  const parts = formatter.formatToParts(now);

  const year = parts.find(
    (part) => part.type === "year"
  )?.value;

  const month = parts.find(
    (part) => part.type === "month"
  )?.value;

  const day = parts.find(
    (part) => part.type === "day"
  )?.value;

  return `${year}-${month}-${day}`;
}

// Parse a calendar date without allowing
// the device's local timezone to affect it.
function parseCalendarDate(
  date: string
): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("Invalid calendar date.");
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

  return parsed;
}

// Move forward or backward by calendar days.
export function shiftPuzzleDate(
  date: string,
  days: number
): string {
  if (!Number.isInteger(days)) {
    throw new Error("Days must be an integer.");
  }

  const parsed = parseCalendarDate(date);

  parsed.setUTCDate(
    parsed.getUTCDate() + days
  );

  return parsed.toISOString().slice(0, 10);
}

// Return the Monday beginning a given week.
export function getWeekStart(
  date: string = getPuzzleDate()
): string {
  const parsed = parseCalendarDate(date);

  const weekday = parsed.getUTCDay();

  const daysSinceMonday =
    (weekday + 6) % 7;

  return shiftPuzzleDate(
    date,
    -daysSinceMonday
  );
}

// Return the Sunday ending a given week.
export function getWeekEnd(
  date: string = getPuzzleDate()
): string {
  return shiftPuzzleDate(
    getWeekStart(date),
    6
  );
}

// Produce a human-readable calendar date.
export function formatPuzzleDate(
  date: string
): string {
  const parsed = parseCalendarDate(date);

  return new Intl.DateTimeFormat(
    "en-US",
    {
      timeZone: "UTC",
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }
  ).format(parsed);
}

// Prevent navigation to future puzzles.
export function isFuturePuzzleDate(
  date: string,
  now: Date = new Date()
): boolean {
  parseCalendarDate(date);

  return date > getPuzzleDate(now);
}
