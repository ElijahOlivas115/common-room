
export type PageId = "home" | "games" | "scores" | "family";

export interface Player {
  id: string;
  displayName: string;
}

export interface PlayerStats {
  playerId: string;
  score: number;
  wordsFound: number;
  exclusiveWords: number;
  pangrams: number;
}

export interface FamilyProgress {
  wordsFound: number;
  totalWords: number;
}
