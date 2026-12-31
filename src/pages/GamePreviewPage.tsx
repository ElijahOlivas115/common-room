
import { LoaderCircle } from "lucide-react";

import Card from "../components/Card";

import PuzzleDateNavigator
  from "../components/PuzzleDateNavigator";

import {
  useScheduledGame,
} from "../hooks/useScheduledGame";

import SpellingTreeGame
  from "../games/spelling-tree/SpellingTreeGame";

import type {
  SpellingTreeConfiguration,
} from "../games/spelling-tree/types";

import type {
  FoundWord,
} from "../games/spelling-tree/components/FoundWords";

interface GamePreviewPageProps {
  gameId: string;
  selectedDate: string;
  onDateChange: (date: string) => void;
}

export default function GamePreviewPage({
  gameId,
  selectedDate,
  onDateChange,
}: GamePreviewPageProps) {
  const game = useScheduledGame(
    gameId,
    selectedDate
  );

  return (
    <>
      <PuzzleDateNavigator
        selectedDate={selectedDate}
        availableDates={game.availableDates}
        onDateChange={onDateChange}
        disabled={game.loading}
      />

      {game.loading ? (
        <Card>
          <div
            className="gameplay-status"
            role="status"
          >
            <LoaderCircle
              size={28}
              className="spinner"
            />
            <p>Loading your puzzle...</p>
          </div>
        </Card>
      ) : game.error ? (
        <Card>
          <div className="gameplay-status">
            <p className="auth-error" role="alert">
              {game.error}
            </p>

            <button
              className="primary-button"
              onClick={game.reload}
            >
              Try again
            </button>
          </div>
        </Card>
      ) : !game.puzzle || !game.progress ? (
        <Card>
          <div className="gameplay-status">
            <h3>No puzzle available</h3>
            <p>
              A puzzle has not been published
              for this date yet.
            </p>
          </div>
        </Card>
      ) : gameId === "spelling-tree" ? (
        <SpellingTreeGame
          key={game.progress.session.id}
          configuration={
            game.puzzle.configuration as unknown as
              SpellingTreeConfiguration
          }
          sessionId={game.progress.session.id}
          initialWords={
            game.progress.submissions.map(
              (submission): FoundWord => {
                const payload =
                  submission.payload as {
                    word?: string;
                    isPangram?: boolean;
                  };

                return {
                  word: payload.word ?? "",
                  points: submission.points,
                  isPangram:
                    payload.isPangram === true,
                };
              }
            )
          }
        />
      ) : (
        <Card>
          <p>This game is coming soon.</p>
        </Card>
      )}
    </>
  );
}
