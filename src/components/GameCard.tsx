
import {
  TreeDeciduous,
  Calculator,
  Target,
  Users,
  ChevronRight,
} from "lucide-react";

import type { GameDefinition } from "../core/gameRegistry";

interface GameCardProps {
  game: GameDefinition;
  onSelect: (gameId: string) => void;
}

const GAME_ICONS = {
  word: TreeDeciduous,
  number: Calculator,
  trivia: Target,
  social: Users,
};

export default function GameCard({
  game,
  onSelect,
}: GameCardProps) {
  const Icon = GAME_ICONS[game.category];

  return (
    <button
      className={`game-card ${!game.available ? "unavailable" : ""}`}
      disabled={!game.available}
      onClick={() => onSelect(game.id)}
    >
      <div className={`game-icon ${game.category}`}>
        <Icon size={28} aria-hidden="true" />
      </div>

      <div className="game-card-content">
        <strong>{game.name}</strong>
        <span>{game.description}</span>

        {!game.available && (
          <small className="coming-soon">Coming soon</small>
        )}
      </div>

      {game.available && (
        <ChevronRight size={22} aria-hidden="true" />
      )}
    </button>
  );
}
