
import {
  useEffect,
  useState,
} from "react";

import {
  getFamilyStatistics,
} from "../social/familyStatisticsService";

import type {
  FamilyStatistics,
} from "../social/familyStatisticsService";

interface StatisticsState {
  requestKey: string;
  data: FamilyStatistics | null;
  error: string | null;
}

export function useFamilyStatistics(
  playerId: string | null,
  date: string,
  refreshKey: number
) {
  const requestKey =
    `${playerId}:${date}:${refreshKey}`;

  const [state, setState] =
    useState<StatisticsState>({
      requestKey: "",
      data: null,
      error: null,
    });

  const [attempt, setAttempt] =
    useState(0);

  useEffect(() => {
    if (!playerId) {
      return;
    }

    let cancelled = false;

    async function loadStatistics() {
      try {
        const data =
          await getFamilyStatistics(date);

        if (!cancelled) {
          setState({
            requestKey,
            data,
            error: null,
          });
        }
      } catch {
        if (!cancelled) {
          setState({
            requestKey,
            data: null,
            error:
              "Unable to load family statistics.",
          });
        }
      }
    }

    void loadStatistics();

    function handleFocus() {
      void loadStatistics();
    }

    window.addEventListener(
      "focus",
      handleFocus
    );

    return () => {
      cancelled = true;

      window.removeEventListener(
        "focus",
        handleFocus
      );
    };
  }, [
    playerId,
    date,
    requestKey,
    attempt,
  ]);

  const current =
    state.requestKey === requestKey;

  function reload() {
    setAttempt(
      (previous) => previous + 1
    );
  }

  return {
    data:
      playerId && current
        ? state.data
        : null,

    loading:
      Boolean(playerId) && !current,

    error:
      playerId && current
        ? state.error
        : null,

    reload,
  };
}
