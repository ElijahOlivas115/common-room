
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
        <p>Get your game on, dawg.</p>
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

      <Card title="Coming to The Common Room (possibly maybe)">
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
