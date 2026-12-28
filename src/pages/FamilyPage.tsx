
import Card from "../components/Card";
import ProgressBar from "../components/ProgressBar";

import type {
  Player,
  PlayerStats,
  FamilyProgress,
} from "../core/types";

interface FamilyPageProps {
  players: Player[];
  stats: PlayerStats[];
  familyProgress: FamilyProgress;
}

export default function FamilyPage({
  players,
  stats,
  familyProgress,
}: FamilyPageProps) {
  return (
    <div className="page">
      <header className="page-heading">
        <h1>Our family</h1>
        <p>Collaborative goals.</p>
      </header>

      <Card title="Today's collective progress">
        <p className="section-description">
          Unique Spelling Tree words discovered by our family.
        </p>

        <ProgressBar
          value={familyProgress.wordsFound}
          maximum={familyProgress.totalWords}
          label="Collective puzzle completion"
        />
      </Card>

      <Card title="Family contributions">
        <div className="family-list">
          {players.map((player) => {
            const playerStats = stats.find(
              (entry) => entry.playerId === player.id
            );

            return (
              <div className="family-row" key={player.id}>
                <div className="avatar">
                  {player.displayName.charAt(0).toUpperCase()}
                </div>

                <div className="family-member-info">
                  <strong>{player.displayName}</strong>
                  <span>
                    {playerStats?.wordsFound ?? 0} words found
                  </span>
                </div>

                <div className="exclusive-count">
                  <strong>{playerStats?.exclusiveWords ?? 0}</strong>
                  <span>Exclusive</span>
                </div>
              </div>
            );
          })}
        </div>

        <p className="muted">
          Exclusive words are words that only one family member
          has discovered so far.
        </p>
      </Card>
    </div>
  );
}
