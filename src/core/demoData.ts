
import type {
  Player,
  PlayerStats,
  FamilyProgress,
} from "./types";

export const DEMO_PLAYERS: Player[] = [
  { id: "elijah", displayName: "Elijah" },
  { id: "josh", displayName: "Josh" },
  { id: "abe", displayName: "Abe" },
  { id: "jill", displayName: "Jill" },
  { id: "dennis", displayName: "Dennis" },
];

export const DEMO_CURRENT_PLAYER = DEMO_PLAYERS[0];

export const DEMO_STATS: PlayerStats[] = [
  { playerId: "elijah", score: 84, wordsFound: 18, exclusiveWords: 3, pangrams: 1 },
  { playerId: "josh", score: 72, wordsFound: 15, exclusiveWords: 2, pangrams: 1 },
  { playerId: "abe", score: 56, wordsFound: 12, exclusiveWords: 2, pangrams: 0 },
  { playerId: "jill", score: 91, wordsFound: 20, exclusiveWords: 4, pangrams: 1 },
  { playerId: "dennis", score: 43, wordsFound: 10, exclusiveWords: 3, pangrams: 0 },
];

export const DEMO_FAMILY_PROGRESS: FamilyProgress = {
  wordsFound: 38,
  totalWords: 50,
};
