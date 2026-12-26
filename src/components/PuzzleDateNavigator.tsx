
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
} from "lucide-react";

import {
  formatPuzzleDate,
  getPuzzleDate,
} from "../core/gameCalendar";

import "../styles/gameplay.css";

interface PuzzleDateNavigatorProps {
  selectedDate: string;
  availableDates: string[];
  onDateChange: (date: string) => void;
  disabled?: boolean;
}

export default function PuzzleDateNavigator({
  selectedDate,
  availableDates,
  onDateChange,
  disabled = false,
}: PuzzleDateNavigatorProps) {
  const today = getPuzzleDate();

  const dates = Array.from(
    new Set([
      today,
      ...availableDates,
    ])
  )
    .filter((date) => date <= today)
    .sort();

  const currentIndex =
    dates.indexOf(selectedDate);

  const previousDate =
    currentIndex > 0
      ? dates[currentIndex - 1]
      : undefined;

  const nextDate =
    currentIndex >= 0 &&
    currentIndex < dates.length - 1
      ? dates[currentIndex + 1]
      : undefined;

  return (
    <div className="puzzle-date-navigator">
      <button
        type="button"
        className="date-navigation-button"
        aria-label="Previous puzzle"
        disabled={disabled || !previousDate}
        onClick={() => {
          if (previousDate) {
            onDateChange(previousDate);
          }
        }}
      >
        <ChevronLeft size={24} />
      </button>

      <div className="puzzle-date-label">
        <span className="puzzle-date-heading">
          <CalendarDays size={16} />
          {selectedDate === today
            ? "Today's puzzle"
            : "Past puzzle"}
        </span>

        <strong>
          {formatPuzzleDate(selectedDate)}
        </strong>

        {selectedDate !== today && (
          <button
            type="button"
            className="today-button"
            disabled={disabled}
            onClick={() => onDateChange(today)}
          >
            Return to today
          </button>
        )}
      </div>

      <button
        type="button"
        className="date-navigation-button"
        aria-label="Next puzzle"
        disabled={disabled || !nextDate}
        onClick={() => {
          if (nextDate) {
            onDateChange(nextDate);
          }
        }}
      >
        <ChevronRight size={24} />
      </button>
    </div>
  );
}
