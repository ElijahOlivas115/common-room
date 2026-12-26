
import { CalendarDays, Users } from "lucide-react";

import Card from "../components/Card";
import GameCard from "../components/GameCard";
import ProgressBar from "../components/ProgressBar";

import { APP_CONFIG } from "../core/config";
import { getAvailableGames } from "../core/gameRegistry";
import type { Player, FamilyProgress } from "../core/types";

interface HomePageProps {
  player: Player;
  familyProgress: FamilyProgress;
  onSelectGame: (gameId: string) => void;
}

export default function HomePage({
  player,
  familyProgress,
  onSelectGame,
}: HomePageProps) {
  const date = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: APP_CONFIG.timezone,
  }).format(new Date());

  return (
    <div className="page">
      <header className="page-heading">
        <p className="eyebrow">{date}</p>
        <h1>Welcome, {player.displayName}!</h1>
        <p>Let's a-go.</p>
      </header>

      <Card>
        <h2 className="section-heading">
          <CalendarDays size={21} />
          Today's games
        </h2>

        <div className="game-list">
          {getAvailableGames().map((game) => (
            <GameCard
              key={game.id}
              game={game}
              onSelect={onSelectGame}
            />
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="section-heading">
          <Users size={21} />
          Today's family challenge
        </h2>

        <p className="section-description">
          Discover all of today's Spelling Tree words together.
        </p>

        <ProgressBar
          value={familyProgress.wordsFound}
          maximum={familyProgress.totalWords}
          label="Family words discovered"
        />

        <p className="muted">
          Every discovery brings us a little closer! ...To world domination.
        </p>
      </Card>
    </div>
  );
}
