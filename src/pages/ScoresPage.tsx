
import { Trophy } from "lucide-react";
import Card from "../components/Card";
import type { Player, PlayerStats } from "../core/types";

interface ScoresPageProps {
  players: Player[];
  stats: PlayerStats[];
  currentPlayerId: string;
}

export default function ScoresPage({
  players,
  stats,
  currentPlayerId,
}: ScoresPageProps) {
  const rankedStats = [...stats].sort(
    (a, b) => b.score - a.score
  );

  const personalStats = stats.find(
    (entry) => entry.playerId === currentPlayerId
  );

  return (
    <div className="page">
      <header className="page-heading">
        <h1>Scores</h1>
        <p>A little friendly competition.</p>
      </header>

      <Card title="Today's leaderboard">
        <p className="section-description">Spelling Tree</p>

        <div className="leaderboard">
          {rankedStats.map((entry, index) => {
            const player = players.find(
              (p) => p.id === entry.playerId
            );

            const rank =
              rankedStats.findIndex(
                (item) => item.score === entry.score
              ) + 1;

            return (
              <div
                key={entry.playerId}
                className={`leaderboard-row ${
                  entry.playerId === currentPlayerId
                    ? "current-player"
                    : ""
                }`}
              >
                <span className="rank">
                  {index === 0 ? <Trophy size={20} /> : rank}
                </span>

                <span className="player-name">
                  {player?.displayName ?? "Unknown"}
                </span>

                <strong>{entry.score} pts</strong>
              </div>
            );
          })}
        </div>
      </Card>

      {personalStats && (
        <Card title="Your statistics">
          <div className="stat-grid">
            <div className="stat">
              <strong>{personalStats.score}</strong>
              <span>Points</span>
            </div>

            <div className="stat">
              <strong>{personalStats.wordsFound}</strong>
              <span>Words found</span>
            </div>

            <div className="stat">
              <strong>{personalStats.pangrams}</strong>
              <span>Pangrams</span>
            </div>

            <div className="stat">
              <strong>{personalStats.exclusiveWords}</strong>
              <span>Exclusive words</span>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
