
import Card from "../components/Card";
import GameCard from "../components/GameCard";
import { GAMES } from "../core/gameRegistry";

interface GamesPageProps {
  onSelectGame: (gameId: string) => void;
}

export default function GamesPage({
  onSelectGame,
}: GamesPageProps) {
  return (
    <div className="page">
      <header className="page-heading">
        <h1>Games</h1>
        <p>Find something to play.</p>
      </header>

      <Card title="Available games">
        <div className="game-list">
          {GAMES.filter((game) => game.available).map((game) => (
            <GameCard
              key={game.id}
              game={game}
              onSelect={onSelectGame}
            />
          ))}
        </div>
      </Card>

      <Card title="Coming to The Common Room">
        <div className="game-list">
          {GAMES.filter((game) => !game.available).map((game) => (
            <GameCard
              key={game.id}
              game={game}
              onSelect={onSelectGame}
            />
          ))}
        </div>
      </Card>
    </div>
  );
}
