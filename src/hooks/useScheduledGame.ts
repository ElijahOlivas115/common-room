
import { useEffect, useState } from "react";

import {
  getPuzzleDate,
  getWeekStart,
} from "../core/gameCalendar";

import {
  getScheduledPuzzle,
  getAvailablePuzzleDates,
} from "../services/puzzleService";

import {
  loadGameProgress,
} from "../services/gameplayService";

import type {
  Puzzle,
  GameProgress,
} from "../core/gameplayTypes";

interface ScheduledGameState {
  requestKey: string;
  puzzle: Puzzle | null;
  progress: GameProgress | null;
  availableDates: string[];
  loading: boolean;
  error: string | null;
}

export function useScheduledGame(
  gameId: string,
  mode: "daily" | "weekly" = "daily"
) {
  const [selectedDate, setSelectedDate] =
    useState(() =>
      mode === "weekly"
        ? getWeekStart()
        : getPuzzleDate()
    );

  const [attempt, setAttempt] =
    useState(0);

  const requestKey =
    `${gameId}:${mode}:${selectedDate}:${attempt}`;

  const [state, setState] =
    useState<ScheduledGameState>({
      requestKey: "",
      puzzle: null,
      progress: null,
      availableDates: [],
      loading: true,
      error: null,
    });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [puzzle, availableDates] =
          await Promise.all([
            getScheduledPuzzle(
              gameId,
              selectedDate,
              mode
            ),
            getAvailablePuzzleDates(
              gameId,
              mode
            ),
          ]);

        if (cancelled) return;

        const progress = puzzle
          ? await loadGameProgress(puzzle.id)
          : null;

        if (!cancelled) {
          setState({
            requestKey,
            puzzle,
            progress,
            availableDates,
            loading: false,
            error: null,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            requestKey,
            puzzle: null,
            progress: null,
            availableDates: [],
            loading: false,
            error:
              err instanceof Error
                ? err.message
                : "Unable to load this puzzle.",
          });
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [
    gameId,
    mode,
    selectedDate,
    requestKey,
  ]);

  const current =
    state.requestKey === requestKey;

  function reload() {
    setAttempt((previous) => previous + 1);
  }

  return {
    selectedDate,
    setSelectedDate,
    puzzle: current ? state.puzzle : null,
    progress: current ? state.progress : null,
    availableDates: state.availableDates,
    loading: !current || state.loading,
    error: current ? state.error : null,
    reload,
  };
}
