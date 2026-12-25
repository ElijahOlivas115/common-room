
export interface GameDefinition {
  id: string;
  name: string;
  description: string;
  category: "word" | "number" | "trivia" | "social";
  available: boolean;
  modes: ("daily" | "unlimited" | "weekly")[];
}

export const GAMES: GameDefinition[] = [
  {
    id: "spelling-tree",
    name: "Spelling Tree",
    description: "Discover as many words as you can.",
    category: "word",
    available: true,
    modes: ["daily"],
  },
  {
    id: "number-forge",
    name: "Number Forge",
    description: "Combine numbers to reach a target.",
    category: "number",
    available: false,
    modes: ["daily", "unlimited"],
  },
  {
    id: "estimator",
    name: "The Estimator",
    description: "How close can you get?",
    category: "trivia",
    available: false,
    modes: ["daily", "weekly"],
  },
  {
    id: "family-consensus",
    name: "Family Consensus",
    description: "How well do you know your family?",
    category: "social",
    available: false,
    modes: ["daily", "weekly"],
  },
];

export const getAvailableGames = () =>
  GAMES.filter((game) => game.available);

export const getGameById = (id: string) =>
  GAMES.find((game) => game.id === id);
