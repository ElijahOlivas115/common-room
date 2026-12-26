
import { LoaderCircle } from "lucide-react";

import Card from "../components/Card";

import PuzzleDateNavigator
  from "../components/PuzzleDateNavigator";

import {
  useScheduledGame,
} from "../hooks/useScheduledGame";

interface GamePreviewPageProps {
  gameId: string;
}

export default function GamePreviewPage({
  gameId,
}: GamePreviewPageProps) {
  const game = useScheduledGame(gameId);

  return (
    <>
      <PuzzleDateNavigator
        selectedDate={game.selectedDate}
        availableDates={game.availableDates}
        onDateChange={game.setSelectedDate}
        disabled={game.loading}
      />

      <Card title="Gameplay infrastructure">
        {game.loading ? (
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
        ) : game.error ? (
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
        ) : !game.puzzle || !game.progress ? (
          <div className="gameplay-status">
            <h3>No puzzle available</h3>
            <p>
              A puzzle has not been published
              for this date yet.
            </p>
          </div>
        ) : (
          <dl className="gameplay-details">
            <div>
              <dt>Puzzle ID</dt>
              <dd>{game.puzzle.id}</dd>
            </div>

            <div>
              <dt>Session ID</dt>
              <dd>
                {game.progress.session.id}
              </dd>
            </div>

            <div>
              <dt>Player ID</dt>
              <dd>
                {game.progress.session.playerId}
              </dd>
            </div>

            <div>
              <dt>Session status</dt>
              <dd>
                {game.progress.session.status}
              </dd>
            </div>

            <div>
              <dt>Saved submissions</dt>
              <dd>
                {game.progress.submissions.length}
              </dd>
            </div>

            <div>
              <dt>Current score</dt>
              <dd>
                {game.progress.result?.score ?? 0}
              </dd>
            </div>
          </dl>
        )}
      </Card>
    </>
  );
}
